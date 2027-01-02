'use client';

import type { Position } from '@roque/chess-core';
import { flip, type PvLine, type Score, type Search } from '@roque/chess-engine';
import { useEffect, useState } from 'react';
import { engine } from '@/lib/engine';

export interface LiveLines { fen: string; depth: number; lines: { score: Score; pv: string[] }[]; done: boolean }

/** Analyses the position on screen. Scores are from White's side; a search ends as soon as the position changes. */
export function useEngineLines(position: Position, options: { enabled: boolean; depth: number; count: number; chess960: boolean }): { live: LiveLines | null; failed: boolean; retry: () => void } {
  const { enabled, depth, count, chess960 } = options;
  const [live, setLive] = useState<LiveLines | null>(null);
  const [tries, setTries] = useState(0), [failed, setFailed] = useState(false);
  const fen = position.toFen();
  useEffect(() => {
    if (!enabled || !position.hasLegalMove()) { setLive(null); return; }
    let current = true;
    let search: Search | null = null;
    // A first failure is often the network: try once more before saying so.
    const fail = () => { if (!current) return; if (tries % 2) setFailed(true); else setTries(tries + 1); };
    const show = (lines: PvLine[], at: number, done: boolean) => current && lines.length > 0 && setLive({ fen, depth: at, done, lines: lines.map((l) => ({ pv: l.pv, score: position.turn === 'w' ? l.score : flip(l.score) })) });
    // Stepping quickly through a game should not queue a search per move.
    const timer = setTimeout(() => {
      try {
        search = engine().search({ fen, depth, multiPv: count, chess960 }, (lines, at) => show(lines, at, false));
        search.result.then((r) => show(r.lines, r.depth, true), fail);
      } catch { fail(); }
    }, 90);
    return () => { current = false; clearTimeout(timer); search?.stop(); };
    // The FEN stands for the position.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, enabled, depth, count, chess960, tries]);
  return { live: live?.fen === fen ? live : null, failed, retry: () => { setFailed(false); setTries((n) => n + (n % 2 ? 1 : 2)); } };
}
