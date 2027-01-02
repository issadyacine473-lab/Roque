'use client';

import { Engine, workerTransport } from '@roque/chess-engine';

const URL = '/engine/stockfish-19-lite-single.js';
let shared: Engine | null = null;

/** One engine per page, started on first use and again after a failure. It is the same file for play, hints and analysis. */
export function engine(): Engine {
  if (shared?.failed) resetEngine();
  return (shared ??= new Engine(workerTransport(URL), 32));
}

/** Drops a failed or runaway engine; the next call starts a fresh one. */
export function resetEngine(): void {
  shared?.close();
  shared = null;
}
