import { ExternalUrls, ImageObject, PlaylistOwner, Paging } from './common';

interface SimplifiedTracksObject {
    href: string;
    total: number;
}

export interface SimplifiedPlaylistObject {
    collaborative: boolean;
    description: string | null;
    external_urls: ExternalUrls;
    href: string;
    id: string;
    images: ImageObject[];
    name: string;
    owner: PlaylistOwner;
    public: boolean;
    snapshot_id: string;
    items?: SimplifiedTracksObject;
    type: string;
    uri: string;
}

// Playlist as shown on the dashboard
export interface DashboardPlaylist extends SimplifiedPlaylistObject {
    isHueified: boolean;
}

export type SpotifyPlaylistsResponse = Paging<SimplifiedPlaylistObject>;
