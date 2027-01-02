import chroma from 'chroma-js';
import { expect, test } from 'vitest';
import { getDominantColor } from './dominantColor';

type RGB = [number, number, number];

const pixels = (...areas: [RGB, number][]) =>
    new Uint8ClampedArray(
        areas.flatMap(([rgb, count]) => Array.from({ length: count }, () => [...rgb, 255]).flat())
    );
const hue = (rgb: RGB | null) => chroma(rgb!).oklch()[2];

const YELLOW: RGB = [250, 180, 40];
const NAVY: RGB = [20, 25, 70];
const BLACK: RGB = [5, 5, 5];
const WHITE: RGB = [250, 250, 250];

test('picks the color covering most of the artwork', () => {
    expect(getDominantColor(pixels([YELLOW, 70], [NAVY, 30]))).toEqual(YELLOW);
});

test('picks a strong accent over a black background', () => {
    expect(hue(getDominantColor(pixels([BLACK, 75], [YELLOW, 25])))).toBeCloseTo(hue(YELLOW), 0);
});

test('ignores a tiny accent and returns the main gray', () => {
    expect(getDominantColor(pixels([BLACK, 70], [WHITE, 25], [YELLOW, 5]))).toEqual(BLACK);
});

test('averages reds on both sides of 0 degrees as red', () => {
    const red = getDominantColor(pixels([[220, 40, 70], 50], [[220, 45, 50], 50]))!;
    expect(red[0]).toBeGreaterThan(200);
    expect(red[1]).toBeLessThan(60);
});

test('returns null for a fully transparent image', () => {
    expect(getDominantColor(new Uint8ClampedArray([0, 0, 0, 0]))).toBeNull();
});
