import chroma from 'chroma-js';

type RGB = [number, number, number];

// Below this OKLCH chroma a color reads as gray and its hue is mostly noise
export const GRAY_CHROMA = 0.035;

const HUE_BINS = 36;
const LIGHTNESS_BINS = 10;
// A cover with less color than this reads as black, white or gray
const MIN_COLORED_SHARE = 0.12;

type Pixel = { l: number; a: number; b: number; c: number; h: number };

const average = (pixels: Pixel[]): RGB => {
    const sum = pixels.reduce((acc, p) => ({ l: acc.l + p.l, a: acc.a + p.a, b: acc.b + p.b }), {
        l: 0,
        a: 0,
        b: 0,
    });
    const n = pixels.length;
    return chroma.oklab(sum.l / n, sum.a / n, sum.b / n).rgb() as RGB;
};

// Index of the heaviest bin, counting its neighbors so a color split across two bins still wins
const peakBin = (bins: number[], circular: boolean): number => {
    const at = (i: number) => (circular ? bins[(i + bins.length) % bins.length] : (bins[i] ?? 0));
    const scores = bins.map((_, i) => at(i - 1) + at(i) + at(i + 1));
    return scores.indexOf(Math.max(...scores));
};

// The color a cover reads as at a glance: its largest hue, with vivid pixels counting for more.
// Takes RGBA data from a canvas. Returns null when every pixel is transparent.
export const getDominantColor = (data: Uint8ClampedArray): RGB | null => {
    const pixels: Pixel[] = [];
    for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue;
        const [l, a, b] = chroma(data[i], data[i + 1], data[i + 2]).oklab();
        const h = (Math.atan2(b, a) * 180) / Math.PI;
        pixels.push({ l, a, b, c: Math.hypot(a, b), h: (h + 360) % 360 });
    }
    if (pixels.length === 0) return null;

    const colored = pixels.filter((p) => p.c >= GRAY_CHROMA);

    if (colored.length / pixels.length < MIN_COLORED_SHARE) {
        const grays = pixels.filter((p) => p.c < GRAY_CHROMA);
        const binOf = (p: Pixel) => Math.min(LIGHTNESS_BINS - 1, Math.floor(p.l * LIGHTNESS_BINS));
        const bins = new Array<number>(LIGHTNESS_BINS).fill(0);
        grays.forEach((p) => bins[binOf(p)]++);
        const peak = peakBin(bins, false);
        return average(grays.filter((p) => Math.abs(binOf(p) - peak) <= 1));
    }

    const binOf = (p: Pixel) => Math.floor((p.h / 360) * HUE_BINS) % HUE_BINS;
    const bins = new Array<number>(HUE_BINS).fill(0);
    colored.forEach((p) => (bins[binOf(p)] += p.c));
    const peak = peakBin(bins, true);
    return average(
        colored.filter((p) => {
            const steps = Math.abs(binOf(p) - peak);
            return Math.min(steps, HUE_BINS - steps) <= 1;
        })
    );
};
