// Stripe keys the site may use. The live site ignores test-mode keys, so it can never
// take pretend payments: until live keys are set it falls back to the Stripe Payment Links.
const isLiveSite = (process.env.VERCEL_ENV ?? process.env.NEXT_PUBLIC_VERCEL_ENV) === 'production';

function usable(key: string | undefined): string | undefined {
    if (!key) return undefined;
    if (isLiveSite && /^(sk|pk|rk)_test_/.test(key)) return undefined;
    return key;
}

export const stripeSecretKey = (): string | undefined => usable(process.env.STRIPE_SECRET_KEY);

// Read directly so Next.js inlines it into the browser bundle
export const stripePublishableKey: string | undefined = usable(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
