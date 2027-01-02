import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import PlaylistClient from '../app/playlist/[id]/PlaylistClient';
import type { PlaylistResponse } from '@/types/spotify/playlist';

const mocks = vi.hoisted(() => ({
    createPlaylist: vi.fn(),
    populatePlaylist: vi.fn(),
    push: vi.fn(),
    processedTracks: [] as unknown[],
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock('@/lib/actions', () => ({
    createPlaylist: mocks.createPlaylist,
    populatePlaylist: mocks.populatePlaylist,
}));
vi.mock('@/hooks/useProcessTracks', () => ({
    useProcessTracks: () => ({ processedTracks: mocks.processedTracks, isLoading: false }),
}));

const COLORS = [
    [210, 30, 30],
    [30, 170, 60],
    [30, 60, 210],
];

const playlistWith = (trackCount: number) => {
    mocks.processedTracks = Array.from({ length: trackCount }, (_, i) => ({
        track: {
            id: `${i}`,
            name: `Track ${i}`,
            uri: `spotify:track:${i}`,
            album: { id: `album-${i}`, images: [] },
        },
        dominantColor: COLORS[i % 3],
        colorPalette: COLORS,
    }));
    return {
        id: 'source',
        name: 'My Mix',
        items: { items: mocks.processedTracks },
    } as unknown as PlaylistResponse;
};

const save = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Save playlist to Spotify' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create playlist' }));
};

beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('open', vi.fn());
    // jsdom doesn't implement modal dialogs
    HTMLDialogElement.prototype.showModal = function () {
        this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
        this.open = false;
    };
});
afterEach(cleanup);

test('saves every track, grouped by color, to a new playlist', async () => {
    mocks.createPlaylist.mockResolvedValue('new');
    render(<PlaylistClient playlist={playlistWith(30)} session={null} />);
    save();

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/'));
    expect(mocks.createPlaylist).toHaveBeenCalledWith('My Mix (Hueify)', 'source');

    const [playlistId, uris] = mocks.populatePlaylist.mock.calls[0] as [string, string[]];
    expect(playlistId).toBe('new');
    expect(new Set(uris).size).toBe(30);
    const colors = uris.map((uri) => Number(uri.split(':')[2]) % 3);
    expect(colors.filter((color, i) => color !== colors[i - 1])).toHaveLength(3);
});

test('stays on the page when saving fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.createPlaylist.mockRejectedValue(new Error('Spotify is down'));
    render(<PlaylistClient playlist={playlistWith(30)} session={null} />);
    save();

    expect(await screen.findByRole('button', { name: 'Save playlist to Spotify' })).toBeDefined();
    expect(mocks.populatePlaylist).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
});

test('turns down playlists that are too short', () => {
    render(<PlaylistClient playlist={playlistWith(5)} session={null} />);
    expect(screen.queryByRole('button', { name: 'Save playlist to Spotify' })).toBeNull();
});
