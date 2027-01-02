import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { getPlaylist, getPlaylistTracks, getUserPlaylists, savePlaylist } from './actions';

const mocks = vi.hoisted(() => ({
    getSession: vi.fn(),
    listUserAccounts: vi.fn(),
    getAccessToken: vi.fn(),
    getGuestAccessToken: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    count: vi.fn(),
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
    default: { hueifyRun: { findMany: mocks.findMany, create: mocks.create, count: mocks.count } },
}));

// Spotify IDs are always 22 letters and digits
const PLAYLIST_ID = 'p'.padEnd(22, '0');
const trackUri = (i: number) => `spotify:track:${String(i).padStart(22, '0')}`;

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
        await getPlaylist(PLAYLIST_ID);
        expect(request(0).token).toBe('Bearer guest-token');
    });

    test('signed-in users use their own Spotify account', async () => {
        signIn();
        mocks.fetch.mockResolvedValue(reply({ id: 'p1' }));
        await getPlaylist(PLAYLIST_ID);
        expect(mocks.getAccessToken.mock.calls[0][0].body).toEqual({
            accountId: 'spotify-account',
        });
        expect(request(0).token).toBe('Bearer user-token');
        expect(mocks.getGuestAccessToken).not.toHaveBeenCalled();
    });

    test("only caches what visitors see, so nothing outlives a user's account", async () => {
        mocks.fetch.mockImplementation(async () => reply({ total: 0, items: [] }));
        await getPlaylist(PLAYLIST_ID);
        expect(mocks.fetch.mock.calls[0][1]).toMatchObject({ next: { revalidate: 3600 } });

        signIn();
        await getPlaylist(PLAYLIST_ID);
        await getUserPlaylists();
        for (const [, options] of mocks.fetch.mock.calls.slice(1)) {
            expect(options).toMatchObject({ cache: 'no-store' });
            expect(options).not.toHaveProperty('next');
        }
    });
});

describe('playlist IDs', () => {
    test.each(['../me#', '../me/playlists?x=', '', 'short', `${PLAYLIST_ID}/../../me`, null])(
        'rejects %j before calling Spotify',
        async (id) => {
            await expect(getPlaylist(id as string)).rejects.toThrow('Invalid Spotify ID');
            await expect(getPlaylistTracks(id as string)).rejects.toThrow('Invalid Spotify ID');
            await expect(savePlaylist(id as string, [trackUri(1)])).rejects.toThrow(
                'Invalid Spotify ID'
            );
            expect(mocks.fetch).not.toHaveBeenCalled();
        }
    );
});

