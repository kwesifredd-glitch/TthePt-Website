import fs from 'fs';
import path from 'path';
import { Redis } from '@upstash/redis';

// Data lives in Upstash Redis when it is configured (Vercel), otherwise in a local db.json file.
const DB_PATH = path.join(process.cwd(), 'db.json');
const REDIS_KEY = 'tthept:db';

const redisUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const redis = redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null;

async function loadRaw(): Promise<Record<string, unknown> | null> {
    if (redis) return await redis.get<Record<string, unknown>>(REDIS_KEY);
    if (!fs.existsSync(DB_PATH)) return null;
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
}

async function saveRaw(data: unknown): Promise<void> {
    if (redis) {
        await redis.set(REDIS_KEY, data);
        return;
    }
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

export type BookingStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled';
export type PaymentStatus = 'paid' | 'unpaid' | 'partial' | 'refunded';
export type PaymentPlatform = 'stripe' | 'paypal' | 'square' | 'manual' | 'webhook';

export type Booking = {
    id: string;
    name: string;
    email: string;
    phone?: string;
    date: string; // ISO string YYYY-MM-DD
    time: string; // HH:mm
    package?: string;
    price?: number;
    currency?: string;
    status: BookingStatus;
    paymentStatus: PaymentStatus;
    paymentMethod?: string;
    paymentRef?: string;
    paidAt?: string;
    notes?: string;
    goals?: string;
    source?: 'website_booking' | 'contact_form' | 'manual_admin' | 'external_checkout';
    holdUntil?: string; // ISO time a pending (awaiting payment) booking keeps its slot until
    createdAt: string;
};

export type TicketOrder = {
    id: string;
    eventId: string;
    name: string;
    email: string;
    quantity: number;
    unitPrice: number;
    total: number;
    currency: string;
    status: 'pending' | 'paid' | 'cancelled';
    holdUntil?: string; // ISO time a pending order keeps its tickets until
    sessionId?: string;
    paidAt?: string;
    createdAt: string;
};

// A client who may view the members' meal plans. The access code is stored only as a hash.
export type Member = {
    email: string;
    name: string;
    codeHash: string;
    source: 'booking' | 'admin';
    createdAt: string;
    lastLoginAt?: string;
};

export type Payment = {
    id: string;
    bookingId?: string;
    clientName: string;
    clientEmail: string;
    amount: number;
    currency: string;
    platform: PaymentPlatform;
    status: 'succeeded' | 'pending' | 'failed' | 'refunded';
    referenceId: string;
    description?: string;
    eventType?: string;
    rawPayload?: Record<string, unknown>;
    createdAt: string;
};

export type Inquiry = {
    id: string;
    name: string;
    email: string;
    phone?: string;
    objective: string;
    status: 'new' | 'contacted' | 'converted' | 'archived';
    createdAt: string;
};

export type GatewaySettings = {
    stripeEnabled: boolean;
    stripePublishableKey: string;
    stripeSecretKey: string;
    stripeWebhookSecret: string;
    paypalEnabled: boolean;
    paypalClientId: string;
    paypalWebhookId: string;
    webhookSecretKey: string;
    currency: string;
};

export type Content = {
    heroTitle: string;
    heroSubtitle: string;
};

type DB = {
    bookings: Booking[];
    payments: Payment[];
    inquiries: Inquiry[];
    ticketOrders: TicketOrder[];
    members: Member[];
    settings: {
        availableHours: string[];
        gateway: GatewaySettings;
    };
    content: Content;
};

// Keys are read from environment variables only and are never written to db.json
const SECRET_GATEWAY_FIELDS = [
    'stripePublishableKey',
    'stripeSecretKey',
    'stripeWebhookSecret',
    'webhookSecretKey',
] as const;

function envGatewaySecrets(): Pick<GatewaySettings, typeof SECRET_GATEWAY_FIELDS[number]> {
    return {
        stripePublishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '',
        stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
        stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
        webhookSecretKey: process.env.WEBHOOK_SECRET || '',
    };
}

const defaultGatewaySettings: GatewaySettings = {
    stripeEnabled: true,
    paypalEnabled: false,
    paypalClientId: '',
    paypalWebhookId: '',
    currency: 'GBP',
    ...envGatewaySecrets()
};

const defaultDB: DB = {
    bookings: [],
    payments: [],
    inquiries: [],
    ticketOrders: [],
    members: [],
    settings: {
        availableHours: ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "17:00"],
        gateway: defaultGatewaySettings
    },
    content: {
        heroTitle: "Unlock Your True Potential",
        heroSubtitle: "Personalized training programs designed to help you build strength, lose weight, and transform your lifestyle."
    }
};

