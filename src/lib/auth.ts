import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import prisma from '@/lib/prisma';

export const auth = betterAuth({
    database: prismaAdapter(prisma, {
        provider: 'postgresql',
    }),
    trustedOrigins: ['http://127.0.0.1:3000', 'https://hueify.vercel.app'],
    socialProviders: {
        spotify: {
            clientId: process.env.SPOTIFY_CLIENT_ID!,
            clientSecret: process.env.SPOTIFY_CLIENT_SECRET!,
            redirectURI: process.env.NEXT_PUBLIC_SPOTIFY_REDIRECT_URI!,
            scope: [
                'playlist-read-private',
                'playlist-read-collaborative',
                'playlist-modify-public',
                'playlist-modify-private',
            ],
        },
    },
    account: {
        // Encrypted with BETTER_AUTH_SECRET. Tokens saved before this was on still work, and are
        // encrypted the next time they're refreshed.
        encryptOAuthTokens: true,
    },
    user: {
        deleteUser: {
            enabled: true,
            // Accounts and sessions go with the user, but the run log would only lose its user ID
            beforeDelete: async (user) => {
                await prisma.hueifyRun.deleteMany({ where: { userId: user.id } });
            },
        },
    },
    session: {
        // Otherwise deleting an account fails unless the user signed in within the last day
        freshAge: 0,
        cookieCache: {
            enable: true,
            maxAge: 5 * 60,
        },
    },
    advanced: {
        useSecureCookies: true,
    },
});

export type Session = typeof auth.$Infer.Session;
