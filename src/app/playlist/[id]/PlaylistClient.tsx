'use client';

import { useState, useMemo, useDeferredValue } from 'react';
import { useRouter } from 'next/navigation';
import NextImage from 'next/image';
import chroma from 'chroma-js';
import { PlaylistResponse } from '@/types/spotify/playlist';
import { createPlaylist, populatePlaylist } from '@/lib/actions';
import LoadingScreen from '@/components/LoadingScreen';
import ConfirmSaveDialog from './ConfirmSaveDialog';
import SortInfoDialog from './SortInfoDialog';
import { useProcessTracks } from '@/hooks/useProcessTracks';
import { getArtworkUrl, limitOnePerAlbum } from '@/utils/colorProcessing';
import type { ProcessedTrack } from '@/utils/colorProcessing';
import { SORT_MODES, sortByColor } from '@/utils/colorSorting';
import type { SortMode } from '@/utils/colorSorting';
import type { Session } from '@/lib/auth';
import { HUEIFY_NAME_SUFFIX } from '@/utils/hueified';
import { MAX_TRACKS, MIN_TRACKS } from '@/lib/constants';

type PlaylistClientProps = {
    playlist: PlaylistResponse;
    session: Session | null;
};

export default function PlaylistClient({ playlist, session }: PlaylistClientProps) {
    const trackTotal = playlist.items?.total ?? 0;
    const isTooLong = trackTotal > MAX_TRACKS;
    const { processedTracks, isLoading } = useProcessTracks(playlist.id, !isTooLong);
    const [manualColors, setManualColors] = useState<Record<string, [number, number, number]>>({});
    const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [onePerAlbum, setOnePerAlbum] = useState(false);
    const [sortMode, setSortMode] = useState<SortMode>('rainbow');
    const [startColor, setStartColor] = useState<[number, number, number] | null>(null);
    // Dragging in the color picker fires constantly, so let the sort lag behind it
    const deferredStartColor = useDeferredValue(startColor);
    const [isConfirming, setIsConfirming] = useState(false);
    const [isSortInfoOpen, setIsSortInfoOpen] = useState(false);
    const router = useRouter();
    const newPlaylistName = `${playlist.name}${HUEIFY_NAME_SUFFIX}`;

    // Save playlist to Spotify
    const savePlaylist = async () => {
        setIsConfirming(false);
        setIsSaving(true);
        try {
            const playlistId = await createPlaylist(newPlaylistName, playlist.id);
            await populatePlaylist(playlistId, sortedTrackUris);

            window.open(`https://open.spotify.com/playlist/${playlistId}`, '_blank');
            router.push(session ? '/dashboard' : '/');
        } catch (error) {
            console.error('Failed to save playlist:', error);
        } finally {
            setIsSaving(false);
        }
    };

    // Manual pick overrides the extracted dominant color
    const getColor = (item: ProcessedTrack): [number, number, number] =>
        manualColors[getArtworkUrl(item.track, 1)] ?? item.dominantColor;

    const sortedTracks = useMemo(() => {
        // Tracks arrive in batches, so wait for the last one instead of sorting each time
        if (isLoading) return [];
        const visible = onePerAlbum ? limitOnePerAlbum(processedTracks) : processedTracks;
        return sortByColor(
            visible,
            (item) => manualColors[getArtworkUrl(item.track, 1)] ?? item.dominantColor,
            sortMode,
            deferredStartColor
        );
    }, [processedTracks, manualColors, onePerAlbum, sortMode, deferredStartColor, isLoading]);

    const sortedTrackUris = useMemo(
        () =>
            sortedTracks
                .map((item) => ('uri' in item.track && item.track.uri ? item.track.uri : null))
                .filter((uri): uri is string => uri !== null),
        [sortedTracks]
    );

    if (isTooLong) {
        return (
            <div className="mt-14 flex h-full w-full flex-col items-center justify-center p-4 md:mt-1">
                <div className="flex max-w-md flex-col items-center text-center">
                    <h1 className="font-corben mb-4 text-xl font-bold">
                        That&apos;s a lot of music...
                    </h1>
                    <p className="text-sm text-gray-600 md:text-base dark:text-gray-400">
                        Hueify can sort playlists of up to {MAX_TRACKS.toLocaleString('en')} tracks,
                        and this one has {trackTotal.toLocaleString('en')}. Split it into smaller
                        playlists and try again!
                    </p>
                </div>
            </div>
        );
    }

    if (isLoading || isSaving)
        return <LoadingScreen message={isSaving ? 'Saving playlist...' : null} />;

    if ((playlist.items?.items.length ?? 0) < MIN_TRACKS) {
        return (
            <div className="mt-14 flex h-full w-full flex-col items-center justify-center p-4 md:mt-1">
                <div className="flex max-w-md flex-col items-center text-center">
                    <h1 className="font-corben mb-4 text-xl font-bold">
                        Give me something to work with...
                    </h1>
                    <p className="text-sm text-gray-600 md:text-base dark:text-gray-400">
                        Playlists need at least {MIN_TRACKS} tracks (100-500 works well) to create a
                        suitable gradient. Add some more songs and try again!
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="mt-12 flex h-full w-full flex-col items-center p-4">
            <div className="flex h-full w-full max-w-4xl flex-col">
                <h1 className="font-corben mb-2 px-12 text-center text-xl font-bold md:px-24 md:text-3xl">
                    {playlist.name}
                </h1>
                <p className="text-secondary-text mb-2 px-12 text-center text-sm md:text-base">
                    Track out of place? Tap it to select a better color option.
                </p>
                <div className="text-secondary-text mb-2 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
                    <div className="flex items-center gap-2">
                        <label className="flex items-center gap-2">
                            Sort by
                            <select
                                value={sortMode}
                                onChange={(e) => setSortMode(e.target.value as SortMode)}
                                className="border-border bg-surface text-foreground cursor-pointer rounded-full border px-3 py-1"
                            >
                                {Object.entries(SORT_MODES).map(([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <button
                            type="button"
                            aria-label="About the sort options"
                            onClick={() => setIsSortInfoOpen(true)}
                            className="hover:text-foreground cursor-pointer rounded-full p-1 duration-300"
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2}
                                strokeLinecap="round"
                                className="h-4 w-4"
                                aria-hidden="true"
                            >
                                <circle cx="12" cy="12" r="10" />
                                <path d="M12 16v-5M12 8h.01" />
                            </svg>
                        </button>
                    </div>
                    <label className="flex cursor-pointer items-center gap-2">
                        <input
                            type="checkbox"
                            checked={onePerAlbum}
                            onChange={(e) => setOnePerAlbum(e.target.checked)}
                        />
                        One track per album
                    </label>
                    {/* Light to dark has no hue order to start from */}
                    {sortMode !== 'lightness' && sortedTracks.length > 0 && (
                        <div className="flex items-center gap-2">
                            <label className="flex cursor-pointer items-center gap-2">
                                Starting color
                                <input
                                    type="color"
                                    value={chroma(startColor ?? getColor(sortedTracks[0])).hex()}
                                    onChange={(e) =>
                                        setStartColor(
                                            chroma(e.target.value).rgb() as [number, number, number]
                                        )
                                    }
                                    className="border-border bg-surface h-7 w-10 cursor-pointer rounded border p-0.5"
                                />
                            </label>
                            {startColor && (
                                <button
                                    onClick={() => setStartColor(null)}
                                    className="hover:text-foreground cursor-pointer underline"
                                >
                                    Reset
                                </button>
                            )}
                        </div>
                    )}
                </div>
                <ul className="scrollbar-thin scrollbar-thumb-gray-400 grid flex-1 grid-cols-4 gap-2 overflow-y-auto px-4 md:grid-cols-6">
                    {sortedTracks.map((item, index) => {
                        const src = getArtworkUrl(item.track, 1);
                        const title = item.track.name || 'Unknown Track';

                        return (
                            <li
                                key={`${item.track.id}-${index}`}
                                className="flex cursor-pointer flex-col items-center gap-2 rounded-lg p-2 transition duration-200 hover:scale-105 hover:bg-gray-200 active:scale-105 active:bg-gray-200 dark:hover:bg-gray-800 dark:active:bg-gray-800"
                                onClick={() => setActiveTrackId(item.track.id)}
                            >
                                <div className="relative h-16 w-16 md:h-32 md:w-32">
                                    <NextImage
                                        src={src}
                                        alt={title}
                                        fill
                                        sizes="(max-width: 768px) 96px, 128px"
                                        className="rounded-lg object-cover"
                                        unoptimized
                                    />
                                </div>
                            </li>
                        );
                    })}
                </ul>

                <div className="mb-20 flex justify-center py-6 md:mb-16">
                    <button
                        onClick={() => setIsConfirming(true)}
                        className="btn hover:bg-black-active w-fit rounded-lg bg-black px-4 py-2 text-white dark:bg-white dark:text-black"
                    >
                        Save playlist to Spotify
                    </button>
                </div>
            </div>

            {isSortInfoOpen && <SortInfoDialog onClose={() => setIsSortInfoOpen(false)} />}

            {isConfirming && (
                <ConfirmSaveDialog
                    playlistName={newPlaylistName}
                    trackCount={sortedTrackUris.length}
                    onConfirm={savePlaylist}
                    onCancel={() => setIsConfirming(false)}
                />
            )}

            {/* Palette Popup */}
            {activeTrackId &&
                (() => {
                    const track = processedTracks.find((t) => t.track.id === activeTrackId);
                    if (!track) return null;

                    const artwork = getArtworkUrl(track.track, 1);
                    const currentColor = getColor(track);

                    return (
                        <div
                            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
                            onClick={() => setActiveTrackId(null)}
                        >
                            <div
                                className="flex flex-col justify-center rounded-lg bg-white p-6 shadow-lg dark:bg-gray-800"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <h2 className="mb-2 text-center text-lg font-bold">
                                    {track.track.name}
                                </h2>
                                {'artists' in track.track && track.track.artists ? (
                                    <p className="text-secondary-text mb-2 text-center text-sm">
                                        {track.track.artists
                                            .map((artist) => artist.name)
                                            .join(', ')}
                                    </p>
                                ) : null}

                                {/* Current Selected Color Display */}
                                <div className="mb-4 flex items-center justify-center">
                                    <div
                                        className="h-12 w-12 rounded-full border border-gray-300"
                                        style={{
                                            backgroundColor: `rgb(${currentColor[0]}, ${currentColor[1]}, ${currentColor[2]})`,
                                        }}
                                    />
                                </div>

                                {/* Color Palette */}
                                <div className="grid grid-cols-5 gap-2">
                                    {track.colorPalette.map((color, idx) => {
                                        const isSelected =
                                            currentColor.toString() === color.toString();
                                        return (
                                            <div
                                                key={idx}
                                                className={`h-6 w-6 rounded-full border ${
                                                    isSelected ? 'border-black' : 'border-gray-300'
                                                } cursor-pointer`}
                                                style={{
                                                    backgroundColor: `rgb(${color[0]}, ${color[1]}, ${color[2]})`,
                                                }}
                                                onClick={() => {
                                                    setManualColors((prev) => ({
                                                        ...prev,
                                                        [artwork]: color,
                                                    }));
                                                    setActiveTrackId(null);
                                                }}
                                            />
                                        );
                                    })}
                                </div>

                                {sortMode !== 'lightness' && (
                                    <button
                                        className="mt-4 cursor-pointer rounded-lg bg-gray-200 px-4 py-2 duration-300 hover:bg-gray-300 active:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 dark:active:bg-gray-500"
                                        onClick={() => {
                                            setStartColor(currentColor);
                                            setActiveTrackId(null);
                                        }}
                                    >
                                        Start playlist from this color
                                    </button>
                                )}

                                {/* Open in Spotify Button */}
                                <a
                                    href={`https://open.spotify.com/track/${track.track.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-background hover:bg-black-active active:bg-black-active mt-2 cursor-pointer rounded-lg bg-black px-4 py-2 text-center font-bold duration-300 dark:bg-white"
                                >
                                    Open in Spotify
                                </a>

                                <button
                                    className="mt-2 cursor-pointer rounded-lg bg-gray-200 px-4 py-2 duration-300 hover:bg-gray-300 active:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 dark:active:bg-gray-500"
                                    onClick={() => setActiveTrackId(null)}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    );
                })()}
        </div>
    );
}
