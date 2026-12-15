import type { TicketOrder } from '@/lib/store';

// Ticketed events sold on the site. Prices and capacity are read from here on the server,
// so a browser can never change what a ticket costs or how many exist.
export type TicketedEvent = {
    id: string;
    slug: string;
    name: string;
    tagline: string;
    dateLabel: string;
    timeLabel: string;
    startsAt: string; // ISO, UK time
    venue: string;
    address: string;
    price: number;
    capacity: number;
    maxPerOrder: number;
    minAge: number;
};

export const T100: TicketedEvent = {
    id: 't100-2027-01-16',
    slug: 't100',
    name: 'T100 by TthePT',
    tagline: 'A live kettlebell HIIT session with Izzy, and day one of a 100-day challenge.',
    dateLabel: 'Saturday 16 January 2027',
    timeLabel: '11am to 12pm',
    startsAt: '2027-01-16T11:00:00Z',
    venue: 'The Box',
    address: 'Far Gosford Street, Coventry CV1 5ED',
    price: 15,
    capacity: 100,
    maxPerOrder: 6,
    minAge: 15,
};

export const EVENTS: TicketedEvent[] = [T100];

export function findEvent(slug: unknown): TicketedEvent | undefined {
    return EVENTS.find(e => e.slug === slug);
}

// Paid tickets, plus tickets held by someone who is paying right now
export function ticketsTaken(orders: TicketOrder[], eventId: string, now = new Date().toISOString()): number {
    return orders
        .filter(o => o.eventId === eventId && (
            o.status === 'paid' || (o.status === 'pending' && !!o.holdUntil && o.holdUntil > now)
        ))
        .reduce((sum, o) => sum + o.quantity, 0);
}

export function salesOpen(event: TicketedEvent): boolean {
    return Date.now() < new Date(event.startsAt).getTime();
}
