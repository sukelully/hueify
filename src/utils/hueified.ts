import type { SimplifiedPlaylistObject } from '@/types/spotify/userPlaylists';

export const HUEIFY_NAME_SUFFIX = ' (Hueify)';

// The run log is the source of truth. Playlists created before it existed have no entry, so they
// fall back to the name and description that Hueify gave them.
export function isHueifiedPlaylist(
    playlist: Pick<SimplifiedPlaylistObject, 'id' | 'name' | 'description'>,
    loggedIds: Set<string>
): boolean {
    return (
        loggedIds.has(playlist.id) ||
        playlist.name.endsWith(HUEIFY_NAME_SUFFIX) ||
        (playlist.description?.toLowerCase().includes('hueify') ?? false)
    );
}
