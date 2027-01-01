import type { Move, Position } from '@roque/chess-core';
import { loosePieces } from './exchange.ts';
import { ideasOf } from './motifs.ts';

export type Quality = 'brilliant' | 'best' | 'excellent' | 'good' | 'inaccuracy' | 'mistake' | 'blunder' | 'miss';
export const QUALITIES: Quality[] = ['brilliant', 'best', 'excellent', 'good', 'inaccuracy', 'mistake', 'blunder', 'miss'];

/** Percentage points of expected score given up. Published in docs/METHODOLOGY.md and in the app. */
export const THRESHOLDS = { best: 0.5, excellent: 2, good: 5, inaccuracy: 10, mistake: 20 } as const;

export interface Judged {
  /** Expected score of the mover, in percent, before and after the move. */
  before: number;
  after: number;
  /** Expected score after the second-best move, when there was one. */
  second: number | null;
  isBest: boolean;
  forced: boolean;
  /** What the opponent's previous move gave away. */
  gift: number;
}

export function classify(position: Position, move: Move, j: Judged): Quality {
  const loss = Math.max(0, j.before - j.after);
  if (j.forced) return 'best';
  if (loss < THRESHOLDS.excellent && isSacrifice(position, move) && j.after >= 50 && j.second !== null && j.second < 90 && j.before - j.second >= 5) return 'brilliant';
  if (j.isBest || loss < THRESHOLDS.best) return 'best';
  if (loss < THRESHOLDS.excellent) return 'excellent';
  if (loss < THRESHOLDS.good) return 'good';
  // The opponent slipped, the chance was there, and the position is merely back to playable.
  if (loss >= THRESHOLDS.inaccuracy && j.gift >= THRESHOLDS.inaccuracy && j.before >= 65 && j.after >= 40) return 'miss';
  if (loss < THRESHOLDS.inaccuracy) return 'inaccuracy';
  return loss < THRESHOLDS.mistake ? 'mistake' : 'blunder';
}

/** At least two points genuinely left to be taken: by the piece that moved, or by another one abandoned on purpose. */
export function isSacrifice(position: Position, move: Move): boolean {
  if (position.at(move.from)?.type === 'p' || move.castle !== undefined) return false;
  if (ideasOf(position, move).sacrifice >= 2) return true;
  const mover = position.turn;
  if (position.isCapture(move)) return false;
  const already = new Set(loosePieces(position, mover).map((l) => l.square));
  const left = loosePieces(position.play(move), mover).find((l) => l.loss >= 2);
  return left !== undefined && left.square !== move.to && already.has(left.square);
}

/**
 * Accuracy of one move from the expected score it gave up. Curve published by
 * Lichess (lichess.org/page/accuracy), which also credits small losses kindly.
 */
export const moveAccuracy = (before: number, after: number): number =>
  Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * Math.max(0, before - after)) - 3.1669 + 1));

/** Volatility-weighted mean blended with the harmonic mean, so that one blunder is felt but does not erase a game. */
export function gameAccuracy(moves: readonly { accuracy: number; weight: number }[]): number | null {
  if (!moves.length) return null;
  const weights = moves.reduce((sum, m) => sum + m.weight, 0);
  const weighted = moves.reduce((sum, m) => sum + m.accuracy * m.weight, 0) / weights;
  const harmonic = moves.length / moves.reduce((sum, m) => sum + 1 / Math.max(1, m.accuracy), 0);
  return (weighted + harmonic) / 2;
}
