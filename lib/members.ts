import crypto from 'crypto';
import { cookies } from 'next/headers';
import { db, Member } from '@/lib/store';

// Members' area (the meal plans): clients sign in with their email and a personal access code.
// Codes are stored only as a keyed hash; the session is a signed, expiring httpOnly cookie.

export const MEMBER_COOKIE = 'tthept_member';
export const MEMBER_SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days, in seconds

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I/L, so codes read cleanly

function secret(): string {
    const sessionSecret = process.env.ADMIN_SESSION_SECRET;
    const base = sessionSecret && sessionSecret.length >= 32 ? sessionSecret : process.env.ADMIN_PASSWORD;
    if (!base) throw new Error('ADMIN_PASSWORD must be set.');
    return `tthept-member:${base}`;
}

function hmac(value: string): string {
    return crypto.createHmac('sha256', secret()).update(value).digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

export function generateCode(): string {
    const chars = Array.from({ length: 8 }, () => CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)]);
    return `${chars.slice(0, 4).join('')}-${chars.slice(4).join('')}`;
}

function hashCode(email: string, code: string): string {
    const normalized = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    return hmac(`code:${email}:${normalized}`);
}

export function codeMatches(member: Member, code: string): boolean {
    return safeEqual(member.codeHash, hashCode(member.email, code));
}

// Creates the member, or gives an existing one a new code. Returns the code to pass on once.
export async function issueMemberCode(email: string, name: string, source: Member['source']): Promise<string> {
    const normalizedEmail = email.toLowerCase();
    const existing = await db.getMember(normalizedEmail);
    const code = generateCode();
    await db.saveMember({
        email: normalizedEmail,
        name: name || existing?.name || '',
        codeHash: hashCode(normalizedEmail, code),
        source: existing?.source ?? source,
        createdAt: existing?.createdAt ?? new Date().toISOString(),
        lastLoginAt: existing?.lastLoginAt,
    });
    return code;
}

export function createMemberToken(email: string): string {
    const payload = `${Buffer.from(email).toString('base64url')}.${Date.now() + MEMBER_SESSION_MAX_AGE * 1000}`;
    return `${payload}.${hmac(`session:${payload}`)}`;
}

// The signed-in member, if the cookie is valid and they still have access
export async function getSignedInMember(): Promise<Member | null> {
    const token = (await cookies()).get(MEMBER_COOKIE)?.value;
    if (!token) return null;
    const [emailPart, expiresAt, sig] = token.split('.');
    if (!emailPart || !expiresAt || !sig || Number(expiresAt) < Date.now()) return null;
    if (!safeEqual(sig, hmac(`session:${emailPart}.${expiresAt}`))) return null;
    const email = Buffer.from(emailPart, 'base64url').toString();
    return (await db.getMember(email)) ?? null;
}
