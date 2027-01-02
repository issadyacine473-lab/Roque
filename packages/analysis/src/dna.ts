import { Game, rankOf, type Color } from '@roque/chess-core';
import { balance } from './exchange.ts';
import { gameAccuracy } from './classify.ts';
import type { GameInput, Review } from './review.ts';

export const DIMENSIONS = ['aggression', 'creativity', 'precision', 'defence', 'tactics', 'strategy', 'time', 'endgame'] as const;
export type Dimension = (typeof DIMENSIONS)[number];
export type ProfileId = 'strategist' | 'tactician' | 'architect' | 'defender' | 'opportunist' | 'conqueror';

/** Games needed before a profile is named, and before confidence is called high. */
export const DNA_MINIMUM = 5;
export const DNA_SOLID = 30;

export interface DnaGame { id: string; playedAt: number; you: Color; input: GameInput; review: Review; result: 'win' | 'draw' | 'loss'; initialSeconds: number | null; category: string | null; openings?: string }

/** Raw, countable facts of one game. Every score below is a function of these sums. */
export interface Facts {
  moves: number;
  precision: number;
  /** Moves into the enemy half, and checks, outside the opening. */
  forward: number;
  middleMoves: number;
  sacrifices: number;
  kingAttacks: number;
  /** Positions with something concrete to find, and how many were found. */
  tacticalChances: number;
  tacticalFound: number;
  /** Quiet positions, and the accuracy held there. */
  quietMoves: number;
  quietAccuracy: number;
  /** Moves played while clearly worse, accuracy then, and whether the game was saved. */
  worseMoves: number;
  worseAccuracy: number;
  worseGame: boolean;
  saved: boolean;
  endgameMoves: number;
  endgameAccuracy: number;
  /** Advantages carried into an endgame and how many were won. */
  endgameEdge: boolean;
  endgameConverted: boolean;
  timedMoves: number;
  hurriedLoss: number;
  hurriedMoves: number;
  clockLeft: number | null;
  /** Sound moves that were not the first choice: room taken to play differently. */
  alternatives: number;
  choices: number;
  miss: number;
  punished: number;
  gifts: number;
}

export function factsOf({ you, input, review, result, initialSeconds }: DnaGame): Facts {
  const game = Game.fromUci(input.moves, { fen: input.startFen, chess960: input.chess960 });
  const own = review.moves.filter((m) => m.color === you);
  const mean = (list: typeof own) => gameAccuracy(list.map((m) => ({ accuracy: m.accuracy, weight: 1 }))) ?? 0;
  const played = own.filter((m) => !m.book && !m.forced);
  const middle = played.filter((m) => m.phase !== 'opening');
  const enemyHalf = (square: number) => (you === 'w' ? rankOf(square) >= 4 : rankOf(square) <= 3);
  const f: Facts = {
    moves: played.length, precision: mean(played), forward: 0, middleMoves: middle.length, sacrifices: 0, kingAttacks: 0, tacticalChances: 0, tacticalFound: 0,
    quietMoves: 0, quietAccuracy: 0, worseMoves: 0, worseAccuracy: 0, worseGame: false, saved: false, endgameMoves: 0, endgameAccuracy: 0, endgameEdge: false, endgameConverted: false,
    timedMoves: 0, hurriedLoss: 0, hurriedMoves: 0, clockLeft: null, alternatives: 0, choices: 0, miss: 0, punished: 0, gifts: 0,
  };
  for (const m of middle) {
    const { move } = game.history[m.ply - 1]!;
    const after = game.positionAt(m.ply);
    if (enemyHalf(move.to) || after.inCheck()) f.forward++;
    const king = after.king(after.turn);
    if (after.attacksFrom(move.to).some((sq) => Math.max(Math.abs((sq & 7) - (king & 7)), Math.abs((sq >> 3) - (king >> 3))) <= 1)) f.kingAttacks++;
  }
  f.sacrifices = own.filter((m) => m.quality === 'brilliant' || (m.ideas.sacrifice >= 2 && m.before - m.after < 5)).length;
  const tactical = played.filter((m) => m.critical);
  f.tacticalChances = tactical.length;
  f.tacticalFound = tactical.filter((m) => m.before - m.after < 5).length;
  const quiet = played.filter((m) => !m.critical && m.before > 25 && m.before < 75 && m.phase === 'middlegame');
  f.quietMoves = quiet.length; f.quietAccuracy = mean(quiet);
  const worse = played.filter((m) => m.before < 35);
  f.worseMoves = worse.length; f.worseAccuracy = mean(worse);
  f.worseGame = worse.length >= 4; f.saved = f.worseGame && result !== 'loss';
  const ending = played.filter((m) => m.phase === 'endgame');
  f.endgameMoves = ending.length; f.endgameAccuracy = mean(ending);
  const entry = ending[0];
  f.endgameEdge = entry !== undefined && entry.before >= 70; f.endgameConverted = f.endgameEdge && result === 'win';
  for (const m of played) {
    if (!m.critical && m.before - m.after < 3) { f.choices++; if (m.quality !== 'best') f.alternatives++; }
    if (m.quality === 'miss') f.miss++;
  }
  for (const m of review.moves) if (m.color !== you && m.before - m.after >= 10) {
    const answer = review.moves[m.ply];
    if (answer) { f.gifts++; if (answer.before - answer.after < 5) f.punished++; }
  }
  if (initialSeconds && input.clocks) {
    const left = own.map((m) => input.clocks![m.ply - 1]).filter((c): c is number => c !== undefined);
    f.timedMoves = left.length;
    f.clockLeft = left.length ? left.at(-1)! / initialSeconds : null;
    for (const m of played) {
      const clock = input.clocks[m.ply - 1];
      if (clock !== undefined && clock < initialSeconds * 0.12) { f.hurriedMoves++; f.hurriedLoss += m.before - m.after; }
    }
  }
  return f;
}

