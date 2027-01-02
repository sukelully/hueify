import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
    createPlaylist,
    getPlaylist,
    getPlaylistTracks,
    getUserPlaylists,
    populatePlaylist,
} from './actions';

const mocks = vi.hoisted(() => ({
    getSession: vi.fn(),
    listUserAccounts: vi.fn(),
    getAccessToken: vi.fn(),
    getGuestAccessToken: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    fetch: vi.fn(),
}));

vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('next/server', () => ({ after: vi.fn() }));
vi.mock('@/lib/alerts', () => ({ alertGuestAccessFailure: vi.fn() }));
vi.mock('@/lib/auth', () => ({
    auth: {
        api: {
            getSession: mocks.getSession,
            listUserAccounts: mocks.listUserAccounts,
            getAccessToken: mocks.getAccessToken,
        },
    },
}));
vi.mock('@/lib/guestAccess', async (importOriginal) => ({
    ...(await importOriginal<typeof import('./guestAccess')>()),
    getGuestAccessToken: mocks.getGuestAccessToken,
}));
vi.mock('@/lib/prisma', () => ({
    default: { hueifyRun: { findMany: mocks.findMany, create: mocks.create } },
}));

const reply = (body: unknown, init?: ResponseInit) => new Response(JSON.stringify(body), init);

const request = (index: number) => {
    const [url, options] = mocks.fetch.mock.calls[index] as [string, RequestInit];
    return {
        url: new URL(url),
        token: (options.headers as Record<string, string>).Authorization,
        body: options.body ? JSON.parse(options.body as string) : undefined,
    };
};

const signIn = () => {
    mocks.getSession.mockResolvedValue({ user: { id: 'user-1' } });
    mocks.listUserAccounts.mockResolvedValue([
        { id: 'other', providerId: 'credential' },
        { id: 'spotify-account', providerId: 'spotify' },
    ]);
    mocks.getAccessToken.mockResolvedValue({ accessToken: 'user-token' });
};

beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('fetch', mocks.fetch);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mocks.getSession.mockResolvedValue(null);
    mocks.getGuestAccessToken.mockResolvedValue('guest-token');
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('access', () => {
    test('visitors use the Hueify account', async () => {
        mocks.fetch.mockResolvedValue(reply({ id: 'p1' }));
        await getPlaylist('p1');
        expect(request(0).token).toBe('Bearer guest-token');
    });

    test('signed-in users use their own Spotify account', async () => {
        signIn();
        mocks.fetch.mockResolvedValue(reply({ id: 'p1' }));
        await getPlaylist('p1');
        expect(mocks.getAccessToken.mock.calls[0][0].body).toEqual({
            accountId: 'spotify-account',
        });
        expect(request(0).token).toBe('Bearer user-token');
        expect(mocks.getGuestAccessToken).not.toHaveBeenCalled();
    });
});

describe('getPlaylistTracks', () => {
    test('loads every page and skips tracks Spotify no longer has', async () => {
        mocks.fetch
            .mockResolvedValueOnce(reply({ items: [{ item: { id: 'a' } }], next: 'more' }))
            .mockResolvedValueOnce(
                reply({ items: [{ item: null }, { item: { id: 'b' } }], next: null })
            );

        expect(await getPlaylistTracks('p1')).toEqual([{ id: 'a' }, { id: 'b' }]);
        expect(request(0).url.searchParams.get('offset')).toBe('0');
        expect(request(1).url.searchParams.get('offset')).toBe('100');
    });

    test('waits as long as Spotify asks when rate limited, then retries', async () => {
        vi.useFakeTimers();
        mocks.fetch
            .mockResolvedValueOnce(reply({}, { status: 429, headers: { 'Retry-After': '7' } }))
            .mockResolvedValueOnce(reply({ items: [{ item: { id: 'a' } }], next: null }));

        const tracks = getPlaylistTracks('p1');
        await vi.advanceTimersByTimeAsync(6900);
        expect(mocks.fetch).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(200);
        expect(await tracks).toEqual([{ id: 'a' }]);
    });

    test('fails when Spotify does', async () => {
        mocks.fetch.mockResolvedValue(reply({}, { status: 500 }));
        await expect(getPlaylistTracks('p1')).rejects.toThrow('p1');
    });
});

describe('getUserPlaylists', () => {
    const page = (offset: number, total: number) => ({
        total,
        items: Array.from({ length: Math.min(50, total - offset) }, (_, i) => ({
            id: `p${offset + i}`,
            name: `Playlist ${offset + i}`,
            description: '',
        })),
    });

    beforeEach(() => {
        signIn();
        mocks.fetch.mockImplementation(async (url: string) =>
            reply(page(Number(new URL(url).searchParams.get('offset')), 120))
        );
    });

    test('loads every page in order and flags playlists made by Hueify', async () => {
        mocks.findMany.mockResolvedValue([{ playlistId: 'p7' }]);
        const playlists = await getUserPlaylists();
        expect(playlists.map((p) => p.id)).toEqual(Array.from({ length: 120 }, (_, i) => `p${i}`));
        expect(playlists.filter((p) => p.isHueified).map((p) => p.id)).toEqual(['p7']);
    });

    test('still loads when the database is down', async () => {
        mocks.findMany.mockRejectedValue(new Error('database down'));
        expect(await getUserPlaylists()).toHaveLength(120);
    });
});

describe('createPlaylist', () => {
    beforeEach(() => mocks.fetch.mockResolvedValue(reply({ id: 'new' }, { status: 201 })));

    test('creates the playlist and logs who made it', async () => {
        signIn();
        expect(await createPlaylist('Mine (Hueify)', 'source')).toBe('new');
        expect(request(0).body.name).toBe('Mine (Hueify)');
        expect(mocks.create).toHaveBeenCalledWith({
            data: { playlistId: 'new', sourcePlaylistId: 'source', userId: 'user-1' },
        });
    });

    test('still returns the playlist when logging fails', async () => {
        mocks.create.mockRejectedValue(new Error('database down'));
        expect(await createPlaylist('Mine (Hueify)', 'source')).toBe('new');
    });

    test('fails, and logs nothing, when Spotify refuses', async () => {
        mocks.fetch.mockResolvedValue(reply({}, { status: 403 }));
        await expect(createPlaylist('Mine (Hueify)', 'source')).rejects.toThrow();
        expect(mocks.create).not.toHaveBeenCalled();
    });
});

describe('populatePlaylist', () => {
    const uris = Array.from({ length: 250 }, (_, i) => `spotify:track:${i}`);

    test('adds every track in order, at most 100 at a time', async () => {
        mocks.fetch.mockImplementation(async () => reply({}, { status: 201 }));
        await populatePlaylist('new', uris);
        const chunks = [0, 1, 2].map((i) => request(i).body.uris);
        expect(chunks.map((chunk) => chunk.length)).toEqual([100, 100, 50]);
        expect(chunks.flat()).toEqual(uris);
    });

    test('stops at the first chunk Spotify refuses', async () => {
        mocks.fetch.mockResolvedValue(reply({}, { status: 403 }));
        await expect(populatePlaylist('new', uris)).rejects.toThrow();
        expect(mocks.fetch).toHaveBeenCalledTimes(1);
    });
});
