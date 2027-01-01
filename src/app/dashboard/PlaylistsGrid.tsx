'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { getUserPlaylists } from '@/lib/actions';
import { DashboardPlaylist } from '@/types/spotify/userPlaylists';
import PlaylistCard from './PlaylistCard';
import HueifiedIcon from '@/components/HueifiedIcon';
import LoadingScreen from '@/components/LoadingScreen';
import { getGreeting } from '@/utils/greeting';
import { PLAYLIST_ORDERS, PlaylistOrder, searchAndOrderPlaylists } from '@/utils/playlists';

const PAGE_SIZE = 48;

type Session = {
    user: {
        name: string;
    };
};

export default function PlaylistsGrid({
    initialPlaylists,
    session,
}: {
    initialPlaylists: DashboardPlaylist[];
    session: Session;
}) {
    const [playlists, setPlaylists] = useState(initialPlaylists);
    const [offset, setOffset] = useState(0);
    const [query, setQuery] = useState('');
    const [order, setOrder] = useState<PlaylistOrder>('recent');
    const [isPending, startTransition] = useTransition();
    const [greeting, setGreeting] = useState('');
    const firstName = session.user.name.trim().split(' ')[0];

    // Picked after mount because the server can't see the browser session or local weekday
    useEffect(() => {
        setGreeting(getGreeting(firstName));
    }, [firstName]);

    const matches = useMemo(
        () => searchAndOrderPlaylists(playlists, query, order),
        [playlists, query, order]
    );
    const visiblePlaylists = matches.slice(offset, offset + PAGE_SIZE);

    const refetch = () => {
        startTransition(async () => {
            try {
                setPlaylists(await getUserPlaylists());
                setOffset(0);
            } catch (err) {
                console.error('Failed to fetch playlists', err);
            }
        });
    };

    if (isPending) return <LoadingScreen />;

    return (
        <div className="flex min-h-screen flex-col items-center justify-start p-8 pt-20 sm:p-20">
            <h1 className="font-corben mb-2 text-center text-3xl font-bold md:text-4xl">
                {greeting || '\u00A0'}
            </h1>
            <p className="text-secondary-text">
                Choose a playlist to sort. The{' '}
                <HueifiedIcon className="inline-block align-text-bottom" /> icon indicates playlists
                created by Hueify.
            </p>

            <div className="mt-8 w-full max-w-5xl">
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:justify-between">
                    <input
                        type="search"
                        aria-label="Search playlists"
                        placeholder="Search playlists"
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setOffset(0);
                        }}
                        className="border-border bg-surface placeholder:text-secondary-text w-full rounded-full border px-4 py-2 sm:max-w-xs"
                    />
                    <label className="text-secondary-text flex items-center gap-2 text-sm">
                        Order by
                        <select
                            value={order}
                            onChange={(e) => {
                                setOrder(e.target.value as PlaylistOrder);
                                setOffset(0);
                            }}
                            className="border-border bg-surface text-foreground cursor-pointer rounded-full border px-3 py-2"
                        >
                            {Object.entries(PLAYLIST_ORDERS).map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>

                {matches.length === 0 && (
                    <p className="text-secondary-text py-12 text-center">
                        {query.trim()
                            ? `No playlists match “${query.trim()}”.`
                            : 'You have no playlists yet.'}
                    </p>
                )}

                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                    {visiblePlaylists.map((pl) => (
                        <PlaylistCard key={pl.id} playlist={pl} />
                    ))}
                </ul>

                <ControlsRow
                    playlistsOffset={offset}
                    playlistsLimit={PAGE_SIZE}
                    playlistsTotal={matches.length}
                    onOffsetChange={(delta) => {
                        setOffset(offset + delta);
                        window.scrollTo({ top: 0 });
                    }}
                    onRefresh={refetch}
                    isPending={isPending}
                />
            </div>
        </div>
    );
}

function ControlsRow({
    playlistsOffset,
    playlistsLimit,
    playlistsTotal,
    onOffsetChange,
    onRefresh,
    isPending,
}: {
    playlistsOffset: number;
    playlistsLimit: number;
    playlistsTotal: number;
    onOffsetChange: (delta: number) => void;
    onRefresh: () => void;
    isPending: boolean;
}) {
    return (
        <div className="mt-6 flex items-center justify-between">
            {/* Previous button */}
            <button
                aria-label="Previous page"
                className={`hover:bg-white-active active:bg-white-active cursor-pointer rounded-full p-2 duration-300 ${
                    playlistsOffset === 0 || isPending ? 'invisible' : ''
                }`}
                onClick={() => onOffsetChange(-playlistsLimit)}
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    className="text-foreground h-6 w-6 rotate-180"
                    fill="currentColor"
                >
                    <polygon points="7.293 4.707 14.586 12 7.293 19.293 8.707 20.707 17.414 12 8.707 3.293 7.293 4.707" />
                </svg>
            </button>

            {/* Refresh button */}
            <button
                onClick={onRefresh}
                aria-label="Refresh playlists"
                className={`hover:bg-white-active active:bg-white-active cursor-pointer rounded-full p-2 duration-300 ${
                    isPending ? 'cursor-not-allowed opacity-50' : ''
                }`}
                disabled={isPending}
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    className="text-foreground h-6 w-6"
                    fill="currentColor"
                >
                    <path d="M 7.59375 3 L 9.0625 5 L 13 5 C 16.324219 5 19 7.675781 19 11 L 19 15 L 16 15 L 20 20.46875 L 24 15 L 21 15 L 21 11 C 21 6.59375 17.40625 3 13 3 Z M 4 3.53125 L 0 9 L 3 9 L 3 13 C 3 17.40625 6.59375 21 11 21 L 16.40625 21 L 14.9375 19 L 11 19 C 7.675781 19 5 16.324219 5 13 L 5 9 L 8 9 Z" />
                </svg>
            </button>

            {/* Next button */}
            <button
                aria-label="Next page"
                className={`hover:bg-white-active active:bg-white-active cursor-pointer rounded-full p-2 duration-300 ${
                    playlistsOffset + playlistsLimit >= playlistsTotal || isPending
                        ? 'invisible'
                        : ''
                }`}
                onClick={() => onOffsetChange(playlistsLimit)}
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    className="text-foreground h-6 w-6"
                    fill="currentColor"
                >
                    <polygon points="7.293 4.707 14.586 12 7.293 19.293 8.707 20.707 17.414 12 8.707 3.293 7.293 4.707" />
                </svg>
            </button>
        </div>
    );
}
