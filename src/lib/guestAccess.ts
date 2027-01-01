// Thrown when the Hueify Spotify account, used for visitors who aren't signed in, can't be accessed
export class GuestAccessError extends Error {
    constructor(reason: string) {
        super(`Public playlist links are down: ${reason}`);
        this.name = 'GuestAccessError';
    }
}

// Explain a failed token refresh in terms of what needs fixing
export function describeRefreshFailure(status: number, body: string): string {
    let code: string | undefined;
    try {
        code = JSON.parse(body).error;
    } catch {
        // Not JSON, so fall through to the raw response
    }

    if (code === 'invalid_grant') {
        return 'SPOTIFY_REFRESH_TOKEN is invalid, revoked or expired (Spotify ends them 180 days after sign-in). Sign in to the Hueify Spotify account again and replace it.';
    }
    if (code === 'invalid_client') {
        return 'Spotify rejected SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET.';
    }
    return `Spotify returned ${status} when refreshing the token: ${body}`;
}

// Access token for the Hueify Spotify account
export async function getGuestAccessToken(): Promise<string> {
    const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN;
    if (!refreshToken) throw new GuestAccessError('SPOTIFY_REFRESH_TOKEN is not set.');

    const res = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization:
                'Basic ' +
                Buffer.from(
                    process.env.SPOTIFY_CLIENT_ID + ':' + process.env.SPOTIFY_CLIENT_SECRET
                ).toString('base64'),
        },
        body: new URLSearchParams({
            grant_type: 'refresh_token',
            refresh_token: refreshToken,
        }),
    });

    if (!res.ok) {
        const text = await res.text();
        throw new GuestAccessError(describeRefreshFailure(res.status, text));
    }

    const data = await res.json();
    return data.access_token;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const TOKEN_LIFETIME_DAYS = 180; // Set by Spotify, counted from sign-in

// When a refresh token issued on the given date (YYYY-MM-DD) ends, or null if the date is unusable
export function getTokenExpiry(issuedAt: string | undefined, now = new Date()) {
    if (!issuedAt || !/^\d{4}-\d{2}-\d{2}$/.test(issuedAt)) return null;

    const issued = Date.parse(`${issuedAt}T00:00:00Z`);
    if (Number.isNaN(issued)) return null;

    const expires = issued + TOKEN_LIFETIME_DAYS * DAY_MS;
    return {
        expiresOn: new Date(expires).toISOString().slice(0, 10),
        daysLeft: Math.ceil((expires - now.getTime()) / DAY_MS),
    };
}
