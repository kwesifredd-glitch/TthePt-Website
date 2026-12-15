import Stripe from 'stripe';
import { db, withLock, TicketOrder } from '@/lib/store';
import { TicketedEvent, ticketsTaken } from '@/lib/events';
import { holdExpiry } from '@/lib/stripe';

export type ReserveResult =
    | { ok: true; order: TicketOrder; expiresAt: number }
    | { ok: false; remaining: number };

// Holds tickets for a buyer while they pay. The lock makes the count-then-hold step atomic,
// so the event can never sell more than its capacity.
export async function reserveTickets(
    event: TicketedEvent,
    buyer: { name: string; email: string; quantity: number }
): Promise<ReserveResult> {
    return withLock(`tickets:${event.id}`, async () => {
        const remaining = event.capacity - ticketsTaken(await db.getTicketOrders(), event.id);
        if (buyer.quantity > remaining) return { ok: false, remaining: Math.max(remaining, 0) };

        const hold = holdExpiry();
        const order: TicketOrder = {
            id: `tk_${crypto.randomUUID()}`,
            eventId: event.id,
            name: buyer.name,
            email: buyer.email,
            quantity: buyer.quantity,
            unitPrice: event.price,
            total: event.price * buyer.quantity,
            currency: 'GBP',
            status: 'pending',
            holdUntil: hold.iso,
            createdAt: new Date().toISOString(),
        };
        await db.addTicketOrder(order);
        return { ok: true, order, expiresAt: hold.unixSeconds };
    });
}

export async function createTicketCheckout(
    stripe: Stripe,
    order: TicketOrder,
    event: TicketedEvent,
    expiresAt: number,
    origin: string
): Promise<Stripe.Checkout.Session> {
    const details = `${event.dateLabel}, ${event.timeLabel}. ${event.venue}, ${event.address}`;
    return stripe.checkout.sessions.create({
        ui_mode: 'embedded_page',
        mode: 'payment',
        line_items: [{
            quantity: order.quantity,
            price_data: {
                currency: 'gbp',
                unit_amount: Math.round(event.price * 100),
                // Shown on the Stripe receipt, which is the buyer's confirmation email
                product_data: { name: `${event.name} ticket`, description: details },
            },
        }],
        customer_email: order.email,
        client_reference_id: order.id,
        metadata: { kind: 'ticket', orderId: order.id, eventId: event.id, name: order.name, quantity: String(order.quantity) },
        payment_intent_data: {
            description: `${event.name}: ${order.quantity} ticket${order.quantity > 1 ? 's' : ''}. ${details}`,
            receipt_email: order.email,
        },
        expires_at: expiresAt,
        return_url: `${origin}/events/${event.slug}?session_id={CHECKOUT_SESSION_ID}`,
    });
}

// Marks a paid ticket order. Safe to call more than once for the same session.
export async function confirmPaidTicketSession(session: Stripe.Checkout.Session): Promise<TicketOrder | null> {
    if (session.payment_status !== 'paid') return null;
    const orderId = session.metadata?.orderId || session.client_reference_id;
    let order = orderId ? await db.getTicketOrder(orderId) : undefined;
    if (!order && orderId && session.metadata?.eventId) {
        // The order record went missing (e.g. a concurrent write); rebuild it so a paid buyer is never lost
        const quantity = Number(session.metadata.quantity) || 1;
        order = await db.addTicketOrder({
            id: orderId,
            eventId: session.metadata.eventId,
            name: session.metadata.name || session.customer_details?.name || '',
            email: session.customer_details?.email || session.customer_email || '',
            quantity,
            unitPrice: (session.amount_total ?? 0) / 100 / quantity,
            total: (session.amount_total ?? 0) / 100,
            currency: 'GBP',
            status: 'pending',
            sessionId: session.id,
            createdAt: new Date().toISOString(),
        });
    }
    if (!order) return null;
    if (order.status === 'paid') return order;

    const now = new Date().toISOString();
    const updated = await db.updateTicketOrder(order.id, { status: 'paid', paidAt: now, holdUntil: undefined, sessionId: session.id });

    const payments = await db.getPayments();
    if (!payments.some(p => p.referenceId === session.id)) {
        await db.addPayment({
            id: `tx_stripe_${crypto.randomUUID()}`,
            clientName: order.name,
            clientEmail: order.email,
            amount: (session.amount_total ?? order.total * 100) / 100,
            currency: 'GBP',
            platform: 'stripe',
            status: 'succeeded',
            referenceId: session.id,
            description: `T100 tickets x${order.quantity} (${order.id})`,
            eventType: 'checkout.session.completed',
            createdAt: now,
        });
    }
    return updated;
}

// Frees the tickets of an order whose checkout ended without payment
export async function releaseTicketOrder(orderId: string): Promise<void> {
    const order = await db.getTicketOrder(orderId);
    if (order && order.status === 'pending') {
        await db.updateTicketOrder(order.id, { status: 'cancelled', holdUntil: undefined });
    }
}
