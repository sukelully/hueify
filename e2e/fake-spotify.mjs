// Stand-in for the parts of Spotify's API that Hueify uses. Like the real one, it rejects missing or
// unknown tokens, pages its results and limits how many tracks can be added at once.
import { createServer } from 'node:http';
import { SPOTIFY_PORT, TEST_ENV } from './env.mjs';
import { COLORS, PLAYLISTS, USER, USER_PLAYLIST_COUNT } from './fixtures.mjs';

const TOKENS = { 'guest-access-token': 'guest', 'user-access-token': 'user' };

const freshState = () => ({
    guestTokenRevoked: false,
    rateLimitNext: false,
    created: [], // { id, name, owner, uris }
});
let state = freshState();
let createdCount = 0; // Never reset, because Spotify doesn't reuse IDs

const colorNames = Object.keys(COLORS);

// Colors are interleaved, so a playlist only ends up grouped by color if Hueify sorts it
const trackAt = (playlistId, index) => {
    const color = colorNames[index % colorNames.length];
    return {
        id: `${playlistId}-${index}`,
        name: `${color} ${index}`,
        uri: `spotify:track:${playlistId}-${index}`,
        type: 'track',
        artists: [{ id: 'artist', name: 'Test Artist' }],
        album: {
            id: `album-${index}`,
            images: [640, 300, 64].map((size) => ({
                url: `https://i.scdn.co/image/${color}-${index}-${size}`,
                width: size,
                height: size,
            })),
        },
    };
};

const page = (total, query, maxLimit, makeItem) => {
    const limit = Number(query.get('limit') ?? 20);
    const offset = Number(query.get('offset') ?? 0);
    if (limit > maxLimit) return null;
    const count = Math.max(0, Math.min(limit, total - offset));
    return {
        items: Array.from({ length: count }, (_, i) => makeItem(offset + i)),
        total,
        limit,
        offset,
        next: offset + limit < total ? 'https://api.spotify.com/next-page' : null,
    };
};

const readBody = async (req) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    return body;
};

const handle = async (req) => {
    const url = new URL(req.url, 'http://fake');
    const route = `${req.method} ${url.pathname}`;
    const body = await readBody(req);

    // Controls used by the tests
    if (route === 'GET /state') return [200, state];
    if (route === 'POST /state') {
        state = { ...freshState(), ...JSON.parse(body) };
        return [200, state];
    }

    if (route === 'POST /accounts.spotify.com/api/token') {
        const params = new URLSearchParams(body);
        if (params.get('grant_type') === 'authorization_code') {
            if (params.get('code') !== 'valid-code') return [400, { error: 'invalid_grant' }];
            return [
                200,
                {
                    access_token: 'user-access-token',
                    refresh_token: 'user-refresh-token',
                    token_type: 'Bearer',
                    expires_in: 3600,
                    scope: 'playlist-read-private',
                },
            ];
        }
        const isGuest = params.get('refresh_token') === TEST_ENV.SPOTIFY_REFRESH_TOKEN;
        if (!isGuest || state.guestTokenRevoked) return [400, { error: 'invalid_grant' }];
        return [
            200,
            { access_token: 'guest-access-token', token_type: 'Bearer', expires_in: 3600 },
        ];
    }

    const account = TOKENS[req.headers.authorization?.replace('Bearer ', '')];
    if (!account) return [401, { error: { status: 401, message: 'Invalid access token' } }];

    if (state.rateLimitNext) {
        state.rateLimitNext = false;
        return [429, { error: { status: 429 } }, { 'Retry-After': '1' }];
    }

    if (route === 'GET /api.spotify.com/v1/me') return [200, USER];

    if (route === 'GET /api.spotify.com/v1/me/playlists') {
        const result = page(USER_PLAYLIST_COUNT, url.searchParams, 50, (i) => ({
            id: `user-playlist-${i}`,
            name: `Playlist ${i}`,
            description: '',
            images: null,
            items: { total: i },
        }));
        return result ? [200, result] : [400, { error: { status: 400, message: 'Invalid limit' } }];
    }

    if (route === 'POST /api.spotify.com/v1/me/playlists') {
        const id = `created${++createdCount}`;
        state.created.push({ id, name: JSON.parse(body).name, owner: account, uris: [] });
        return [201, { id }];
    }

    const match = url.pathname.match(/^\/api\.spotify\.com\/v1\/playlists\/([^/]+)(\/items)?$/);
    if (match) {
        const [, id, items] = match;

        if (req.method === 'POST' && items) {
            const playlist = state.created.find((p) => p.id === id && p.owner === account);
            const { uris } = JSON.parse(body);
            if (!playlist) return [403, { error: { status: 403 } }];
            if (uris.length > 100) return [400, { error: { status: 400, message: 'Too many' } }];
            playlist.uris.push(...uris);
            return [201, { snapshot_id: 'snapshot' }];
        }

        const playlist = Object.values(PLAYLISTS).find((p) => p.id === id);
        if (req.method === 'GET' && playlist) {
            const query = items ? url.searchParams : new URLSearchParams({ limit: '100' });
            const tracks = page(playlist.trackCount, query, 100, (i) => ({
                item: trackAt(id, i),
            }));
            if (!tracks) return [400, { error: { status: 400, message: 'Invalid limit' } }];
            return [200, items ? tracks : { id, name: playlist.name, items: tracks }];
        }
    }

    return [404, { error: { status: 404, message: 'Not found' } }];
};

export const startFakeSpotify = () =>
    new Promise((resolve, reject) => {
        const server = createServer(async (req, res) => {
            try {
                const [status, json, headers] = await handle(req);
                res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
                res.end(JSON.stringify(json));
            } catch (error) {
                console.error('Fake Spotify failed:', error);
                res.writeHead(500).end();
            }
        });
        server.on('error', reject);
        server.listen(SPOTIFY_PORT, '127.0.0.1', () => resolve(server));
    });
