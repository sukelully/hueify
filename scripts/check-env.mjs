// Stops a production deploy that is missing settings the site can't work without.
// Only names are printed, never values.
const REQUIRED = [
    'DATABASE_URL',
    'BETTER_AUTH_SECRET',
    'SPOTIFY_CLIENT_ID',
    'SPOTIFY_CLIENT_SECRET',
    'SPOTIFY_REFRESH_TOKEN',
    'NEXT_PUBLIC_SPOTIFY_REDIRECT_URI',
];

if (process.env.VERCEL_ENV === 'production') {
    const missing = REQUIRED.filter((name) => !process.env[name]?.trim());
    if (missing.length > 0) {
        console.error(`Missing production environment variables: ${missing.join(', ')}`);
        process.exit(1);
    }
}
