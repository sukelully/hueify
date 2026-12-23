import chroma from 'chroma-js';
import ColorThief, { LCHColor, RGBColor } from 'colorthief';
import { TrackObject, EpisodeObject } from '@/types/spotify/playlist';

// This should really be a class...

const IMAGE_LOAD_TIMEOUT = 8000;
const FALLBACK_COLOR: RGBColor = [128, 128, 128];
const COLORTHIEF_QUALIY = 2;

export type ProcessedTrack = {
    track: TrackObject | EpisodeObject;
    dominantColor: LCHColor;
    colorPalette: LCHColor[];
    lch: LCHColor;
};

// Convert RGB to LCH color format
export const getLCH = (rgb: [number, number, number]): [number, number, number] => {
    try {
        return chroma(rgb).lch() as [number, number, number];
    } catch {
        console.warn('Could not convert RGB to LCH, returning fallback');
        return [50, 0, 0];
    }
};

// Get artwork src for track and episode objects
// TODO: Implement caching
export const getArtworkUrl = (track: TrackObject | EpisodeObject, index: number = 1): string => {
    const FALLBACK_IMAGE = '/spotify/spotify-green.png';

    if (index < 0 || index > 2) throw new Error('Artwork index out of range');

    const images = 'album' in track ? track.album?.images : track.images;
    if (!images?.length) return FALLBACK_IMAGE;

    return images[index]?.url || images[2]?.url || FALLBACK_IMAGE;
};

// Extract artwork colors with ColorThief
const processTrack = async (
    thief: ColorThief,
    track: TrackObject | EpisodeObject
): Promise<{
    track: TrackObject | EpisodeObject;
    dominantColor: RGBColor;
    colorPalette: RGBColor[];
    lch: LCHColor;
}> => {
    const artworkUrl = getArtworkUrl(track);

    return await new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'Anonymous';

        const fallback = () => ({
            track,
            dominantColor: FALLBACK_COLOR,
            colorPalette: [FALLBACK_COLOR],
            lch: getLCH(FALLBACK_COLOR),
        });

        // A slow image must not reject the whole batch
        const imgTimeout = setTimeout(() => {
            console.warn(`Image load timeout for ${track.name}, fallback used`);
            img.onload = null;
            img.onerror = null;
            resolve(fallback());
        }, IMAGE_LOAD_TIMEOUT);

        img.onload = () => {
            clearTimeout(imgTimeout);
            try {
                // Extract colors
                const dominantColor = thief.getColor(img, COLORTHIEF_QUALIY) as RGBColor;
                const colorPalette = (thief.getPalette(img) as RGBColor[]) || [dominantColor];

                resolve({ track, dominantColor, colorPalette, lch: getLCH(dominantColor) });
            } catch {
                console.warn(`ColorThief failed for ${track.name}, fallback used`);
                resolve(fallback());
            }
        };

        img.onerror = () => {
            clearTimeout(imgTimeout);
            console.warn(`ColorThief failed for ${track.name}, fallback used`);
            resolve(fallback());
        };

        img.src = artworkUrl;
    });
};

// Keep only the first track from each album (episodes have no album and are always kept)
export const limitOnePerAlbum = <T extends { track: TrackObject | EpisodeObject }>(
    items: T[]
): T[] => {
    const seen = new Set<string>();
    return items.filter(({ track }) => {
        const albumId = 'album' in track ? track.album?.id : undefined;
        if (!albumId) return true;
        if (seen.has(albumId)) return false;
        seen.add(albumId);
        return true;
    });
};

// Extract color from tracks in a batch
export const chunkTracks = async (
    tracks: (TrackObject | EpisodeObject)[],
    thief: ColorThief,
    setProgress: (val: number) => void,
    setProcessedTracks: (tracks: ProcessedTrack[]) => void
) => {
    const BATCH_SIZE = 5;
    const results = [];

    for (let i = 0; i < tracks.length; i += BATCH_SIZE) {
        const batch = tracks.slice(i, i + BATCH_SIZE);
        const batchResults = await Promise.all(batch.map((track) => processTrack(thief, track)));
        results.push(...batchResults);
        setProgress(results.length);
        setProcessedTracks([...results]);
    }
    return results;
};
