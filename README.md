# Hueify

Hueify sorts Spotify playlists by the dominant color of each track's artwork.

**[https://hueify.vercel.app](https://hueify.vercel.app/)**

> [!IMPORTANT]
> **Sign-in is currently limited to 5 users due to [Spotify's API policy.](https://developer.spotify.com/documentation/web-api/concepts/access-tiers)** Please reach out if you are interested.

![A playlist's album covers arranged by color in Hueify, running from pink through red to orange](docs/screenshots/color-sorting.png)

## How it works

1. Paste a public playlist link on the home page or sign in with your Spotify account (with prior approval). Signing in lets you search, order, and save your own playlists from the dashboard.
2. Hueify finds the dominant color of each track's artwork, giving vivid colors more weight. [Color Thief](https://lokeshdhakar.com/projects/color-thief/) adds a palette of alternatives for any track that looks out of place.
3. Colors are converted to [OKLab and OKLCH](https://bottosson.github.io/posts/oklab/) with [chroma.js](https://gka.github.io/chroma.js/) and ordered using one of four available sorting algorithms.
4. Save your Hueified playlist to Spotify.

## Tech stack

- [Next.js 15](https://nextjs.org/), [React 19](https://react.dev/) and [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS 4](https://tailwindcss.com/)
- [Better Auth](https://www.better-auth.com/) with Spotify OAuth
- [Prisma 7](https://www.prisma.io/) and PostgreSQL
- [Vitest](https://vitest.dev/) and [Testing Library](https://testing-library.com/)

## License

Hueify is available under the [MIT License](LICENSE).
