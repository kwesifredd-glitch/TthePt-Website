import type { NextConfig } from "next";

const securityHeaders = [
  // Stop other sites from embedding these pages in a frame (clickjacking)
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // T100 is taken down for now (kept on the t100-archive branch); send old links home
  async redirects() {
    return [{ source: "/events/:path*", destination: "/", permanent: false }];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