async function readDB(): Promise<DB> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let data: any;
    try {
        data = await loadRaw();
    } catch (error) {
        console.error('Failed to load data store:', error);
        throw error;
    }
    if (!data) {
        await writeDB(defaultDB);
        return defaultDB;
    }
    {
        // Normalize bookings so older records have status & paymentStatus
        const normalizedBookings: Booking[] = (data.bookings || []).map((b: Record<string, unknown>) => ({
            id: String(b.id || ''),
            name: String(b.name || ''),
            email: String(b.email || ''),
            phone: b.phone ? String(b.phone) : '',
            date: String(b.date || ''),
            time: String(b.time || ''),
            package: b.package ? String(b.package) : 'Single Session',
            price: typeof b.price === 'number' ? b.price : 30,
            currency: b.currency ? String(b.currency) : 'GBP',
            status: (b.status as BookingStatus) || 'confirmed',
            paymentStatus: (b.paymentStatus as PaymentStatus) || (b.status === 'confirmed' ? 'paid' : 'unpaid'),
            paymentMethod: b.paymentMethod ? String(b.paymentMethod) : undefined,
            paymentRef: b.paymentRef ? String(b.paymentRef) : undefined,
            paidAt: b.paidAt ? String(b.paidAt) : undefined,
            notes: b.notes ? String(b.notes) : undefined,
            goals: b.goals ? String(b.goals) : undefined,
            source: (b.source as Booking['source']) || 'website_booking',
            createdAt: b.createdAt ? String(b.createdAt) : new Date().toISOString()
        }));

        const normalizedSettings = {
            availableHours: data.settings?.availableHours || defaultDB.settings.availableHours,
            gateway: {
                ...defaultGatewaySettings,
                ...(data.settings?.gateway || {}),
                ...envGatewaySecrets()
            }
        };

        return {
            bookings: normalizedBookings,
            payments: data.payments || [],
            inquiries: data.inquiries || [],
            ticketOrders: data.ticketOrders || [],
            members: data.members || [],
            settings: normalizedSettings,
            content: { ...defaultDB.content, ...data?.content }
        };
    }
}

async function writeDB(db: DB): Promise<void> {
    const gateway: Partial<GatewaySettings> = { ...db.settings.gateway };
    for (const field of SECRET_GATEWAY_FIELDS) delete gateway[field];
    for (const legacy of ['paystackEnabled', 'paystackPublicKey', 'paystackSecretKey', 'paystackWebhookSecret']) {
        delete (gateway as Record<string, unknown>)[legacy];
    }
    const safe = { ...db, settings: { ...db.settings, gateway } };
    await saveRaw(safe);
}

