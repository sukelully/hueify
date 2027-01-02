// Server actions can be called by anyone with any arguments, so check whatever goes to Spotify
const SPOTIFY_ID = /^[A-Za-z0-9]{22}$/;
const TRACK_URI = /^spotify:(track|episode):[A-Za-z0-9]{22}$/;

// Most tracks the server will load or save for one playlist
export const MAX_PLAYLIST_TRACKS = 5000;

// IDs end up in Spotify URLs, where something like "../me" would reach a different endpoint
export function assertSpotifyId(id: unknown): asserts id is string {
    if (typeof id !== 'string' || !SPOTIFY_ID.test(id)) throw new Error('Invalid Spotify ID');
}

export function assertTrackUris(uris: unknown): asserts uris is string[] {
    if (!Array.isArray(uris) || uris.length === 0 || uris.length > MAX_PLAYLIST_TRACKS) {
        throw new Error(`Playlists must have between 1 and ${MAX_PLAYLIST_TRACKS} tracks`);
    }
    if (!uris.every((uri) => typeof uri === 'string' && TRACK_URI.test(uri))) {
        throw new Error('Invalid track URI');
    }
}