describe('getPlaylistTracks', () => {
    test('loads every page and skips tracks Spotify no longer has', async () => {
        mocks.fetch
            .mockResolvedValueOnce(reply({ items: [{ item: { id: 'a' } }], next: 'more' }))
            .mockResolvedValueOnce(
                reply({ items: [{ item: null }, { item: { id: 'b' } }], next: null })
            );

        expect(await getPlaylistTracks(PLAYLIST_ID)).toEqual([{ id: 'a' }, { id: 'b' }]);
        expect(request(0).url.searchParams.get('offset')).toBe('0');
        expect(request(1).url.searchParams.get('offset')).toBe('100');
    });

    test('waits as long as Spotify asks when rate limited, then retries', async () => {
        vi.useFakeTimers();
        mocks.fetch
            .mockResolvedValueOnce(reply({}, { status: 429, headers: { 'Retry-After': '7' } }))
            .mockResolvedValueOnce(reply({ items: [{ item: { id: 'a' } }], next: null }));

        const tracks = getPlaylistTracks(PLAYLIST_ID);
        await vi.advanceTimersByTimeAsync(6900);
        expect(mocks.fetch).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(200);
        expect(await tracks).toEqual([{ id: 'a' }]);
    });

    test('gives up when Spotify asks for a long wait', async () => {
        mocks.fetch.mockResolvedValue(
            reply({}, { status: 429, headers: { 'Retry-After': '3600' } })
        );
        await expect(getPlaylistTracks(PLAYLIST_ID)).rejects.toThrow('3600');
        expect(mocks.fetch).toHaveBeenCalledTimes(1);
    });

    test('turns down playlists over the limit after one request', async () => {
        mocks.fetch.mockResolvedValue(reply({ items: [], total: 5001, next: 'more' }));
        await expect(getPlaylistTracks(PLAYLIST_ID)).rejects.toThrow('5000');
        expect(mocks.fetch).toHaveBeenCalledTimes(1);
    });

    test('stops paging at the limit even if Spotify never ends the list', async () => {
        mocks.fetch.mockImplementation(async () => reply({ items: [], next: 'more' }));
        await expect(getPlaylistTracks(PLAYLIST_ID)).rejects.toThrow('5000');
        expect(mocks.fetch).toHaveBeenCalledTimes(51);
    });

    test('fails when Spotify does', async () => {
        mocks.fetch.mockResolvedValue(reply({}, { status: 500 }));
        await expect(getPlaylistTracks(PLAYLIST_ID)).rejects.toThrow(PLAYLIST_ID);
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

    test("never lists the Hueify account's playlists to visitors", async () => {
        mocks.getSession.mockResolvedValue(null);
        await expect(getUserPlaylists()).rejects.toThrow('Sign in');
        expect(mocks.getGuestAccessToken).not.toHaveBeenCalled();
        expect(mocks.fetch).not.toHaveBeenCalled();
    });

    test('still loads when the database is down', async () => {
        mocks.findMany.mockRejectedValue(new Error('database down'));
        expect(await getUserPlaylists()).toHaveLength(120);
    });
});

describe('savePlaylist', () => {
    const uris = Array.from({ length: 250 }, (_, i) => trackUri(i));
    let addTracksStatus: number;

    beforeEach(() => {
        addTracksStatus = 201;
        mocks.count.mockResolvedValue(0);
        mocks.fetch.mockImplementation(async (url: string, options: RequestInit) => {
            if (options.method !== 'POST') return reply({ id: PLAYLIST_ID, name: 'Mine' });
            return url.endsWith('/items')
                ? reply({}, { status: addTracksStatus })
                : reply({ id: 'new' }, { status: 201 });
        });
    });

    const posts = () =>
        mocks.fetch.mock.calls.map((_, i) => request(i)).filter(({ body }) => body !== undefined);

    test('names the playlist after its source and logs who made it', async () => {
        signIn();
        expect(await savePlaylist(PLAYLIST_ID, uris)).toBe('new');
        expect(posts()[0].body.name).toBe('Mine (Hueify)');
        expect(posts().every(({ token }) => token === 'Bearer user-token')).toBe(true);
        expect(mocks.create).toHaveBeenCalledWith({
            data: { playlistId: 'new', sourcePlaylistId: PLAYLIST_ID, userId: 'user-1' },
        });
    });

    test('adds every track in order to the new playlist, at most 100 at a time', async () => {
        await savePlaylist(PLAYLIST_ID, uris);
        const added = posts().slice(1);
        expect(added.every(({ url }) => url.pathname === '/v1/playlists/new/items')).toBe(true);
        expect(added.map(({ body }) => body.uris.length)).toEqual([100, 100, 50]);
        expect(added.flatMap(({ body }) => body.uris)).toEqual(uris);
    });

    test('still saves when logging fails', async () => {
        mocks.create.mockRejectedValue(new Error('database down'));
        expect(await savePlaylist(PLAYLIST_ID, uris)).toBe('new');
    });

    test('stops at the first chunk Spotify refuses', async () => {
        addTracksStatus = 403;
        await expect(savePlaylist(PLAYLIST_ID, uris)).rejects.toThrow();
        expect(posts()).toHaveLength(2);
    });

    test('limits how much visitors can save, but not signed-in users', async () => {
        mocks.count.mockResolvedValue(50);
        await expect(savePlaylist(PLAYLIST_ID, uris)).rejects.toThrow('Too many');
        expect(mocks.fetch).not.toHaveBeenCalled();

        signIn();
        expect(await savePlaylist(PLAYLIST_ID, uris)).toBe('new');
    });

    test.each([
        ['no tracks', []],
        ['too many tracks', Array(5001).fill(trackUri(1))],
        ['something that is not a track', ['spotify:playlist:0000000000000000000000']],
        ['something that is not a list', 'spotify:track:0000000000000000000000'],
    ])('rejects %s before calling Spotify', async (_, input) => {
        await expect(savePlaylist(PLAYLIST_ID, input as string[])).rejects.toThrow();
        expect(mocks.fetch).not.toHaveBeenCalled();
    });
});
