import { NextResponse } from 'next/server';
import { db } from '@/lib/store';
import { cleanEmail } from '@/lib/validation';
import { clientIp, isRateLimited, recordFailure } from '@/lib/rate-limit';
import { codeMatches, createMemberToken, getSignedInMember, MEMBER_COOKIE, MEMBER_SESSION_MAX_AGE } from '@/lib/members';

const MAX_FAILURES = 10;
const LOCKOUT_SECONDS = 15 * 60;

// Who is signed in to the members' area
export async function GET() {
    const member = await getSignedInMember();
    if (!member) return NextResponse.json({ member: null }, { status: 401 });
    return NextResponse.json({ member: { name: member.name, email: member.email } });
}

// Sign in with email and access code
export async function POST(request: Request) {
    const limitKey = `tthept:member-login-fail:${clientIp(request)}`;
    if (await isRateLimited(limitKey, MAX_FAILURES)) {
        return NextResponse.json({ error: 'Too many attempts. Please wait 15 minutes and try again.' }, { status: 429 });
    }

    const body = await request.json().catch(() => ({}));
    const email = cleanEmail(body.email);
    const code = typeof body.code === 'string' ? body.code.slice(0, 20) : '';
    const member = email ? await db.getMember(email) : undefined;

    if (!member || !code || !codeMatches(member, code)) {
        await recordFailure(limitKey, LOCKOUT_SECONDS);
        return NextResponse.json({ error: "That email and code don't match. Check the code your coach sent you." }, { status: 401 });
    }

    await db.updateMember(member.email, { lastLoginAt: new Date().toISOString() });
    const response = NextResponse.json({ member: { name: member.name, email: member.email } });
    response.cookies.set(MEMBER_COOKIE, createMemberToken(member.email), {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: MEMBER_SESSION_MAX_AGE,
    });
    return response;
}

// Sign out
export async function DELETE() {
    const response = NextResponse.json({ success: true });
    response.cookies.delete(MEMBER_COOKIE);
    return response;
}