// Runs fn while holding a short Redis lock, so read-check-write steps (like selling the last
// tickets) can't interleave across server instances. Without Redis it just runs fn.
export async function withLock<T>(name: string, fn: () => Promise<T>): Promise<T> {
    if (!redis) return fn();
    const key = `tthept:lock:${name}`;
    const token = crypto.randomUUID();
    for (let attempt = 0; attempt < 50; attempt++) {
        if (await redis.set(key, token, { nx: true, px: 10_000 })) {
            try {
                return await fn();
            } finally {
                if ((await redis.get<string>(key)) === token) await redis.del(key);
            }
        }
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error(`Timed out waiting for lock ${name}`);
}

export const db = {
    // Bookings
    getBookings: async (): Promise<Booking[]> => {
        return (await readDB()).bookings;
    },

    getBooking: async (id: string): Promise<Booking | undefined> => {
        return (await readDB()).bookings.find(b => b.id === id);
    },

    addBooking: async (booking: Booking): Promise<Booking> => {
        const data = await readDB();
        data.bookings.unshift(booking);
        await writeDB(data);
        return booking;
    },

    updateBooking: async (id: string, updates: Partial<Booking>): Promise<Booking | null> => {
        const data = await readDB();
        const index = data.bookings.findIndex(b => b.id === id);
        if (index === -1) return null;
        data.bookings[index] = { ...data.bookings[index], ...updates };
        await writeDB(data);
        return data.bookings[index];
    },

    deleteBooking: async (id: string): Promise<boolean> => {
        const data = await readDB();
        const initialLength = data.bookings.length;
        data.bookings = data.bookings.filter(b => b.id !== id);
        if (data.bookings.length !== initialLength) {
            await writeDB(data);
            return true;
        }
        return false;
    },

    // Ticket orders
    getTicketOrders: async (): Promise<TicketOrder[]> => {
        return (await readDB()).ticketOrders;
    },

    getTicketOrder: async (id: string): Promise<TicketOrder | undefined> => {
        return (await readDB()).ticketOrders.find(o => o.id === id);
    },

    addTicketOrder: async (order: TicketOrder): Promise<TicketOrder> => {
        const data = await readDB();
        data.ticketOrders.unshift(order);
        await writeDB(data);
        return order;
    },

    updateTicketOrder: async (id: string, updates: Partial<TicketOrder>): Promise<TicketOrder | null> => {
        const data = await readDB();
        const index = data.ticketOrders.findIndex(o => o.id === id);
        if (index === -1) return null;
        data.ticketOrders[index] = { ...data.ticketOrders[index], ...updates };
        await writeDB(data);
        return data.ticketOrders[index];
    },

    // Removes an order (a refund or a test purchase) and any payment recorded for its checkout
    deleteTicketOrder: async (id: string): Promise<boolean> => {
        const data = await readDB();
        const order = data.ticketOrders.find(o => o.id === id);
        if (!order) return false;
        data.ticketOrders = data.ticketOrders.filter(o => o.id !== id);
        if (order.sessionId) data.payments = data.payments.filter(p => p.referenceId !== order.sessionId);
        await writeDB(data);
        return true;
    },

    // Members
    getMembers: async (): Promise<Member[]> => {
        return (await readDB()).members;
    },

    getMember: async (email: string): Promise<Member | undefined> => {
        return (await readDB()).members.find(m => m.email === email.toLowerCase());
    },

    saveMember: async (member: Member): Promise<Member> => {
        const data = await readDB();
        data.members = [member, ...data.members.filter(m => m.email !== member.email)];
        await writeDB(data);
        return member;
    },

    updateMember: async (email: string, updates: Partial<Member>): Promise<void> => {
        const data = await readDB();
        const index = data.members.findIndex(m => m.email === email);
        if (index === -1) return;
        data.members[index] = { ...data.members[index], ...updates };
        await writeDB(data);
    },

    deleteMember: async (email: string): Promise<boolean> => {
        const data = await readDB();
        const before = data.members.length;
        data.members = data.members.filter(m => m.email !== email);
        if (data.members.length === before) return false;
        await writeDB(data);
        return true;
    },

    // Payments
    getPayments: async (): Promise<Payment[]> => {
        return (await readDB()).payments;
    },

    addPayment: async (payment: Payment): Promise<Payment> => {
        const data = await readDB();
        data.payments.unshift(payment);
        await writeDB(data);
        return payment;
    },

    updatePayment: async (id: string, updates: Partial<Payment>): Promise<Payment | null> => {
        const data = await readDB();
        const index = data.payments.findIndex(p => p.id === id);
        if (index === -1) return null;
        data.payments[index] = { ...data.payments[index], ...updates };
        await writeDB(data);
        return data.payments[index];
    },

    // Inquiries
    getInquiries: async (): Promise<Inquiry[]> => {
        return (await readDB()).inquiries;
    },

    addInquiry: async (inquiry: Inquiry): Promise<Inquiry> => {
        const data = await readDB();
        data.inquiries.unshift(inquiry);
        await writeDB(data);
        return inquiry;
    },

    updateInquiry: async (id: string, updates: Partial<Inquiry>): Promise<Inquiry | null> => {
        const data = await readDB();
        const index = data.inquiries.findIndex(i => i.id === id);
        if (index === -1) return null;
        data.inquiries[index] = { ...data.inquiries[index], ...updates };
        await writeDB(data);
        return data.inquiries[index];
    },

    deleteInquiry: async (id: string): Promise<boolean> => {
        const data = await readDB();
        const initialLength = data.inquiries.length;
        data.inquiries = data.inquiries.filter(i => i.id !== id);
        if (data.inquiries.length !== initialLength) {
            await writeDB(data);
            return true;
        }
        return false;
    },

    // Availability
    getAvailableSlots: async (date: string): Promise<string[]> => {
        const data = await readDB();
        const nowIso = new Date().toISOString();
        const bookedTimes = data.bookings
            .filter(b => b.date === date && (
                b.status === "confirmed" ||
                // Held while the client is paying
                (b.status === "pending" && !!b.holdUntil && b.holdUntil > nowIso)
            ))
            .map(b => b.time);

        let available = data.settings.availableHours.filter(time => !bookedTimes.includes(time));

        // Filter out past time slots if the selected date is today
        const now = new Date();
        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        if (date === todayStr) {
            const currentHour = now.getHours();
            const currentMin = now.getMinutes();
            available = available.filter(slot => {
                const [h, m] = slot.split(':').map(Number);
                if (h > currentHour) return true;
                if (h === currentHour && m > currentMin) return true;
                return false;
            });
        }

        return available;
    },

    // Gateway & Settings
    getSettings: async () => {
        return (await readDB()).settings;
    },

    updateSettings: async (settingsUpdates: Partial<DB['settings']>) => {
        const data = await readDB();
        data.settings = {
            ...data.settings,
            ...settingsUpdates,
            gateway: {
                ...data.settings.gateway,
                ...(settingsUpdates.gateway || {})
            }
        };
        await writeDB(data);
        return data.settings;
    },

    // Content
    getContent: async () => (await readDB()).content,
    updateContent: async (content: Partial<Content>) => {
        const data = await readDB();
        data.content = { ...data.content, ...content };
        await writeDB(data);
        return data.content;
    },

    // Aggregated Stats
    getStats: async () => {
        const data = await readDB();
        const bookings = data.bookings;
        const payments = data.payments;

        // Total collected from succeeded payments or confirmed & paid bookings
        const paymentRevenue = payments
            .filter(p => p.status === 'succeeded')
            .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

        const paidBookingsRevenue = bookings
            .filter(b => b.paymentStatus === 'paid' && !payments.some(p => p.bookingId === b.id && p.status === 'succeeded'))
            .reduce((sum, b) => sum + (Number(b.price) || 0), 0);

        const totalRevenue = paymentRevenue + paidBookingsRevenue;

        const pendingPaymentAmount = bookings
            .filter(b => b.paymentStatus !== 'paid' && b.status !== 'cancelled')
            .reduce((sum, b) => sum + (Number(b.price) || 0), 0);

        return {
            totalRevenue,
            totalBookings: bookings.length,
            confirmedBookings: bookings.filter(b => b.status === 'confirmed').length,
            paidBookings: bookings.filter(b => b.paymentStatus === 'paid').length,
            pendingPaymentsCount: bookings.filter(b => b.paymentStatus !== 'paid' && b.status !== 'cancelled').length,
            pendingPaymentAmount,
            totalInquiries: data.inquiries.length,
            newInquiries: data.inquiries.filter(i => i.status === 'new').length,
            totalTransactions: payments.length,
            recentBookings: bookings.slice(0, 5),
            recentPayments: payments.slice(0, 5)
        };
    }
};
