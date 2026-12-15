import { NextResponse } from 'next/server';
import { getSignedInMember } from '@/lib/members';
import { MEAL_PLAN_MEALS } from '@/lib/meal-plans';

// The meal lists, for signed-in members only
export async function GET() {
    if (!(await getSignedInMember())) {
        return NextResponse.json({ error: 'Members only' }, { status: 401 });
    }
    return NextResponse.json({ meals: MEAL_PLAN_MEALS }, { headers: { 'Cache-Control': 'private, no-store' } });
}
