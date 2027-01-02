import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import AccountPanel from './AccountPanel';

export const metadata: Metadata = { title: 'Account | Hueify' };

// Doesn't call Spotify, so people can still delete their data after losing access to Spotify
export default async function Account() {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) redirect('/signin');

    return <AccountPanel name={session.user.name} email={session.user.email} />;
}
