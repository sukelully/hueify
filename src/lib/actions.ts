'use server';

import { auth } from '@/lib/auth';
import { alertGuestAccessFailure } from '@/lib/alerts';
import { GuestAccessError, getGuestAccessToken } from '@/lib/guestAccess';
import prisma from '@/lib/prisma';
import { HUEIFY_NAME_SUFFIX, isHueifiedPlaylist } from '@/utils/hueified';
import { MAX_PLAYLIST_TRACKS, assertSpotifyId, assertTrackUris } from '@/utils/spotifyInput';
import type { PlaylistResponse, PlaylistTrackObject } from '@/types/spotify/playlist';
import { headers } from 'next/headers';
import { after } from 'next/server';
import { TrackObject, EpisodeObject } from '@/types/spotify/playlist';
import type { DashboardPlaylist, SpotifyPlaylistsResponse } from '@/types/spotify/userPlaylists';

// Every function exported from this file is a public endpoint that anyone can call with any arguments,
// so each one has to validate its input and check access itself.

// Longest wait for a rate limit to clear. Spotify can ask for hours, which would tie up the server.
const MAX_RETRY_AFTER_SECONDS = 10;

// Most playlists that visitors who aren't signed in can save in an hour, all together
const MAX_GUEST_SAVES_PER_HOUR = 50;

// Wrapper for fetch that handles Spotify rate limits (429)
async function spotifyFetch(url: string, options: RequestInit, maxRetries = 3): Promise<Response> {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        const res = await fetch(url, options);

        if (res.status === 429) {
            const retryAfter = parseInt(res.headers.get('Retry-After') || '1', 10) || 1;
            if (retryAfter > MAX_RETRY_AFTER_SECONDS) {
                throw new Error(`Spotify API rate limit exceeded, retry after ${retryAfter}s`);
            }
            console.warn(`Rate limited (attempt ${attempt + 1}). Retrying after ${retryAfter}s...`);
            await new Promise((r) => setTimeout(r, retryAfter * 1000));
            continue;
        }

        return res;
    }

    throw new Error(`Spotify API rate limit exceeded after ${maxRetries} retries`);
}

// The signed-in user's access token, or null if they aren't signed in
async function getUserAccessToken(): Promise<string | null> {
    const hdrs = await headers();
    const session = await auth.api.getSession({ headers: hdrs });
    if (!session) return null;

    // better-auth >=1.7 selects the account by its id, not by provider
    const accounts = await auth.api.listUserAccounts({ headers: hdrs });
    const spotifyAccount = accounts.find((account) => account.providerId === 'spotify');
    if (!spotifyAccount) throw new Error('No linked Spotify account');

    const tokenResponse = await auth.api.getAccessToken({
        body: { accountId: spotifyAccount.id },
        headers: hdrs,
    });

    const accessToken = tokenResponse?.accessToken;
    if (!accessToken) throw new Error('No Spotify user access token available');
    return accessToken;
}

// Get user access token if signed in, otherwise use Hueify account token if not
async function getAccessToken(): Promise<string> {
    return (await getUserAccessToken()) ?? (await getGuestToken());
}

async function getGuestToken(): Promise<string> {
    try {
        return await getGuestAccessToken();
    } catch (error) {
        // Email after the response so visitors don't wait for it
        if (error instanceof GuestAccessError) after(() => alertGuestAccessFailure(error));
        throw error;
    }
}

// IDs of the given playlists that were created by Hueify, according to the run log
async function getLoggedPlaylistIds(playlistIds: string[]): Promise<Set<string>> {
    try {
        const runs = await prisma.hueifyRun.findMany({
            where: { playlistId: { in: playlistIds } },
            select: { playlistId: true },
        });
        return new Set(runs.map((run) => run.playlistId));
    } catch (error) {
        // The badge is cosmetic, so never let it take down the dashboard
        console.error('Failed to look up Hueify runs:', error);
        return new Set();
    }
}

// Fetch one page of the user's playlists
async function getPlaylistsPage(
    accessToken: string,
    offset: number,
    limit: number
): Promise<SpotifyPlaylistsResponse> {
    const res = await spotifyFetch(
        `https://api.spotify.com/v1/me/playlists?offset=${offset}&limit=${limit}`,
        {
            headers: { Authorization: `Bearer ${accessToken}` },
            // Cached responses would outlive the user's data if they delete their account
            cache: 'no-store',
        }
    );

    if (!res.ok) {
        const text = await res.text();
        throw new Error(`Failed to fetch Spotify playlists: ${text}`);
    }

    return await res.json();
}

