import type { Transport } from './uci.ts';

/** Stockfish in its own Web Worker. The engine file stays separate and unmodified. */
export function workerTransport(url: string): Transport {
  const worker = new Worker(url);
  return {
    send: (line) => worker.postMessage(line),
    listen(onLine, onError) {
      worker.onmessage = (event: MessageEvent<unknown>) => { if (typeof event.data === 'string') onLine(event.data); };
      worker.onerror = (event) => onError(new Error(event.message || 'engine failed to load'));
    },
    close: () => worker.terminate(),
  };
}
