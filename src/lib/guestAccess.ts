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