// Fetch all of the user's playlists in Spotify's order, flagging the ones created by Hueify
export async function getUserPlaylists(): Promise<DashboardPlaylist[]> {
    // Never fall back to the Hueify account, or visitors could list everything saved to it
    const accessToken = await getUserAccessToken();
    if (!accessToken) throw new Error('Sign in to see your playlists');
    const limit = 50; // Spotify's maximum

    const firstPage = await getPlaylistsPage(accessToken, 0, limit);
    const remainingPages = await Promise.all(
        Array.from({ length: Math.ceil(firstPage.total / limit) - 1 }, (_, i) =>
            getPlaylistsPage(accessToken, (i + 1) * limit, limit)
        )
    );

    const playlists = [firstPage, ...remainingPages].flatMap((page) => page.items);
    const loggedIds = await getLoggedPlaylistIds(playlists.map((playlist) => playlist.id));

    return playlists.map((playlist) => ({
        ...playlist,
        isHueified: isHueifiedPlaylist(playlist, loggedIds),
    }));
}

// Fetch playlist info
export async function getPlaylist(playlistId: string): Promise<PlaylistResponse> {
    assertSpotifyId(playlistId);
    const userAccessToken = await getUserAccessToken();
    const accessToken = userAccessToken ?? (await getGuestToken());

    const res = await spotifyFetch(`https://api.spotify.com/v1/playlists/${playlistId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        // Only cache public playlists, never what a user can see with their own account
        ...(userAccessToken ? { cache: 'no-store' } : { next: { revalidate: 3600 } }),
    });

    if (!res.ok) {
        const text = await res.text();
        console.error('Spotify fetch error:', text);
        throw new Error(`Failed to fetch playlist ${playlistId}`);
    }

    return await res.json();
}

// Fetch all tracks from a playlist
export async function getPlaylistTracks(playlistId: string) {
    assertSpotifyId(playlistId);
    const accessToken = await getAccessToken();

    const allTracks: (TrackObject | EpisodeObject)[] = [];
    let offset = 0;
    const limit = 100;

    while (true) {
        const res = await spotifyFetch(
            `https://api.spotify.com/v1/playlists/${playlistId}/items?offset=${offset}&limit=${limit}&additional_types=track`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );

        if (!res.ok) {
            const text = await res.text();
            console.error('Spotify fetch error:', text);
            throw new Error(`Failed to fetch tracks for playlist ${playlistId}`);
        }

        const data = await res.json();
        if (data.total > MAX_PLAYLIST_TRACKS || offset >= MAX_PLAYLIST_TRACKS) {
            throw new Error(`Playlist ${playlistId} has more than ${MAX_PLAYLIST_TRACKS} tracks`);
        }

        const items =
            data.items?.map(({ item }: PlaylistTrackObject) => item).filter(Boolean) || [];
        allTracks.push(...items);

        if (!data.next) break;
        offset += limit;
    }

    return allTracks;
}

// Stop visitors from flooding the Hueify account with playlists
async function assertGuestCanSave() {
    const recentSaves = await prisma.hueifyRun.count({
        where: { userId: null, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
    });
    if (recentSaves >= MAX_GUEST_SAVES_PER_HOUR) {
        throw new Error('Too many playlists saved by visitors in the last hour');
    }
}

// Save sorted tracks to a new public playlist, log the run and return the new playlist's ID.
// This only ever writes to the playlist it creates, so callers can't change existing ones.
export async function savePlaylist(sourcePlaylistId: string, uris: string[]): Promise<string> {
    assertSpotifyId(sourcePlaylistId);
    assertTrackUris(uris);

    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) await assertGuestCanSave();

    const accessToken = await getAccessToken();
    const source = await getPlaylist(sourcePlaylistId);
    const playlistId = await createPlaylist(
        accessToken,
        `${source.name}${HUEIFY_NAME_SUFFIX}`,
        session
            ? 'Sorted by color with Hueify :)'
            : 'Save this to your library or add the songs to a new playlist :)'
    );

    try {
        await prisma.hueifyRun.create({
            data: { playlistId, sourcePlaylistId, userId: session?.user.id },
        });
    } catch (error) {
        // The playlist already exists on Spotify, so carry on and fill it with tracks
        console.error('Failed to log Hueify run:', error);
    }

    await populatePlaylist(accessToken, playlistId, uris);
    return playlistId;
}

async function createPlaylist(
    accessToken: string,
    name: string,
    description: string
): Promise<string> {
    const res = await spotifyFetch(`https://api.spotify.com/v1/me/playlists`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, description }),
    });

    if (!res.ok) {
        const text = await res.text();
        console.error('Spotify create playlist error:', text);
        throw new Error('Failed to create new playlist');
    }

    return (await res.json()).id;
}

// Add tracks to a playlist, handling code 429 per chunk
async function populatePlaylist(accessToken: string, playlistId: string, uris: string[]) {
    const CHUNK_SIZE = 100;

    for (let i = 0; i < uris.length; i += CHUNK_SIZE) {
        const chunk = uris.slice(i, i + CHUNK_SIZE);

        const res = await spotifyFetch(`https://api.spotify.com/v1/playlists/${playlistId}/items`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ uris: chunk }),
        });

        if (!res.ok) {
            const text = await res.text();
            console.error('Spotify populate playlist error', text);
            throw new Error('Failed to add tracks to playlist');
        }
    }
}
