// What the fake Spotify contains
export const COLORS = {
    red: [210, 30, 30],
    green: [30, 170, 60],
    blue: [30, 60, 210],
    yellow: [235, 205, 30],
};

export const PLAYLISTS = {
    // More than one page of tracks, so loading and saving both need several requests
    long: { id: 'longPlaylist', name: 'Long Test Playlist', trackCount: 120 },
    short: { id: 'shortPlaylist', name: 'Short Test Playlist', trackCount: 5 },
};

export const USER = {
    id: 'test-user',
    display_name: 'Testy McTestface',
    email: 'testy@example.com',
    images: [],
};

// More than Spotify returns in one page
export const USER_PLAYLIST_COUNT = 60;
