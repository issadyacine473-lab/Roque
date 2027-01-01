/** Copies the unmodified Stockfish build (GPL-3.0) next to the app, licence included. */
import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../apps/web/package.json', import.meta.url));
const from = dirname(require.resolve('stockfish/package.json'));
const to = fileURLToPath(new URL('../apps/web/public/engine/', import.meta.url));
mkdirSync(to, { recursive: true });
for (const file of ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm']) copyFileSync(join(from, 'bin', file), join(to, file));
copyFileSync(join(from, 'Copying.txt'), join(to, 'COPYING.txt'));
