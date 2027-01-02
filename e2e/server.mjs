// Runs the built app against a throwaway in-memory Postgres and a fake Spotify
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { APP_PORT, DATABASE_PORT, DIST_DIR, TEST_ENV } from './env.mjs';
import { startFakeSpotify } from './fake-spotify.mjs';

if (!existsSync(`${DIST_DIR}/BUILD_ID`)) {
    console.error(`No production build in ${DIST_DIR}. Build the app before testing it.`);
    process.exit(1);
}

const env = { ...process.env, ...TEST_ENV };

// Serving pages adds files to the build. Remove them, so the tested build is deployed unchanged and
// fake responses don't leak into it or into the next run.
const addedByServer = ['cache/fetch-cache', 'server/route-cache']
    .map((path) => `${DIST_DIR}/${path}`)
    .filter((path) => path.endsWith('fetch-cache') || !existsSync(path));
const cleanUp = () => {
    for (const path of addedByServer) rmSync(path, { recursive: true, force: true });
};
cleanUp();

const schemaSql = execFileSync(
    'pnpm',
    'exec prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script'.split(' '),
    { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }
);
const db = await PGlite.create();
await db.exec(schemaSql.slice(schemaSql.indexOf('--')));
await new PGLiteSocketServer({
    db,
    port: DATABASE_PORT,
    host: '127.0.0.1',
    maxConnections: 20,
}).start();

await startFakeSpotify();

const next = spawn(
    process.execPath,
    ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(APP_PORT)],
    {
        stdio: 'inherit',
        env: {
            ...env,
            NODE_ENV: 'production',
            NODE_OPTIONS: `--import ${new URL('./redirect-spotify.mjs', import.meta.url).href}`,
        },
    }
);

next.on('exit', (code) => {
    cleanUp();
    process.exit(code ?? 0);
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => next.kill(signal));
