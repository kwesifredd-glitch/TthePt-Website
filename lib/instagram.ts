import crypto from 'crypto';
import { redis, withLock } from '@/lib/store';

// Latest @_tthept__ posts for The Vault, via the Instagram API with Instagram Login.
// Setup: put a long-lived access token in INSTAGRAM_ACCESS_TOKEN. The token lasts 60 days,
// so the site renews it itself every week and keeps the current one in Redis.

export type InstagramPost = {
    id: string;
    image: string;
    link: string;
    caption: string;
    isVideo: boolean;
    postedAt: string;
};

const FEED_KEY = 'tthept:instagram:feed';
const TOKEN_KEY = 'tthept:instagram:token';
const FEED_TTL_MS = 60 * 60 * 1000; // check for new posts at most hourly
const TOKEN_REFRESH_MS = 7 * 24 * 60 * 60 * 1000;
const API = 'https://graph.instagram.com';

type StoredToken = { token: string; refreshedAt: number; seed: string };
type StoredFeed = { posts: InstagramPost[]; fetchedAt: number };

function seedOf(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex').slice(0, 16);
}

async function currentToken(): Promise<string | null> {
    const envToken = process.env.INSTAGRAM_ACCESS_TOKEN?.trim();
    if (!envToken || !redis) return envToken || null;

    let stored = await redis.get<StoredToken>(TOKEN_KEY);
    // A new token pasted into Vercel replaces whatever was stored
    if (!stored || stored.seed !== seedOf(envToken)) {
        stored = { token: envToken, refreshedAt: Date.now(), seed: seedOf(envToken) };
        await redis.set(TOKEN_KEY, stored);
    }

    if (Date.now() - stored.refreshedAt > TOKEN_REFRESH_MS) {
        const url = new URL(`${API}/refresh_access_token`);
        url.searchParams.set('grant_type', 'ig_refresh_token');
        url.searchParams.set('access_token', stored.token);
        const res = await fetch(url, { cache: 'no-store' });
        if (res.ok) {
            const data = await res.json() as { access_token?: string };
            if (data.access_token) {
                stored = { ...stored, token: data.access_token, refreshedAt: Date.now() };
                await redis.set(TOKEN_KEY, stored);
            }
        } else {
            console.error('Instagram token refresh failed with status', res.status);
        }
    }
    return stored.token;
}

function isHttps(value: unknown): value is string {
    if (typeof value !== 'string') return false;
    try {
        return new URL(value).protocol === 'https:';
    } catch {
        return false;
    }
}

async function fetchPosts(token: string): Promise<InstagramPost[]> {
    const url = new URL(`${API}/me/media`);
    url.searchParams.set('fields', 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp');
    url.searchParams.set('limit', '12');
    url.searchParams.set('access_token', token);
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Instagram media request failed with status ${res.status}`);

    const { data = [] } = await res.json() as { data?: Record<string, unknown>[] };
    return data.flatMap(item => {
        const isVideo = item.media_type === 'VIDEO';
        const image = isVideo ? item.thumbnail_url : item.media_url;
        const link = item.permalink;
        if (!isHttps(image) || !isHttps(link) || !new URL(link).hostname.endsWith('instagram.com')) return [];
        return [{
            id: String(item.id),
            image,
            link,
            caption: typeof item.caption === 'string' ? item.caption.slice(0, 500) : '',
            isVideo,
            postedAt: typeof item.timestamp === 'string' ? item.timestamp : '',
        }];
    });
}

// Newest posts, cached for an hour. Empty when Instagram isn't connected or can't be reached,
// so The Vault falls back to its built-in photos.
export async function getInstagramPosts(): Promise<InstagramPost[]> {
    const envToken = process.env.INSTAGRAM_ACCESS_TOKEN?.trim();
    if (!envToken) return [];
    // Local development without Redis: fetch directly, no caching or token renewal
    if (!redis) return fetchPosts(envToken).catch(() => []);

    const cached = await redis.get<StoredFeed>(FEED_KEY);
    if (cached && Date.now() - cached.fetchedAt < FEED_TTL_MS) return cached.posts;

    try {
        return await withLock('instagram', async () => {
            const again = await redis!.get<StoredFeed>(FEED_KEY);
            if (again && Date.now() - again.fetchedAt < FEED_TTL_MS) return again.posts;
            const token = await currentToken();
            if (!token) return [];
            const posts = await fetchPosts(token);
            await redis!.set(FEED_KEY, { posts, fetchedAt: Date.now() } satisfies StoredFeed);
            return posts;
        });
    } catch (error) {
        console.error('Could not update the Instagram feed:', error instanceof Error ? error.message : 'unknown error');
        // Keep showing what we had, and try again in 10 minutes rather than on every visit
        const posts = cached?.posts ?? [];
        await redis.set(FEED_KEY, { posts, fetchedAt: Date.now() - FEED_TTL_MS + 10 * 60 * 1000 } satisfies StoredFeed).catch(() => {});
        return posts;
    }
}
