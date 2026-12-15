import { NextResponse } from 'next/server';
import { getInstagramPosts } from '@/lib/instagram';

export const dynamic = 'force-dynamic';

// Latest Instagram posts for The Vault (public: only what's already on the public profile)
export async function GET() {
    const posts = await getInstagramPosts();
    return NextResponse.json(
        { posts: posts.slice(0, 5) },
        { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600' } }
    );
}
