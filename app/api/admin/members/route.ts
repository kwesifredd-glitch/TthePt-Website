import { NextResponse } from 'next/server';
import { db } from '@/lib/store';
import { issueMemberCode } from '@/lib/members';
import { cleanEmail, cleanText } from '@/lib/validation';

// Members' area access (admin only, enforced in proxy.ts). Code hashes are never sent out.
export async function GET() {
    const members = (await db.getMembers()).map(m => ({ email: m.email, name: m.name, source: m.source, createdAt: m.createdAt, lastLoginAt: m.lastLoginAt }));
    return NextResponse.json({ members });
}

// Give a client access, or a new code if they lost theirs. The code is returned once, to pass on.
export async function POST(request: Request) {
    const body = await request.json().catch(() => ({}));
    const email = cleanEmail(body.email);
    if (!email) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    const code = await issueMemberCode(email, cleanText(body.name, 100) ?? '', 'admin');
    return NextResponse.json({ email: email.toLowerCase(), code });
}

// Remove access
export async function DELETE(request: Request) {
    const email = (new URL(request.url).searchParams.get('email') || '').toLowerCase();
    if (!email || !(await db.deleteMember(email))) {
        return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
}
