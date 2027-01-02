import type { NextConfig } from 'next';

// Scripts aren't restricted, because that needs a nonce and would stop pages from being static
const securityHeaders = [
    {
        key: 'Content-Security-Policy',
        value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
    },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
];

const nextConfig: NextConfig = {
    poweredByHeader: false,
    headers: async () => [{ source: '/:path*', headers: securityHeaders }],
    // The browser tests build to their own folder so they don't disturb a running dev server
    distDir: process.env.NEXT_DIST_DIR || '.next',
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'i.scdn.co',
            },
            {
                protocol: 'https',
                hostname: 'mosaic.scdn.co',
            },
            {
                protocol: 'https',
                hostname: '**.spotifycdn.com',
            },
        ],
    },
    experimental: {
        useCache: true,
        // serverActions: {
        //   allowedOrigins: ['http://127.0.0.1:3000', 'https://hueify.vercel.app']
        // }
    },
    // allowedDevOrigins: ['http://127.0.0.1:3000', 'https://hueify.vercel.app']
};

export default nextConfig;
