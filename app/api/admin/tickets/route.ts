import { NextResponse } from 'next/server';
import { db } from '@/lib/store';
import { EVENTS, ticketsTaken } from '@/lib/events';

// Ticket orders and sales so far, per event (admin only, enforced in proxy.ts)
export async function GET() {
    const orders = await db.getTicketOrders();
    const events = EVENTS.map(event => {
        const eventOrders = orders.filter(o => o.eventId === event.id);
        const paid = eventOrders.filter(o => o.status === 'paid');
        return {
            id: event.id,
            name: event.name,
            dateLabel: event.dateLabel,
            capacity: event.capacity,
            sold: paid.reduce((sum, o) => sum + o.quantity, 0),
            held: ticketsTaken(orders, event.id) - paid.reduce((sum, o) => sum + o.quantity, 0),
            revenue: paid.reduce((sum, o) => sum + o.total, 0),
        };
    });
    return NextResponse.json({ events, orders });
}
