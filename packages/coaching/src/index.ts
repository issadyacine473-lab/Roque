import type { Dna, Dimension, Motif, Review, ReviewedMove } from '@roque/analysis';
import type { Color } from '@roque/chess-core';

export type Weakness = 'mate' | 'hanging' | 'fork' | 'pin' | 'missed' | 'promotion' | 'king' | 'development' | 'endgame' | 'time';

const FROM_MOTIF: Partial<Record<Motif['kind'], Weakness>> = {
  allowsMate: 'mate', missesMate: 'mate', hangs: 'hanging', allowsFork: 'fork', missesFork: 'fork', allowsPin: 'pin', missesPin: 'pin', missesCapture: 'missed', missesMaterial: 'missed',
  losesMaterial: 'hanging', allowsPromotion: 'promotion', weakensKing: 'king', staysUndeveloped: 'development',
};

/** Where a weakness is worked on. Puzzle themes are those of the puzzle index. */
export const TRAINING: Record<Weakness, string> = {
  mate: '/training/tactics?theme=mateIn2', hanging: '/training/tactics?theme=hangingPiece', fork: '/training/tactics?theme=fork', pin: '/training/tactics?theme=pin', missed: '/training/tactics?theme=short',
  promotion: '/training/tactics?theme=advancedPawn', king: '/training/tactics?theme=kingsideAttack', development: '/openings', endgame: '/training/endgames', time: '/training/rush',
};

export interface CoachedGame { id: string; you: Color; review: Review }
export interface Recommendation { weakness: Weakness; count: number; games: number; cost: number; href: string; /** Latest examples, newest game first. */ examples: { game: string; ply: number }[] }

/** Recurring weaknesses, by how much expected score they cost. Seen once is an accident, not a pattern. */
export function recommend(games: readonly CoachedGame[], limit = 3): Recommendation[] {
  const found = new Map<Weakness, { count: number; cost: number; games: Set<string>; examples: { game: string; ply: number }[] }>();
  const add = (weakness: Weakness, game: string, move: ReviewedMove) => {
    const entry = found.get(weakness) ?? { count: 0, cost: 0, games: new Set<string>(), examples: [] };
    entry.count++; entry.cost += move.before - move.after; entry.games.add(game);
    if (entry.examples.length < 5) entry.examples.push({ game, ply: move.ply });
    found.set(weakness, entry);
  };
  for (const { id, you, review } of games) for (const move of review.moves) {
    if (move.color !== you || !move.explanation) continue;
    const named = FROM_MOTIF[move.explanation.motif.kind];
    if (named) add(named, id, move);
    else if (move.phase === 'endgame') add('endgame', id, move);
  }
  return [...found].filter(([, e]) => e.count >= 2).map(([weakness, e]) => ({ weakness, count: e.count, games: games.length, cost: e.cost, href: TRAINING[weakness], examples: e.examples })).sort((a, b) => b.cost - a.cost).slice(0, limit);
}

/** Exercises for the weakest measured dimensions of a profile. */
export const FOR_DIMENSION: Record<Dimension, string> = {
  aggression: '/training/tactics?theme=kingsideAttack', creativity: '/training/tactics?theme=quietMove', precision: '/training/tactics', defence: '/training/tactics?theme=defensiveMove', tactics: '/training/tactics?theme=fork', strategy: '/training/history', time: '/training/rush', endgame: '/training/endgames',
};

/** Opening families that fit a way of playing, by their ECO name. */
export const OPENINGS_FOR: Record<NonNullable<Dna['profile']>, { white: string[]; black: string[] }> = {
  strategist: { white: ['English Opening', 'Catalan Opening'], black: ['Caro-Kann Defense', 'Nimzo-Indian Defense'] }, tactician: { white: ['Scotch Game', 'Vienna Game'], black: ['Sicilian Defense', "King's Indian Defense"] },
  architect: { white: ['Ruy Lopez', "Queen's Gambit Declined"], black: ['Slav Defense', 'French Defense'] }, defender: { white: ['London System', 'Italian Game'], black: ['Caro-Kann Defense', "Petrov's Defense"] },
  opportunist: { white: ['Bird Opening', 'Nimzo-Larsen Attack'], black: ['Scandinavian Defense', 'Benoni Defense'] }, conqueror: { white: ["King's Gambit Accepted", 'Evans Gambit'], black: ['Dutch Defense', 'Benko Gambit'] },
};

/** Spaced repetition: SM-2 with a fixed first step, in days. */
export interface Schedule { due: number; interval: number; ease: number; reps: number; lapses: number }
export const DAY = 86_400_000;
export const newSchedule = (now: number): Schedule => ({ due: now, interval: 0, ease: 2.5, reps: 0, lapses: 0 });
export function reschedule(card: Schedule, grade: 'again' | 'hard' | 'good', now: number): Schedule {
  if (grade === 'again') return { due: now + 10 * 60_000, interval: 0, ease: Math.max(1.3, card.ease - 0.2), reps: 0, lapses: card.lapses + 1 };
  const ease = Math.max(1.3, card.ease + (grade === 'good' ? 0.05 : -0.15));
  const interval = card.reps === 0 ? 1 : card.reps === 1 ? 4 : Math.min(365, Math.round(card.interval * (grade === 'good' ? ease : 1.2)));
  return { due: now + interval * DAY, interval, ease, reps: card.reps + 1, lapses: card.lapses };
}

/**
 * Optional second layer. A narrator may rephrase verified facts for a given
 * level; it never sees more than these facts and its output is shown beside the
 * line it describes. The product works without one.
 */
export interface Narrator { narrate(facts: { fen: string; played: string; best: string | null; motif: Motif; line: string[]; level: 'simple' | 'standard'; locale: string }): Promise<string> }
