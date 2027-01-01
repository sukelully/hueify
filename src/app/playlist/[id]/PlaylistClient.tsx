'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import NextImage from 'next/image';
import { PlaylistResponse } from '@/types/spotify/playlist';
import { createPlaylist, populatePlaylist } from '@/lib/actions';
import LoadingScreen from '@/components/LoadingScreen';
import ConfirmSaveDialog from './ConfirmSaveDialog';
import { useProcessTracks } from '@/hooks/useProcessTracks';
import { getLCH, getArtworkUrl, limitOnePerAlbum } from '@/utils/colorProcessing';
import type { ProcessedTrack } from '@/utils/colorProcessing';
import type { Session } from '@/lib/auth';
import { HUEIFY_NAME_SUFFIX } from '@/utils/hueified';

const HUE_BUCKET = 15;
const CHROMA_BUCKET = 10;

type PlaylistClientProps = {
    playlist: PlaylistResponse;
    session: Session | null;
};

export default function PlaylistClient({ playlist, session }: PlaylistClientProps) {
    const { processedTracks, isLoading } = useProcessTracks(playlist.id);
    const [manualColors, setManualColors] = useState<Record<string, [number, number, number]>>({});
    const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [onePerAlbum, setOnePerAlbum] = useState(false);
    const [isConfirming, setIsConfirming] = useState(false);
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

    // Sort tracks by bucketed LCH hue, then chroma, then lightness (consistent total order)
    const sortedTracks = useMemo(() => {
        const visible = onePerAlbum ? limitOnePerAlbum(processedTracks) : processedTracks;

        const keyed = visible.map((item) => {
            const [l, c, h] = getLCH(
                manualColors[getArtworkUrl(item.track, 1)] ?? item.dominantColor
            );
            const achromatic = isNaN(h) || c < 5;
            return {
                item,
                hue: achromatic ? Math.round(360 / HUE_BUCKET) : Math.round(h / HUE_BUCKET),
                chroma: Math.round(c / CHROMA_BUCKET),
                l,
            };
        });

        return keyed
            .sort((a, b) => a.hue - b.hue || b.chroma - a.chroma || b.l - a.l)
            .map((k) => k.item);
    }, [processedTracks, manualColors, onePerAlbum]);

    const sortedTrackUris = useMemo(
        () =>
            sortedTracks
                .map((item) => ('uri' in item.track && item.track.uri ? item.track.uri : null))
                .filter((uri): uri is string => uri !== null),
        [sortedTracks]
    );

    if (isLoading || isSaving)
        return <LoadingScreen message={isSaving ? 'Saving playlist...' : null} />;

    if ((playlist.items?.items.length ?? 0) < 30) {
        return (
            <div className="mt-14 flex h-full w-full flex-col items-center justify-center p-4 md:mt-1">
                <div className="flex max-w-md flex-col items-center text-center">
                    <h1 className="font-corben mb-4 text-xl font-bold">
                        Give me something to work with...
                    </h1>
                    <p className="text-sm text-gray-600 md:text-base dark:text-gray-400">
                        Playlists need at least 30 tracks to create a proper color arrangement. Add
                        more songs and try again!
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
                <label className="text-secondary-text mb-2 flex cursor-pointer items-center justify-center gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={onePerAlbum}
                        onChange={(e) => setOnePerAlbum(e.target.checked)}
                    />
                    One track per album
                </label>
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

                                {/* Open in Spotify Button */}
                                <a
                                    href={`https://open.spotify.com/track/${track.track.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-background hover:bg-black-active active:bg-black-active mt-4 cursor-pointer rounded-lg bg-black px-4 py-2 text-center font-bold duration-300 dark:bg-white"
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
