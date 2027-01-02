// Prints a Spotify token that was copied, encrypted, from the account table:
//   pbpaste | node scripts/decrypt-spotify-token.mjs
// BETTER_AUTH_SECRET in .env has to be the one used by the site that saved the token.
import 'dotenv/config';
import { text } from 'node:stream/consumers';
import { symmetricDecrypt } from 'better-auth/crypto';

const key = process.env.BETTER_AUTH_SECRET;
if (!key) throw new Error('BETTER_AUTH_SECRET is not set');

console.log(await symmetricDecrypt({ key, data: (await text(process.stdin)).trim() }));
