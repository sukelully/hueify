import type { DashboardPlaylist } from '@/types/spotify/userPlaylists';

// Spotify exposes no dates on playlists, so "recent" is the order its API returns them in
export const PLAYLIST_ORDERS = {
    recent: 'Recent',
    name: 'Name',
    tracks: 'Most tracks',
} as const;

export type PlaylistOrder = keyof typeof PLAYLIST_ORDERS;

// Expects playlists in the order Spotify returned them
export function searchAndOrderPlaylists(
    playlists: DashboardPlaylist[],
    query: string,
    order: PlaylistOrder
): DashboardPlaylist[] {
    const normalizedQuery = query.trim().toLowerCase();
    const matches = playlists.filter((playlist) =>
        playlist.name.toLowerCase().includes(normalizedQuery)
    );

    switch (order) {
        case 'name':
            return matches.sort((a, b) =>
                a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
            );
        case 'tracks':
            return matches.sort((a, b) => (b.items?.total ?? 0) - (a.items?.total ?? 0));
        case 'recent':
            return matches;
    }
}
