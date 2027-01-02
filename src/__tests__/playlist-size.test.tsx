import { render, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import PlaylistClient from '@/app/playlist/[id]/PlaylistClient';
import { getPlaylistTracks } from '@/lib/actions';
import { MAX_TRACKS } from '@/lib/constants';
import type { PlaylistResponse } from '@/types/spotify/playlist';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('colorthief', () => ({ default: class {} }));
vi.mock('@/lib/actions', () => ({
    getPlaylistTracks: vi.fn().mockResolvedValue([]),
    createPlaylist: vi.fn(),
    populatePlaylist: vi.fn(),
}));

const playlist = (total: number) =>
    ({ id: 'abc', name: 'Big one', items: { total, items: [] } }) as unknown as PlaylistResponse;

beforeEach(() => vi.clearAllMocks());

test('a playlist over the maximum is refused without loading its tracks', () => {
    render(<PlaylistClient playlist={playlist(MAX_TRACKS + 1)} session={null} />);
    expect(screen.getByText(/up to 5,000 tracks/).textContent).toContain('5,001');
    expect(getPlaylistTracks).not.toHaveBeenCalled();
});

test('a playlist at the maximum is loaded', () => {
    render(<PlaylistClient playlist={playlist(MAX_TRACKS)} session={null} />);
    expect(getPlaylistTracks).toHaveBeenCalledWith('abc');
});
