import { expect, test } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';
import { APP_URL, SPOTIFY_URL, TEST_ENV } from './env.mjs';
import { PLAYLISTS, USER_PLAYLIST_COUNT } from './fixtures.mjs';

test.beforeEach(async ({ request }) => {
    await request.post(`${SPOTIFY_URL}/state`, { data: {} });
});

const startSignIn = async (request: APIRequestContext) => {
    const res = await request.post('/api/auth/sign-in/social', {
        headers: { Origin: APP_URL },
        data: { provider: 'spotify', callbackURL: '/dashboard', errorCallbackURL: '/error' },
    });
    expect(res.status()).toBe(200);
    return { authorizeUrl: new URL((await res.json()).url), cookie: cookiesFrom(res) };
};

// Auth cookies are Secure, which request contexts don't send over http, so they're passed by hand
const cookiesFrom = (res: { headersArray(): { name: string; value: string }[] }) =>
    res
        .headersArray()
        .filter(({ name }) => name.toLowerCase() === 'set-cookie')
        .map(({ value }) => value.split(';')[0])
        .join('; ');

for (const path of ['/', '/help', '/signin', '/privacy', '/terms']) {
    test(`${path} loads`, async ({ request }) => {
        const res = await request.get(path);
        expect(res.status()).toBe(200);
        expect(await res.text()).toContain('hueify');
    });
}

test('an unknown page is a 404', async ({ request }) => {
    expect((await request.get('/no-such-page')).status()).toBe(404);
});

test.describe('public playlist link', () => {
    test('loads for a signed-out visitor', async ({ request }) => {
        const res = await request.get(`/playlist/${PLAYLISTS.long.id}`);
        expect(res.status()).toBe(200);
        expect(await res.text()).toContain(PLAYLISTS.long.name);
    });

    test('explains the problem when the Hueify Spotify account is unavailable', async ({
        request,
    }) => {
        await request.post(`${SPOTIFY_URL}/state`, { data: { guestTokenRevoked: true } });
        const html = await (await request.get(`/playlist/${PLAYLISTS.long.id}`)).text();
        expect(html).toContain('Public playlist links aren');
        expect(html).not.toContain(PLAYLISTS.long.name);
    });
});

test.describe('Spotify sign-in', () => {
    test('sends the visitor to Spotify with the permissions Hueify needs', async ({ request }) => {
        const { authorizeUrl } = await startSignIn(request);
        const params = authorizeUrl.searchParams;

        expect(authorizeUrl.origin + authorizeUrl.pathname).toBe(
            'https://accounts.spotify.com/authorize'
        );
        expect(params.get('client_id')).toBe(TEST_ENV.SPOTIFY_CLIENT_ID);
        expect(params.get('state')).toBeTruthy();
        // The host is baked in at build time, so it differs between deployments
        expect(new URL(params.get('redirect_uri')!).pathname).toBe('/api/auth/callback/spotify');
        expect(params.get('scope')!.split(' ')).toEqual(
            expect.arrayContaining([
                'playlist-read-private',
                'playlist-read-collaborative',
                'playlist-modify-public',
                'playlist-modify-private',
            ])
        );
    });

    test('creates a session that opens the dashboard', async ({ request }) => {
        const { authorizeUrl, cookie } = await startSignIn(request);
        const callback = await request.get('/api/auth/callback/spotify', {
            params: { code: 'valid-code', state: authorizeUrl.searchParams.get('state')! },
            headers: { Cookie: cookie },
            maxRedirects: 0,
        });
        expect(callback.status()).toBe(302);
        expect(callback.headers().location).toMatch(/\/dashboard$/);

        const dashboard = await request.get('/dashboard', {
            headers: { Cookie: cookiesFrom(callback) },
            maxRedirects: 0,
        });
        expect(dashboard.status()).toBe(200);
        // The last playlist is on Spotify's second page
        expect(await dashboard.text()).toContain(`Playlist ${USER_PLAYLIST_COUNT - 1}`);
    });

    test('rejects a callback that this browser did not start', async ({ request }) => {
        const res = await request.get('/api/auth/callback/spotify', {
            params: { code: 'valid-code', state: 'forged' },
            maxRedirects: 0,
        });
        expect(res.headers().location).toContain('error');
        expect(cookiesFrom(res)).not.toContain('session_token');
    });

    test('is required for the dashboard', async ({ request }) => {
        const res = await request.get('/dashboard', { maxRedirects: 0 });
        expect(res.status()).toBe(307);
        expect(res.headers().location).toMatch(/\/signin$/);
    });
});

test('the account page needs a session', async ({ request }) => {
    const res = await request.get('/account', { maxRedirects: 0 });
    expect(res.status()).toBe(307);
    expect(res.headers().location).toMatch(/\/signin$/);
});

test('the sign-in page links to the terms and privacy policy', async ({ request }) => {
    const html = await (await request.get('/signin')).text();
    expect(html).toContain('href="/terms"');
    expect(html).toContain('href="/privacy"');
});

test('the daily token check needs its secret and reports a working token', async ({ request }) => {
    const path = '/api/cron/spotify-token';
    expect((await request.get(path)).status()).toBe(401);

    const res = await request.get(path, {
        headers: { Authorization: `Bearer ${TEST_ENV.CRON_SECRET}` },
    });
    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject({ status: 'ok' });
});

test('pages cannot be framed by other sites', async ({ request }) => {
    const headers = (await request.get('/')).headers();
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['x-frame-options']).toBe('DENY');
});
