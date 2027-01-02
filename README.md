# Hueify

Hueify sorts Spotify playlists by the dominant color of each track's artwork, then saves the result to Spotify as a new playlist.

**Live demo: [hueify.vercel.app](https://hueify.vercel.app/)**

> [!IMPORTANT]
> **Sign-in is currently limited to 5 users due to Spotify's API policy.** Spotify caps apps on its [Personal access tier](https://developer.spotify.com/documentation/web-api/concepts/access-tiers) at five users besides the app owner, and each one has to be added by hand. To ask about access, email [luke@sukelully.dev](mailto:luke@sukelully.dev).

![A playlist's album covers arranged by color in Hueify, running from pink through red and orange to gold](docs/screenshots/color-sorting.png)

## Features

- **Sort by color.** Hueify reads the dominant color of every track's artwork and arranges the playlist by hue.
- **Adjust individual tracks.** Select a track that looks out of place and pick a better match from its artwork's palette.
- **Limit to one track per album.** Avoid long runs of identical covers.
- **Save to Spotify.** The sorted tracks go into a new playlist, and the original is left unchanged.
- **Find playlists quickly.** Search and order your library from the dashboard, which also marks the playlists that Hueify created.

## How it works

1. Sign in with Spotify and choose a playlist from the dashboard, or paste a public playlist link on the home page. Playlists need at least 30 tracks.
2. Hueify loads each track's artwork in the browser and extracts its dominant color and palette with [Color Thief](https://lokeshdhakar.com/projects/color-thief/).
3. Colors are converted to LCH with [chroma.js](https://gka.github.io/chroma.js/) and sorted by hue, then chroma, then lightness. Grays and other near-neutral colors are grouped at the end.
4. Once you confirm, Hueify creates the new playlist and opens it in Spotify.

## Tech stack

- [Next.js 15](https://nextjs.org/), [React 19](https://react.dev/) and [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS 4](https://tailwindcss.com/)
- [Better Auth](https://www.better-auth.com/) with Spotify OAuth
- [Prisma 7](https://www.prisma.io/) and PostgreSQL
- [Vitest](https://vitest.dev/) and [Testing Library](https://testing-library.com/)

## Local development

### Prerequisites

- Node.js 20.19+, 22.12+ or 24+
- [pnpm](https://pnpm.io/)
- A PostgreSQL database
- An app in the [Spotify developer dashboard](https://developer.spotify.com/dashboard), owned by an account with Spotify Premium

### Setup

1. Clone the repository and install its dependencies:

    ```bash
    git clone https://github.com/sukelully/hueify.git
    cd hueify
    pnpm install
    ```

2. In your Spotify app's settings, add this redirect URI:

    ```text
    http://127.0.0.1:3000/api/auth/callback/spotify
    ```

3. Create a `.env` file in the project root:

    ```bash
    DATABASE_URL=

    BETTER_AUTH_SECRET=
    BETTER_AUTH_URL=http://127.0.0.1:3000
    NEXT_PUBLIC_API_URL=http://127.0.0.1:3000

    SPOTIFY_CLIENT_ID=
    SPOTIFY_CLIENT_SECRET=
    NEXT_PUBLIC_SPOTIFY_REDIRECT_URI=http://127.0.0.1:3000/api/auth/callback/spotify

    # Only needed to sort playlists without signing in
    SPOTIFY_REFRESH_TOKEN=
    SPOTIFY_REFRESH_TOKEN_ISSUED_AT=

    # Only needed for email alerts about that token
    RESEND_API_KEY=
    CRON_SECRET=
    ```

    `SPOTIFY_REFRESH_TOKEN` belongs to the Spotify account that saves playlists for visitors who are not signed in. Spotify ends it 180 days after that account signs in, so set `SPOTIFY_REFRESH_TOKEN_ISSUED_AT` to the sign-in date (`YYYY-MM-DD`) and update both together. The `account` table stores it encrypted, so copy its `refreshToken` and run `pbpaste | node scripts/decrypt-spotify-token.mjs` to get the value to use.

    `CRON_SECRET` is a random string of at least 16 characters. It protects the daily token check that Vercel runs from `vercel.json`.

4. Create the tables in a new, empty database:

    ```bash
    pnpm prisma db push
    ```

5. Start the development server and open [http://127.0.0.1:3000](http://127.0.0.1:3000):

    ```bash
    pnpm dev
    ```

### Scripts

| Command         | Description                   |
| --------------- | ----------------------------- |
| `pnpm dev`      | Start the development server  |
| `pnpm build`    | Create a production build     |
| `pnpm start`    | Serve the production build    |
| `pnpm test`     | Run the tests with Vitest     |
| `pnpm lint`     | Check the code with ESLint    |
| `pnpm prettier` | Format the code with Prettier |

## License

Hueify is available under the [MIT License](LICENSE).
