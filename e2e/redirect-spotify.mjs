// Loaded into the Next.js server before it starts. Sends Spotify requests to the fake Spotify and
// refuses every other host, so nothing in a test run can touch a real service.
import { SPOTIFY_URL } from './env.mjs';

const SPOTIFY_HOSTS = ['api.spotify.com', 'accounts.spotify.com'];
const realFetch = globalThis.fetch;

globalThis.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input);

    if (SPOTIFY_HOSTS.includes(url.hostname)) {
        const target = `${SPOTIFY_URL}/${url.hostname}${url.pathname}${url.search}`;
        return realFetch(input instanceof Request ? new Request(target, input) : target, init);
    }
    if (url.hostname === '127.0.0.1') return realFetch(input, init);

    console.error(`Blocked a request to ${url.hostname} during tests`);
    return Promise.reject(new Error(`Blocked a request to ${url.hostname} during tests`));
};
