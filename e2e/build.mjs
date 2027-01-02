// Production build for the browser tests. It goes to its own folder because NEXT_PUBLIC_ values are
// baked in, and so that it doesn't disturb a dev server that is using .next
import { spawnSync } from 'node:child_process';
import { TEST_ENV } from './env.mjs';

const { status } = spawnSync('pnpm', ['exec', 'next', 'build'], {
    stdio: 'inherit',
    env: { ...process.env, ...TEST_ENV, NODE_ENV: 'production' },
});
process.exit(status ?? 1);
