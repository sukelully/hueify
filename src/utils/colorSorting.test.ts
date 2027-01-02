import chroma from 'chroma-js';
import { expect, test } from 'vitest';
import { findHueStart, sortByColor, SORT_MODES, SortMode } from './colorSorting';

type RGB = [number, number, number];

const sort = (colors: RGB[], mode: SortMode, start: RGB | null = null) =>
    sortByColor(colors, (c) => c, mode, start);
const oklch = (l: number, c: number, h: number) => chroma.oklch(l, c, h).rgb() as RGB;

const pathLength = (colors: RGB[]) =>
    colors.slice(1).reduce((sum, color, i) => {
        const [l1, a1, b1] = chroma(colors[i]).oklab();
        const [l2, a2, b2] = chroma(color).oklab();
        return sum + Math.hypot(l1 - l2, a1 - a2, b1 - b2);
    }, 0);

// Deterministic spread of colors
const sample = Array.from(
    { length: 60 },
    (_, i): RGB => [(i * 97) % 256, (i * 57 + 40) % 256, (i * 151 + 90) % 256]
);

test('every mode keeps every item and leaves the input alone', () => {
    const before = structuredClone(sample);
    for (const mode of Object.keys(SORT_MODES) as SortMode[]) {
        expect([...sort(sample, mode)].sort()).toEqual([...sample].sort());
        expect(sort([], mode)).toEqual([]);
    }
    expect(sample).toEqual(before);
});

test('findHueStart begins after the widest gap', () => {
    expect(findHueStart([350, 10, 100])).toBe(350);
    expect(findHueStart([10, 20, 200])).toBe(200);
    expect(findHueStart([])).toBe(0);
});

test('rainbow keeps reds on both sides of 0 degrees together', () => {
    const pink = oklch(0.6, 0.12, 355);
    const red = oklch(0.6, 0.12, 15);
    const green = oklch(0.6, 0.12, 140);
    expect(sort([green, red, pink], 'rainbow')).toEqual([pink, red, green]);
});

test('rainbow puts grays last, light to dark', () => {
    const red: RGB = [200, 30, 30];
    expect(sort([[20, 20, 20], [240, 240, 240], red], 'rainbow')).toEqual([
        red,
        [240, 240, 240],
        [20, 20, 20],
    ]);
});

test('bands alternate lightness direction', () => {
    const [lightRed, darkRed] = [oklch(0.7, 0.1, 20), oklch(0.4, 0.1, 22)];
    const [lightGreen, darkGreen] = [oklch(0.7, 0.1, 155), oklch(0.4, 0.1, 157)];
    expect(sort([lightGreen, lightRed, darkGreen, darkRed], 'bands')).toEqual([
        lightRed,
        darkRed,
        darkGreen,
        lightGreen,
    ]);
});

test('smooth has smaller color steps than rainbow', () => {
    expect(pathLength(sort(sample, 'smooth'))).toBeLessThan(pathLength(sort(sample, 'rainbow')));
});

test('lightness runs light to dark', () => {
    expect(
        sort(
            [
                [0, 0, 0],
                [255, 255, 255],
                [128, 128, 128],
            ],
            'lightness'
        )
    ).toEqual([
        [255, 255, 255],
        [128, 128, 128],
        [0, 0, 0],
    ]);
});

test('rainbow and smooth start at the chosen color and keep every item', () => {
    for (const mode of ['rainbow', 'smooth'] as const) {
        for (const start of sample.slice(0, 10)) {
            const sorted = sort(sample, mode, start);
            expect(sorted[0]).toEqual(start);
            expect([...sorted].sort()).toEqual([...sample].sort());
        }
    }
});

test('a start color missing from the playlist uses the closest hue, across 0 degrees', () => {
    const pink = oklch(0.6, 0.12, 355);
    const green = oklch(0.6, 0.12, 140);
    const blue = oklch(0.6, 0.12, 250);
    expect(sort([green, blue, pink], 'rainbow', oklch(0.6, 0.12, 10))).toEqual([pink, green, blue]);
});

test('bands keep hues on both sides of the start color in the first band', () => {
    const before = oklch(0.5, 0.1, 130);
    const start = oklch(0.7, 0.1, 140);
    const red = oklch(0.6, 0.1, 20);
    expect(sort([before, red, start], 'bands', start)).toEqual([start, before, red]);
});

test('a black start color puts grays first, dark to light', () => {
    const red: RGB = [200, 30, 30];
    const [black, white]: RGB[] = [
        [20, 20, 20],
        [240, 240, 240],
    ];
    expect(sort([white, red, black], 'rainbow', black)).toEqual([black, white, red]);
});

test('a start color works when the playlist is empty or has only grays', () => {
    const gray: RGB = [128, 128, 128];
    for (const mode of Object.keys(SORT_MODES) as SortMode[]) {
        expect(sort([], mode, [200, 30, 30])).toEqual([]);
        expect(sort([gray], mode, [200, 30, 30])).toEqual([gray]);
    }
});

test('rainbow runs towards the side with more colors like the start', () => {
    const [olive, leaf, green, blue] = [110, 125, 140, 250].map((h) => oklch(0.6, 0.1, h));
    expect(sort([blue, olive, green, leaf], 'rainbow', green)).toEqual([green, leaf, olive, blue]);
});
