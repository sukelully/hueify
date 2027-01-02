import { defineConfig } from '@playwright/test';
import { APP_URL } from './e2e/env.mjs';

export default defineConfig({
    testDir: 'e2e',
    // The tests share one fake Spotify, so they can't overlap
    workers: 1,
    forbidOnly: !!process.env.CI,
    reporter: 'list',
    use: { baseURL: APP_URL },
    projects: [
        // Plain requests, so these also run where there is no browser, such as Vercel's build
        { name: 'http', testMatch: 'http.e2e.ts' },
        // Uses the installed Google Chrome, which GitHub's runners also have
        {
            name: 'browser',
            testMatch: 'browser.e2e.ts',
            use: { channel: 'chrome', trace: 'retain-on-failure' },
        },
    ],
    webServer: {
        command: 'node e2e/server.mjs',
        url: APP_URL,
        timeout: 60_000,
        gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
    },
});
