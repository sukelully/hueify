import ColorThief, { RGBColor } from 'colorthief';
import { TrackObject, EpisodeObject } from '@/types/spotify/playlist';
import { getDominantColor } from './dominantColor';

// This should really be a class...

const IMAGE_LOAD_TIMEOUT = 8000;
const FALLBACK_COLOR: RGBColor = [128, 128, 128];
const SAMPLE_SIZE = 64;
const PALETTE_SIZE = 10;

export type ProcessedTrack = {
    track: TrackObject | EpisodeObject;
    dominantColor: RGBColor;
    colorPalette: RGBColor[];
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

// Read the artwork's pixels at a reduced size
const samplePixels = (img: HTMLImageElement): Uint8ClampedArray => {
    const canvas = document.createElement('canvas');
    canvas.width = SAMPLE_SIZE;
    canvas.height = SAMPLE_SIZE;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Canvas is not available');
    context.drawImage(img, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
    return context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data;
};

// Extract the dominant color, plus a ColorThief palette of alternatives
const processTrack = async (
    thief: ColorThief,
    track: TrackObject | EpisodeObject
): Promise<{
    track: TrackObject | EpisodeObject;
    dominantColor: RGBColor;
    colorPalette: RGBColor[];
}> => {
    const artworkUrl = getArtworkUrl(track);

    return await new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'Anonymous';

        const fallback = () => ({
            track,
            dominantColor: FALLBACK_COLOR,
            colorPalette: [FALLBACK_COLOR],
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
                const dominantColor = getDominantColor(samplePixels(img)) ?? FALLBACK_COLOR;
                const alternatives = thief.getPalette(img, PALETTE_SIZE) ?? [];
                const colorPalette = [dominantColor, ...alternatives].slice(0, PALETTE_SIZE);

                resolve({ track, dominantColor, colorPalette });
            } catch {
                console.warn(`Color extraction failed for ${track.name}, fallback used`);
                resolve(fallback());
            }
        };

        img.onerror = () => {
            clearTimeout(imgTimeout);
            console.warn(`Color extraction failed for ${track.name}, fallback used`);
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
