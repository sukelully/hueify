import { describe, expect, test } from 'vitest';
import { isHueifiedPlaylist } from './hueified';

const playlist = { id: 'abc', name: 'my sun', description: null };

describe('isHueifiedPlaylist', () => {
    test('matches a logged playlist even after it has been renamed', () => {
        expect(isHueifiedPlaylist(playlist, new Set(['abc']))).toBe(true);
    });

    test('falls back to the name suffix and description for playlists without a log entry', () => {
        expect(isHueifiedPlaylist({ ...playlist, name: 'my sun (Hueify)' }, new Set())).toBe(true);
        expect(
            isHueifiedPlaylist({ ...playlist, description: 'Sorted with Hueify' }, new Set())
        ).toBe(true);
    });

    test('ignores other playlists', () => {
        expect(isHueifiedPlaylist(playlist, new Set(['xyz']))).toBe(false);
    });
});
