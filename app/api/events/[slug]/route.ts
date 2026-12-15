import { NextResponse } from 'next/server';
import { db } from '@/lib/store';
import { findEvent, salesOpen, ticketsTaken } from '@/lib/events';
import { getStripe } from '@/lib/stripe';

// How many tickets are left, for the event page
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
    const event = findEvent((await params).slug);
    if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

    const remaining = Math.max(event.capacity - ticketsTaken(await db.getTicketOrders(), event.id), 0);
    return NextResponse.json({
        remaining,
        capacity: event.capacity,
        onSale: salesOpen(event) && Boolean(getStripe()),
    }, { headers: { 'Cache-Control': 'no-store' } });
}
