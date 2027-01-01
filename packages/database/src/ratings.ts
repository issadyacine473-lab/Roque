import { decay, DEFAULT_RATING, settle } from '@roque/ratings';
import type { RatingCategory } from '@roque/shared';
import type { CategoryRating, RatedSettlement } from './types.ts';

const DAY_MS = 86_400_000;

export function emptyRating(userId: string, category: RatingCategory, now: number): CategoryRating {
  return {
    userId,
    category,
    rating: DEFAULT_RATING.rating,
    deviation: DEFAULT_RATING.deviation,
    volatility: DEFAULT_RATING.volatility,
    games: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    peak: DEFAULT_RATING.rating,
    updatedAt: now,
  };
}

/**
 * Computes Glicko-2 updates for both sides of a finished rated game, including
 * inactivity decay since each player's previous game in the same category.
 */
export function settleRated(
  white: CategoryRating,
  black: CategoryRating,
  winner: 'w' | 'b' | null,
  now: number,
): RatedSettlement {
  const decayedWhite = white.games > 0 ? decay(white, (now - white.updatedAt) / DAY_MS) : white;
  const decayedBlack = black.games > 0 ? decay(black, (now - black.updatedAt) / DAY_MS) : black;
  const score = winner === 'w' ? 1 : winner === 'b' ? 0 : 0.5;
  const [nextW, nextB] = settle(decayedWhite, decayedBlack, score);
  const rounded = (value: number) => Math.round(value);
  const nextWhite: CategoryRating = {
    ...white,
    ...nextW,
    games: white.games + 1,
    wins: white.wins + (winner === 'w' ? 1 : 0),
    draws: white.draws + (winner === null ? 1 : 0),
    losses: white.losses + (winner === 'b' ? 1 : 0),
    peak: white.games === 0 ? nextW.rating : Math.max(white.peak, nextW.rating),
    updatedAt: now,
  };
  const nextBlack: CategoryRating = {
    ...black,
    ...nextB,
    games: black.games + 1,
    wins: black.wins + (winner === 'b' ? 1 : 0),
    draws: black.draws + (winner === null ? 1 : 0),
    losses: black.losses + (winner === 'w' ? 1 : 0),
    peak: black.games === 0 ? nextB.rating : Math.max(black.peak, nextB.rating),
    updatedAt: now,
  };
  return {
    white: nextWhite,
    black: nextBlack,
    change: {
      w: { before: rounded(white.rating), after: rounded(nextW.rating) },
      b: { before: rounded(black.rating), after: rounded(nextB.rating) },
    },
  };
}
