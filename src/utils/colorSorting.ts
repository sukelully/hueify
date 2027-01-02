import chroma from 'chroma-js';
import { GRAY_CHROMA } from './dominantColor';

type RGB = [number, number, number];

type ColorKey<T> = {
    item: T;
    l: number; // OKLab lightness, 0-1
    a: number;
    b: number;
    hue: number; // OKLCH hue, 0-360
    isGray: boolean;
};

export const SORT_MODES = {
    rainbow: 'Rainbow',
    bands: 'Rainbow bands',
    smooth: 'Smooth blend',
    lightness: 'Light to dark',
} as const;

export type SortMode = keyof typeof SORT_MODES;

export const SORT_DESCRIPTIONS: Record<SortMode, string> = {
    rainbow:
        'Follows the color wheel from one hue to the next. Black, white and gray covers go last.',
    bands: 'Groups similar hues together, then alternates light to dark and dark to light within each group. Black, white and gray covers go last.',
    smooth: 'Keeps the color change between neighboring covers as small as it can, so it may not follow strict rainbow order.',
    lightness: 'Goes from the lightest cover to the darkest, whatever their hue.',
};

const HUE_BAND = 30;
// How far around the hue circle a color still counts as similar to the start color
const SIMILAR_HUE = 45;
// Lightness varies far more than hue between covers, so at full weight it breaks up the rainbow
const LIGHTNESS_WEIGHT = 0.4;
// Each smoothing pass compares every pair, so long playlists get fewer passes to stay responsive
const MAX_SMOOTHING_PASSES = 40;
const MAX_SMOOTHING_COMPARISONS = 20_000_000;

const toKey = <T>(item: T, rgb: RGB): ColorKey<T> => {
    const color = chroma(rgb);
    const [l, a, b] = color.oklab();
    const [, c, h] = color.oklch();
    const isGray = isNaN(h) || c < GRAY_CHROMA;
    return { item, l, a, b, hue: isGray ? 0 : h, isGray };
};

// Hue is a circle, so a fixed start splits whichever colors sit on it between both ends of the
// playlist. Starting after the widest gap puts the break where there are no colors to split.
export const findHueStart = (hues: number[]): number => {
    if (hues.length === 0) return 0;
    const sorted = [...hues].sort((x, y) => x - y);
    let start = sorted[0];
    let widest = sorted[0] + 360 - sorted[sorted.length - 1];
    for (let i = 1; i < sorted.length; i++) {
        const gap = sorted[i] - sorted[i - 1];
        if (gap > widest) {
            widest = gap;
            start = sorted[i];
        }
    }
    return start;
};

const hueDistance = (x: number, y: number) => Math.abs(((x - y + 540) % 360) - 180);

const closest = <T>(keys: ColorKey<T>[], measure: (key: ColorKey<T>) => number) =>
    keys.reduce((best, key) => (measure(key) < measure(best) ? key : best));

// Colors in hue order, then grays from light to dark. A start color moves the closest hue to the
// front, and a gray start puts the grays first instead.
const sortByHue = <T>(
    keys: ColorKey<T>[],
    banded: boolean,
    from: ColorKey<null> | null
): ColorKey<T>[] => {
    const colors = keys.filter((k) => !k.isGray);
    const grays = keys.filter((k) => k.isGray).sort((x, y) => y.l - x.l);
    const hueFrom = from && !from.isGray && colors.length > 0 ? from.hue : null;
    let start: number;
    if (hueFrom === null) {
        start = findHueStart(colors.map((k) => k.hue));
    } else {
        start = closest(colors, (k) => hueDistance(k.hue, hueFrom)).hue;
        // Center the first band on the start so similar hues on both sides stay with it
        if (banded) start -= HUE_BAND / 2;
    }
    const offset = (k: ColorKey<T>) => (k.hue - start + 720) % 360;

    if (!banded) {
        // Run towards the side with more colors like the start, so they follow it instead of
        // ending up at the far end
        const ahead = colors.filter((k) => offset(k) > 0 && offset(k) <= SIMILAR_HUE).length;
        const behind = colors.filter((k) => offset(k) >= 360 - SIMILAR_HUE).length;
        const reversed = hueFrom !== null && behind > ahead;
        const position = (k: ColorKey<T>) => (reversed ? (360 - offset(k)) % 360 : offset(k));
        colors.sort((x, y) => position(x) - position(y) || y.l - x.l);
    } else {
        // Alternate the lightness direction so each band starts where the last one ended
        const band = (k: ColorKey<T>) => Math.floor(offset(k) / HUE_BAND);
        const occupied = [...new Set(colors.map(band))].sort((x, y) => x - y);
        const direction = new Map(occupied.map((b, i) => [b, i % 2 === 0 ? 1 : -1]));
        colors.sort((x, y) => band(x) - band(y) || (y.l - x.l) * direction.get(band(x))!);
    }

    if (from?.isGray) {
        if (from.l < 0.5) grays.reverse();
        return [...grays, ...colors];
    }
    return [...colors, ...grays];
};

const distance = (x: ColorKey<unknown>, y: ColorKey<unknown>) =>
    Math.hypot((x.l - y.l) * LIGHTNESS_WEIGHT, x.a - y.a, x.b - y.b);

// 2-opt: reverse any stretch that shortens the total color distance between neighbors.
// Starting from hue order keeps the overall rainbow and makes the result repeatable.
const smoothPath = <T>(keys: ColorKey<T>[], from: ColorKey<null> | null): ColorKey<T>[] => {
    const path = sortByHue(keys, false, from);
    const last = path.length - 1;

    // With a start color, the closest track goes first and stays there
    if (from && path.length > 0) {
        const first = closest(path, (k) => distance(k, from));
        path.splice(path.indexOf(first), 1);
        path.unshift(first);
    }

    const passes = Math.min(
        MAX_SMOOTHING_PASSES,
        Math.ceil(MAX_SMOOTHING_COMPARISONS / path.length ** 2)
    );

    for (let pass = 0; pass < passes; pass++) {
        let improved = false;
        for (let i = from ? 1 : 0; i < last; i++) {
            for (let j = i + 1; j <= last; j++) {
                // The path is open, so its two ends have no outer neighbor to measure
                const before =
                    (i > 0 ? distance(path[i - 1], path[i]) : 0) +
                    (j < last ? distance(path[j], path[j + 1]) : 0);
                const after =
                    (i > 0 ? distance(path[i - 1], path[j]) : 0) +
                    (j < last ? distance(path[i], path[j + 1]) : 0);
                if (after < before - 1e-9) {
                    for (let x = i, y = j; x < y; x++, y--) {
                        [path[x], path[y]] = [path[y], path[x]];
                    }
                    improved = true;
                }
            }
        }
        if (!improved) break;
    }
    return path;
};

// The start color has no effect in lightness mode, which has no hue order to rotate
export const sortByColor = <T>(
    items: T[],
    getColor: (item: T) => RGB,
    mode: SortMode,
    startColor: RGB | null = null
): T[] => {
    const keys = items.map((item) => toKey(item, getColor(item)));
    const from = startColor && toKey(null, startColor);

    switch (mode) {
        case 'rainbow':
            return sortByHue(keys, false, from).map((k) => k.item);
        case 'bands':
            return sortByHue(keys, true, from).map((k) => k.item);
        case 'smooth':
            return smoothPath(keys, from).map((k) => k.item);
        case 'lightness':
            return keys.sort((x, y) => y.l - x.l).map((k) => k.item);
    }
};
