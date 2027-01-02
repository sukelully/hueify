'use client';

import { useState, useEffect } from 'react';
import ColorThief from 'colorthief';
import { getPlaylistTracks } from '@/lib/actions';
import { chunkTracks } from '@/utils/colorProcessing';
import type { ProcessedTrack } from '@/utils/colorProcessing';

export function useProcessTracks(playlistId: string, enabled = true) {
    const [processedTracks, setProcessedTracks] = useState<ProcessedTrack[]>([]);
    const [progress, setProgress] = useState(0);
    const [totalTracks, setTotalTracks] = useState(0);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!enabled) return;
        let cancelled = false;

        const processColors = async () => {
            try {
                const tracks = await getPlaylistTracks(playlistId);
                if (cancelled) return;
                setTotalTracks(tracks.length);
                if (tracks.length === 0) return;

                const thief = new ColorThief();
                await chunkTracks(
                    tracks,
                    thief,
                    (val) => !cancelled && setProgress(val),
                    (res) => !cancelled && setProcessedTracks(res)
                );
            } catch {
                console.error('Error processing playlist colors');
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        processColors();
        return () => {
            cancelled = true;
        };
    }, [playlistId, enabled]);

    return { processedTracks, isLoading, progress, totalTracks };
}
