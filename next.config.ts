import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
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
