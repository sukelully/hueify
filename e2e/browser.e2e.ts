import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { Client } from 'pg';
import { APP_URL, SPOTIFY_URL, TEST_ENV } from './env.mjs';
import { COLORS, PLAYLISTS, trackUri } from './fixtures.mjs';
import { artworkPng } from './png';

type CreatedPlaylist = { id: string; name: string; owner: string; uris: string[] };

let visitors = 0;

test.beforeEach(async ({ context, request }) => {
    await request.post(`${SPOTIFY_URL}/state`, { data: {} });

    // Sign-in attempts are limited per visitor, so each test is a different one
    await context.setExtraHTTPHeaders({ 'X-Forwarded-For': `10.0.1.${++visitors}` });

    // The browser only ever reaches the app. Spotify's side is played by these handlers.
    await context.route(
        (url) => url.origin !== APP_URL,
        (route) => {
            const url = new URL(route.request().url());

            if (url.hostname === 'i.scdn.co') {
                const color = url.pathname.split('/').pop()!.split('-')[0] as keyof typeof COLORS;
                return route.fulfill({
                    contentType: 'image/png',
                    headers: { 'Access-Control-Allow-Origin': '*' },
                    body: artworkPng(COLORS[color]),
                });
            }
            // The visitor approves straight away
            if (url.href.startsWith('https://accounts.spotify.com/authorize')) {
                const callback = new URL(url.searchParams.get('redirect_uri')!);
                callback.searchParams.set('code', 'valid-code');
                callback.searchParams.set('state', url.searchParams.get('state')!);
                return route.fulfill({ status: 302, headers: { Location: callback.href } });
            }
            if (url.hostname === 'open.spotify.com') return route.fulfill({ body: 'Spotify' });
            return route.abort();
        }
    );
});

const createdPlaylists = async (page: Page): Promise<CreatedPlaylist[]> =>
    (await (await page.request.get(`${SPOTIFY_URL}/state`)).json()).created;

const signIn = async (page: Page) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.getByRole('button', { name: 'Continue with Spotify' }).click();
    await page.waitForURL('**/dashboard');
};

const save = async (page: Page) => {
    await page.getByRole('button', { name: 'Save playlist to Spotify' }).click();
    const popup = page.waitForEvent('popup');
    await page.getByRole('button', { name: 'Create playlist' }).click();
    return popup;
};

// Artwork is labelled with the track name, which starts with its color
const tracksOnScreen = (page: Page) =>
    page.locator('li img').evaluateAll((images) => images.map((img) => img.getAttribute('alt')!));

test('a signed-out visitor sorts a public playlist by color and saves it', async ({ page }) => {
    await page.goto('/');
    await page
        .getByPlaceholder('Enter Spotify public playlist link')
        .fill(`https://open.spotify.com/playlist/${PLAYLISTS.long.id}?si=abc123`);
    await page.getByRole('button', { name: 'Submit' }).click();

    await expect(page.getByRole('heading', { name: PLAYLISTS.long.name })).toBeVisible();
    const tracks = await tracksOnScreen(page);
    expect(new Set(tracks).size).toBe(PLAYLISTS.long.trackCount);

    // Each color forms one unbroken run. Which color comes first is up to the sorting.
    const colors = tracks.map((name) => name.split(' ')[0]);
    const runs = colors.filter((color, i) => color !== colors[i - 1]);
    expect(runs.sort()).toEqual(Object.keys(COLORS).sort());

    const popup = await save(page);
    await expect(page).toHaveURL('/');

    const [created, ...others] = await createdPlaylists(page);
    expect(others).toEqual([]);
    expect(popup.url()).toBe(`https://open.spotify.com/playlist/${created.id}`);
    expect(created.owner).toBe('guest');
    expect(created.name).toBe(`${PLAYLISTS.long.name} (Hueify)`);
    expect(created.uris).toEqual(tracks.map((name) => trackUri(name.split(' ')[1])));
});

