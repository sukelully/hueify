// Settings shared by the test build, the test servers and the tests. Everything here is fake: the
// values replace the ones in .env, so a test run can't reach the real database or Spotify accounts.
export const APP_PORT = 3100;
export const SPOTIFY_PORT = 3101;
export const DATABASE_PORT = 3102;

export const APP_URL = `http://127.0.0.1:${APP_PORT}`;
export const SPOTIFY_URL = `http://127.0.0.1:${SPOTIFY_PORT}`;

export const DIST_DIR = process.env.NEXT_DIST_DIR || '.next-e2e';

export const TEST_ENV = {
    NEXT_DIST_DIR: DIST_DIR,
    NEXT_TELEMETRY_DISABLED: '1',
    NEXT_PUBLIC_API_URL: APP_URL,
    NEXT_PUBLIC_SPOTIFY_REDIRECT_URI: `${APP_URL}/api/auth/callback/spotify`,
    BETTER_AUTH_URL: APP_URL,
    BETTER_AUTH_SECRET: 'e2e-only-secret-that-protects-nothing',
    DATABASE_URL: `postgresql://postgres:postgres@127.0.0.1:${DATABASE_PORT}/postgres`,
    DIRECT_URL: '',
    SPOTIFY_CLIENT_ID: 'e2e-client-id',
    SPOTIFY_CLIENT_SECRET: 'e2e-client-secret',
    SPOTIFY_REFRESH_TOKEN: 'e2e-guest-refresh-token',
    SPOTIFY_REFRESH_TOKEN_ISSUED_AT: new Date().toISOString().slice(0, 10),
    // Empty rather than missing, so that Next.js doesn't fill it in from .env
    RESEND_API_KEY: '',
    CRON_SECRET: 'e2e-cron-secret',
};
