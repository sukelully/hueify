import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient({
    baseURL: process.env.NEXT_PUBLIC_API_URL,
});

export const { signIn, signOut, linkSocial, deleteUser } = authClient;

export type Session = typeof authClient.$Infer.Session;
