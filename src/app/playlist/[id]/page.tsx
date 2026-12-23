import Link from 'next/link';
import { PlaylistResponse } from '@/types/spotify/playlist';
import { getPlaylist } from '@/lib/actions';
import PlaylistClient from './PlaylistClient';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import type { Session } from '@/lib/auth';

type Params = {
    params: Promise<{ id: string }>;
};

export default async function PlaylistPage({ params }: Params) {
    const { id } = await params;
    const session = await auth.api.getSession({
        headers: await headers(),
    });

    const playlist: PlaylistResponse = await getPlaylist(id);

    return (
        <div className="relative flex h-screen flex-col items-center">
            <DashboardChevron session={session} />
            <div className="w-full flex-1 overflow-hidden">
                <PlaylistClient playlist={playlist} session={session} />
            </div>
        </div>
    );
}

function DashboardChevron({ session }: { session: Session | null }) {
    return (
        <Link
            href={session ? '/dashboard' : '/'}
            className="hover:bg-white-active active:bg-white-active bg-background fixed top-18 left-4 z-10 cursor-pointer rounded-lg p-2 transition-colors duration-300 md:top-20 md:left-12"
        >
            <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="text-secondary-text h-8 w-8"
            >
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
        </Link>
    );
}