test('cancelling the confirmation saves nothing', async ({ page }) => {
    await page.goto(`/playlist/${PLAYLISTS.long.id}`);
    await page.getByRole('button', { name: 'Save playlist to Spotify' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    expect(await createdPlaylists(page)).toEqual([]);
});

test('a playlist with too few tracks is turned down', async ({ page }) => {
    await page.goto(`/playlist/${PLAYLISTS.short.id}`);
    await expect(page.getByText('Give me something to work with')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save playlist to Spotify' })).toHaveCount(0);
});

test('a playlist that does not exist shows an error page', async ({ page }) => {
    await page.goto('/playlist/doesNotExist');
    await expect(page.getByText("That playlist wasn't found.")).toBeVisible();
});

test('a playlist still loads after Spotify rate limits a request', async ({ page, request }) => {
    await request.post(`${SPOTIFY_URL}/state`, { data: { rateLimitNext: true } });
    await page.goto(`/playlist/${PLAYLISTS.long.id}`);
    await expect(page.getByRole('heading', { name: PLAYLISTS.long.name })).toBeVisible();
    expect(await tracksOnScreen(page)).toHaveLength(PLAYLISTS.long.trackCount);
});

test('a visitor signs in with Spotify, sees their playlists and signs out', async ({ page }) => {
    await signIn(page);
    await expect(page.getByRole('heading', { name: 'Playlist 0', exact: true })).toBeVisible();

    await page.getByRole('searchbox').fill('Playlist 59');
    await expect(page.getByRole('heading', { name: /^Playlist/ })).toHaveText(['Playlist 59']);

    await page.getByRole('button', { name: 'T', exact: true }).click();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();

    await page.goto('/dashboard');
    // Next.js turns 127.0.0.1 into localhost when it redirects, so only the path is compared
    await expect(page).toHaveURL(/\/signin$/);
});

test('a signed-in user saves to their own account', async ({ page }) => {
    await signIn(page);
    await page.goto(`/playlist/${PLAYLISTS.long.id}`);
    await save(page);
    await expect(page).toHaveURL('/dashboard');

    const [created] = await createdPlaylists(page);
    expect(created.owner).toBe('user');
    expect(created.uris).toHaveLength(PLAYLISTS.long.trackCount);
});

test('a user disconnects Spotify and deletes their data', async ({ page, browser }) => {
    const db = new Client({ connectionString: TEST_ENV.DATABASE_URL });
    await db.connect();
    const count = async (table: string, where = 'true') =>
        Number((await db.query(`SELECT count(*) FROM "${table}" WHERE ${where}`)).rows[0].count);

    try {
        // A visitor's run, which has to survive
        await page.goto(`/playlist/${PLAYLISTS.long.id}`);
        await save(page);
        await expect(page).toHaveURL('/');
        const visitorRuns = await count('hueify_run', '"userId" IS NULL');
        expect(visitorRuns).toBeGreaterThan(0);

        await signIn(page);
        await page.goto(`/playlist/${PLAYLISTS.long.id}`);
        await save(page);
        await expect(page).toHaveURL('/dashboard');
        expect(await count('hueify_run', '"userId" IS NOT NULL')).toBeGreaterThan(0);
        // Deleting has to work long after signing in
        await db.query(`UPDATE "session" SET "createdAt" = now() - interval '5 days'`);

        // The same user, still signed in somewhere else
        const otherDevice = await browser.newContext({
            storageState: await page.context().storageState(),
        });

        await page.getByRole('button', { name: 'T', exact: true }).click();
        await page.getByRole('link', { name: 'Account' }).click();
        await expect(page.getByText('testy@example.com')).toBeVisible();

        await page.getByRole('button', { name: 'Disconnect and delete my data' }).click();
        await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
        expect(await count('user')).toBe(1);

        await page.getByRole('button', { name: 'Disconnect and delete my data' }).click();
        await page.getByRole('button', { name: 'Delete my data', exact: true }).click();
        await expect(page.getByText('Your data has been deleted')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();

        for (const table of ['user', 'account', 'session']) expect(await count(table)).toBe(0);
        expect(await count('hueify_run')).toBe(visitorRuns);

        const otherPage = await otherDevice.newPage();
        await otherPage.goto(`${APP_URL}/account`);
        await expect(otherPage).toHaveURL(/\/signin$/);
        await otherDevice.close();
    } finally {
        await db.end();
    }
});

test.describe('the theme button', () => {
    test.use({ colorScheme: 'light' });

    const background = (page: Page) =>
        page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const LIGHT = 'rgb(248, 248, 248)';
    const DARK = 'rgb(10, 10, 10)';

    test('keeps the chosen theme after a reload', async ({ page }) => {
        await page.goto('/');
        expect(await background(page)).toBe(LIGHT);

        await page.getByRole('button', { name: 'Switch to dark mode' }).click();
        expect(await background(page)).toBe(DARK);

        await page.reload();
        expect(await background(page)).toBe(DARK);
        await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible();
    });

    test('follows the device again once the choice matches it', async ({ page }) => {
        await page.goto('/');
        await page.getByRole('button', { name: 'Switch to dark mode' }).click();
        await page.getByRole('button', { name: 'Switch to light mode' }).click();
        expect(await background(page)).toBe(LIGHT);

        await page.emulateMedia({ colorScheme: 'dark' });
        expect(await background(page)).toBe(DARK);

        await page.getByRole('button', { name: 'Switch to light mode' }).click();
        expect(await background(page)).toBe(LIGHT);
    });
});