export interface DimensionScore { value: number | null; /** Observations behind the score. */ sample: number; evidence: Record<string, number> }
export interface Dna { games: number; confidence: 'none' | 'low' | 'medium' | 'high'; scores: Record<Dimension, DimensionScore>; profile: ProfileId | null }

const clamp = (v: number) => Math.round(Math.max(0, Math.min(100, v)));
/** Linear map of an observable range onto 0..100. */
const scale = (v: number, low: number, high: number) => clamp(((v - low) / (high - low)) * 100);

export function dnaOf(facts: readonly Facts[]): Dna {
  const sum = (pick: (f: Facts) => number) => facts.reduce((total, f) => total + pick(f), 0);
  const weighted = (value: (f: Facts) => number, weight: (f: Facts) => number) => { const w = sum(weight); return w ? sum((f) => value(f) * weight(f)) / w : 0; };
  const ratio = (a: number, b: number) => (b ? a / b : 0);
  const games = facts.length;
  const middle = sum((f) => f.middleMoves);
  const forward = ratio(sum((f) => f.forward), middle);
  const attacks = ratio(sum((f) => f.kingAttacks), middle);
  const sacrifices = ratio(sum((f) => f.sacrifices), games);
  const precision = weighted((f) => f.precision, (f) => f.moves);
  const chances = sum((f) => f.tacticalChances);
  const found = ratio(sum((f) => f.tacticalFound), chances);
  const quiet = sum((f) => f.quietMoves);
  const quietAccuracy = weighted((f) => f.quietAccuracy, (f) => f.quietMoves);
  const worse = sum((f) => f.worseMoves);
  const worseAccuracy = weighted((f) => f.worseAccuracy, (f) => f.worseMoves);
  const worseGames = sum((f) => Number(f.worseGame));
  const saved = ratio(sum((f) => Number(f.saved)), worseGames);
  const ending = sum((f) => f.endgameMoves);
  const endingAccuracy = weighted((f) => f.endgameAccuracy, (f) => f.endgameMoves);
  const edges = sum((f) => Number(f.endgameEdge));
  const converted = ratio(sum((f) => Number(f.endgameConverted)), edges);
  const choices = sum((f) => f.choices);
  const alternatives = ratio(sum((f) => f.alternatives), choices);
  const timed = facts.filter((f) => f.clockLeft !== null);
  const hurried = sum((f) => f.hurriedMoves);
  const hurriedLoss = ratio(sum((f) => f.hurriedLoss), hurried);
  const clockLeft = timed.length ? timed.reduce((t, f) => t + f.clockLeft!, 0) / timed.length : 0;
  const pct = (v: number) => Math.round(v * 100);
  const score = (enough: boolean, value: number, sample: number, evidence: Record<string, number>): DimensionScore => ({ value: enough ? clamp(value) : null, sample, evidence });

  const scores: Record<Dimension, DimensionScore> = {
    aggression: score(middle >= 40, scale(forward, 0.15, 0.55) * 0.5 + scale(attacks, 0.05, 0.35) * 0.35 + scale(sacrifices, 0, 0.6) * 0.15, middle, { forward: pct(forward), kingAttacks: pct(attacks), sacrifices: sum((f) => f.sacrifices) }),
    creativity: score(choices >= 40, scale(alternatives, 0.25, 0.7) * 0.7 + scale(sacrifices, 0, 0.6) * 0.3, choices, { alternatives: pct(alternatives), sacrifices: sum((f) => f.sacrifices) }),
    precision: score(sum((f) => f.moves) >= 60, scale(precision, 55, 95), sum((f) => f.moves), { accuracy: Math.round(precision) }),
    defence: score(worse >= 20, scale(worseAccuracy, 50, 92) * 0.6 + pct(saved) * 0.4, worse, { accuracy: Math.round(worseAccuracy), games: worseGames, saved: pct(saved) }),
    tactics: score(chances >= 12, scale(found, 0.25, 0.9), chances, { chances, found: pct(found) }),
    strategy: score(quiet >= 40, scale(quietAccuracy, 65, 97), quiet, { accuracy: Math.round(quietAccuracy) }),
    time: score(timed.length >= 3, (hurried ? scale(-hurriedLoss, -14, -2) : 75) * 0.6 + (clockLeft < 0.05 ? 15 : clockLeft > 0.7 ? 45 : 90) * 0.4, timed.length, { clockLeft: pct(clockLeft), hurried, hurriedLoss: Math.round(hurriedLoss) }),
    endgame: score(ending >= 30, scale(endingAccuracy, 58, 95) * (edges ? 0.6 : 1) + (edges ? pct(converted) * 0.4 : 0), ending, { accuracy: Math.round(endingAccuracy), edges, converted: pct(converted) }),
  };
  const punished = ratio(sum((f) => f.punished), sum((f) => f.gifts));
  return { games, confidence: games < DNA_MINIMUM ? 'none' : games < 12 ? 'low' : games < DNA_SOLID ? 'medium' : 'high', scores, profile: games < DNA_MINIMUM ? null : profileOf(scores, scale(punished, 0.3, 0.9)) };
}

/** Each profile is a weighted reading of the dimensions; the best match wins. Unknown dimensions count as average. */
function profileOf(scores: Record<Dimension, DimensionScore>, opportunism: number): ProfileId {
  const v = (d: Dimension) => scores[d].value ?? 50;
  const mean = DIMENSIONS.reduce((t, d) => t + v(d), 0) / DIMENSIONS.length;
  const r = (d: Dimension) => v(d) - mean;
  const fit: Record<ProfileId, number> = {
    strategist: r('strategy') * 1.1 + r('precision') * 0.5 - r('aggression') * 0.4,
    tactician: r('tactics') * 1.1 + r('creativity') * 0.4 + r('aggression') * 0.2,
    architect: r('endgame') * 0.7 + r('strategy') * 0.5 + r('time') * 0.4,
    defender: r('defence') * 1.2 - r('aggression') * 0.5,
    opportunist: (opportunism - 50) * 0.5 + r('creativity') * 0.7 + r('tactics') * 0.2,
    conqueror: r('aggression') * 1.1 + r('tactics') * 0.3 - r('defence') * 0.2,
  };
  return (Object.entries(fit) as [ProfileId, number][]).sort((a, b) => b[1] - a[1])[0]![0];
}
export { balance };
