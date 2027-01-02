import type { Color } from '@roque/chess-core';
import type { Score } from './uci.ts';

/**
 * Expected score in percent, from centipawns. Logistic fit published by Lichess
 * from human rapid games (lichess.org/page/accuracy); a mate counts as +-1000 cp.
 */
export function winPercent(score: Score): number {
  const cp = toCentipawns(score);
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

export function toCentipawns(score: Score): number {
  if (score.type === 'mate') return score.value > 0 ? 1000 : -1000;
  return Math.max(-1000, Math.min(1000, score.value));
}

export const flip = (score: Score): Score => ({ type: score.type, value: -score.value });
export const fromWhite = (score: Score, turn: Color): Score => (turn === 'w' ? score : flip(score));

/** "+1.3", "-0.4", "M5", "-M2"; perspective is the caller's. */
export function formatScore(score: Score): string {
  if (score.type === 'mate') return `${score.value < 0 ? '-' : ''}M${Math.abs(score.value)}`;
  const text = (score.value / 100).toFixed(1);
  return Number(text) === 0 ? '0.0' : `${score.value > 0 ? '+' : ''}${text}`;
}
