import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import { Engine, type Transport } from './uci.ts';

/** Same WASM build as the browser, run by Node. For tests, calibration and server-side review. */
export function nodeTransport(): Transport {
  const require = createRequire(import.meta.url);
  const child = spawn(process.execPath, [require.resolve('stockfish/bin/stockfish-19-lite-single.js')], { stdio: ['pipe', 'pipe', 'ignore'] });
  return {
    send: (line) => void child.stdin.write(`${line}\n`),
    listen(onLine, onError) {
      createInterface({ input: child.stdout }).on('line', onLine);
      child.on('error', onError);
    },
    close: () => void child.kill(),
  };
}

export const createNodeEngine = (hash?: number): Engine => new Engine(nodeTransport(), hash);
