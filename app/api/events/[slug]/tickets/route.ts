import { NextResponse } from 'next/server';
import { db } from '@/lib/store';
import { findEvent, salesOpen } from '@/lib/events';
import { getStripe } from '@/lib/stripe';
import { confirmPaidTicketSession, createTicketCheckout, releaseTicketOrder, reserveTickets } from '@/lib/tickets';
import { cleanEmail, cleanText } from '@/lib/validation';

type Params = { params: Promise<{ slug: string }> };

// Start buying tickets: hold them, then open Stripe's embedded checkout
export async function POST(request: Request, { params }: Params) {
    const event = findEvent((await params).slug);
    if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

    const stripe = getStripe();
    if (!stripe || !salesOpen(event)) {
        return NextResponse.json({ error: 'Tickets are not on sale right now.' }, { status: 503 });
    }

    const body = await request.json().catch(() => ({}));
    const name = cleanText(body.name, 100);
    const email = cleanEmail(body.email);
    const quantity = Number(body.quantity);

    if (!name || !email) {
        return NextResponse.json({ error: 'Please enter your name and a valid email address.' }, { status: 400 });
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > event.maxPerOrder) {
        return NextResponse.json({ error: `You can buy between 1 and ${event.maxPerOrder} tickets at a time.` }, { status: 400 });
    }
    if (body.ageConfirmed !== true) {
        return NextResponse.json({ error: `Please confirm everyone attending is ${event.minAge} or over.` }, { status: 400 });
    }

    try {
        const reserved = await reserveTickets(event, { name, email, quantity });
        if (!reserved.ok) {
            const message = reserved.remaining === 0
                ? 'Sorry, T100 is sold out.'
                : `Sorry, only ${reserved.remaining} ticket${reserved.remaining === 1 ? ' is' : 's are'} left.`;
            return NextResponse.json({ error: message, remaining: reserved.remaining }, { status: 409 });
        }

        try {
            const session = await createTicketCheckout(stripe, reserved.order, event, reserved.expiresAt, new URL(request.url).origin);
            await db.updateTicketOrder(reserved.order.id, { sessionId: session.id });
            return NextResponse.json({ orderId: reserved.order.id, clientSecret: session.client_secret });
        } catch (stripeError) {
            console.error('Stripe ticket checkout could not be created:', stripeError);
            await releaseTicketOrder(reserved.order.id);
            return NextResponse.json({ error: "We couldn't start the payment. Please try again in a moment." }, { status: 502 });
        }
    } catch (error) {
        console.error('Ticket reservation failed:', error);
        return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
    }
}

// Called when Stripe returns the buyer: confirms the order straight away if they paid
export async function GET(request: Request, { params }: Params) {
    const event = findEvent((await params).slug);
    const sessionId = new URL(request.url).searchParams.get('session_id') || '';
    if (!event || !/^cs_[A-Za-z0-9_]{10,200}$/.test(sessionId)) {
        return NextResponse.json({ error: 'Invalid session' }, { status: 400 });
    }

    const stripe = getStripe();
    if (!stripe) return NextResponse.json({ error: 'Online payments are not set up' }, { status: 503 });

    try {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        if (session.metadata?.kind !== 'ticket' || session.metadata.eventId !== event.id) {
            return NextResponse.json({ error: 'Invalid session' }, { status: 400 });
        }
        const paid = session.payment_status === 'paid';
        const order = paid
            ? await confirmPaidTicketSession(session)
            : await db.getTicketOrder(session.metadata.orderId || '');

        return NextResponse.json({
            status: paid ? 'paid' : session.status,
            order: order ? { reference: order.id.slice(3, 11).toUpperCase(), quantity: order.quantity, total: order.total, email: order.email } : null,
        });
    } catch (error) {
        console.error('Could not check Stripe ticket session:', error);
        return NextResponse.json({ error: "We couldn't check your payment. Please refresh the page." }, { status: 502 });
    }
}

// The buyer went back before paying: end their checkout and free the tickets
export async function DELETE(request: Request) {
    const body = await request.json().catch(() => ({}));
    const orderId = typeof body.orderId === 'string' ? body.orderId : '';
    const order = orderId ? await db.getTicketOrder(orderId) : undefined;
    if (!order || order.status !== 'pending') return NextResponse.json({ success: true });

    const stripe = getStripe();
    if (stripe && order.sessionId) {
        try {
            await stripe.checkout.sessions.expire(order.sessionId);
        } catch (error) {
            // Already paid or expired; don't cancel an order Stripe may have just charged
            const session = await stripe.checkout.sessions.retrieve(order.sessionId).catch(() => null);
            if (session?.payment_status === 'paid') {
                await confirmPaidTicketSession(session);
                return NextResponse.json({ success: false, paid: true });
            }
            console.error('Could not expire Stripe ticket session:', error);
        }
    }

    await releaseTicketOrder(order.id);
    return NextResponse.json({ success: true });
}
