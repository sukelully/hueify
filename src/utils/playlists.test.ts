import { describe, expect, test } from 'vitest';
import type { DashboardPlaylist } from '@/types/spotify/userPlaylists';
import { searchAndOrderPlaylists } from './playlists';

const playlists = [
    { name: 'Summer 10', items: { total: 30 } },
    { name: 'winter', items: { total: 80 } },
    { name: 'summer 9', items: { total: 50 } },
] as DashboardPlaylist[];

const names = (...args: Parameters<typeof searchAndOrderPlaylists>) =>
    searchAndOrderPlaylists(...args).map((playlist) => playlist.name);

describe('searchAndOrderPlaylists', () => {
    test('keeps the order from Spotify for recent', () => {
        expect(names(playlists, '', 'recent')).toEqual(['Summer 10', 'winter', 'summer 9']);
    });

    test('orders by name and track count without changing the original list', () => {
        expect(names(playlists, '', 'name')).toEqual(['summer 9', 'Summer 10', 'winter']);
        expect(names(playlists, '', 'tracks')).toEqual(['winter', 'summer 9', 'Summer 10']);
        expect(playlists[0].name).toBe('Summer 10');
    });

    test('searches names ignoring case and surrounding spaces', () => {
        expect(names(playlists, ' SUMMER ', 'recent')).toEqual(['Summer 10', 'summer 9']);
        expect(names(playlists, 'autumn', 'recent')).toEqual([]);
    });
});
