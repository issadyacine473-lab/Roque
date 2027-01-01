import { START_FEN, type Color } from '@roque/chess-core';
import { PERSONA_RATINGS, type PersonaId } from '@roque/chess-engine';
import { isProvisional, settle, type Rating } from '@roque/ratings';
import type { GameRecord } from './storage';

/**
 * A rating of your own, worked out on this device from finished games. It is an
 * estimate on the opponents' measured scale, and is always shown as one.
 * What counts: a clock, the usual starting position, an opponent whose strength
 * has been measured. Games without a clock allow takebacks, so they never count.
 */
export const LADDERS = ['bullet', 'blitz', 'rapid', 'classical'] as const;
export type LadderId = (typeof LADDERS)[number];
/** Games before a tier is given. */
export const PLACEMENT = 5;
const START: Rating = { rating: 1200, deviation: 350, volatility: 0.06 };

export interface Point { id: string; at: number; value: number }
export interface Ladder { id: LadderId; rating: Rating; value: number; games: number; peak: number; points: Point[]; provisional: boolean }
/** `placing`: one of the first games, whose swings say nothing and are not shown. */
export interface Change { before: number; after: number; ladder: LadderId; placing: boolean }
export interface Standing { ladders: Record<LadderId, Ladder | null>; /** By game id. */ changes: Map<string, Change>; /** The cadence played most, then most recently. */ main: Ladder | null }

export const personaOf = (g: GameRecord): PersonaId | null => ((g.you === 'w' ? g.black : g.white).persona as PersonaId | undefined) ?? null;
export const scoreOf = (g: GameRecord): 0 | 0.5 | 1 | null => (g.you === null || g.result === '*' ? null : g.result === '1/2-1/2' ? 0.5 : (g.result === '1-0') === (g.you === 'w') ? 1 : 0);

export function counts(g: GameRecord): { ladder: LadderId; opponent: Rating; score: number } | null {
  const score = scoreOf(g), persona = personaOf(g);
  const ladder = LADDERS.find((l) => l === g.category);
  const known = persona && PERSONA_RATINGS[persona];
  if (g.source !== 'computer' || score === null || !ladder || !known || g.chess960 || g.startFen !== START_FEN || g.moves.length < 2) return null;
  return { ladder, score, opponent: { rating: known.elo, deviation: Math.max(45, known.margin / 2), volatility: 0.06 } };
}

export function standing(games: readonly GameRecord[]): Standing {
  const ladders: Standing['ladders'] = { bullet: null, blitz: null, rapid: null, classical: null };
  const changes: Standing['changes'] = new Map();
  for (const g of [...games].sort((a, b) => a.playedAt - b.playedAt)) {
    const entry = counts(g);
    if (!entry) continue;
    const row = (ladders[entry.ladder] ??= { id: entry.ladder, rating: START, value: START.rating, games: 0, peak: 0, points: [], provisional: true });
    const [next] = settle(row.rating, entry.opponent, entry.score);
    const value = Math.round(next.rating);
    changes.set(g.id, { before: row.value, after: value, ladder: entry.ladder, placing: row.games < PLACEMENT });
    row.rating = next; row.value = value; row.games++;
    row.provisional = isProvisional(next);
    if (row.games >= PLACEMENT || row.games === 1) row.peak = row.games === 1 || row.games === PLACEMENT ? value : Math.max(row.peak, value);
    row.points.push({ id: g.id, at: g.playedAt, value });
  }
  const main = LADDERS.flatMap((l) => ladders[l] ?? []).sort((a, b) => b.games - a.games || b.points.at(-1)!.at - a.points.at(-1)!.at)[0] ?? null;
  return { ladders, changes, main };
}

/** Tiers, lowest first. Each one has its own material. */
export const TIERS = [
  { id: 'slate', from: 0 }, { id: 'basalt', from: 1000 }, { id: 'graphite', from: 1200 }, { id: 'steel', from: 1400 }, { id: 'titanium', from: 1600 },
  { id: 'silver', from: 1800 }, { id: 'ivory', from: 2000 }, { id: 'emerald', from: 2200 }, { id: 'obsidian', from: 2400 },
] as const;
export type TierId = (typeof TIERS)[number]['id'];
export interface Tier { id: TierId; index: number; from: number; next: { id: TierId; from: number } | null; /** 0 to 1 within the tier. */ progress: number }
export function tierOf(value: number): Tier {
  const index = TIERS.findLastIndex((t) => value >= t.from), tier = TIERS[Math.max(0, index)]!, next = TIERS[index + 1] ?? null;
  const floor = tier.from || 800;
  return { ...tier, index: Math.max(0, index), next, progress: next ? Math.min(1, Math.max(0, (value - floor) / (next.from - floor))) : 1 };
}
/** What a graph shows: once placed, the swings of the placement games are left out. */
export const settled = (l: Ladder): Point[] => (l.points.length >= PLACEMENT + 2 ? l.points.slice(PLACEMENT - 1) : l.points).slice(-60);
export const placed = (l: Ladder | null): l is Ladder => Boolean(l && l.games >= PLACEMENT);

export interface Tally { wins: number; draws: number; losses: number; games: number }
export function tally(games: readonly GameRecord[]): Tally {
  const out = { wins: 0, draws: 0, losses: 0, games: 0 };
  for (const g of games) { const s = scoreOf(g); if (s === null) continue; out.games++; if (s === 1) out.wins++; else if (s === 0) out.losses++; else out.draws++; }
  return out;
}
export interface Rivalry extends Tally { last: { at: number; score: 0 | 0.5 | 1; id: string } | null; /** Newest first. */ form: (0 | 0.5 | 1)[]; quickest: number | null }
/** Head to head against one computer opponent. `games` newest first. */
export function rivalry(games: readonly GameRecord[], persona: string): Rivalry {
  const own = games.filter((g) => personaOf(g) === persona && scoreOf(g) !== null);
  const won = own.filter((g) => scoreOf(g) === 1).map((g) => Math.ceil(g.moves.length / 2));
  return { ...tally(own), last: own[0] ? { at: own[0].playedAt, score: scoreOf(own[0])!, id: own[0].id } : null, form: own.slice(0, 5).map((g) => scoreOf(g)!), quickest: won.length ? Math.min(...won) : null };
}

export interface Records { winStreak: number; bestStreak: number; strongest: PersonaId | null; quickest: { moves: number; id: string } | null; longest: { moves: number; id: string } | null }
export function records(games: readonly GameRecord[]): Records {
  const own = games.filter((g) => scoreOf(g) !== null).sort((a, b) => a.playedAt - b.playedAt);
  let run = 0, best = 0, strongest: PersonaId | null = null, quickest: Records['quickest'] = null, longest: Records['longest'] = null;
  for (const g of own) {
    const s = scoreOf(g), moves = Math.ceil(g.moves.length / 2), p = personaOf(g);
    run = s === 1 ? run + 1 : 0; best = Math.max(best, run);
    if (s === 1 && g.startFen === START_FEN) {
      if (!quickest || moves < quickest.moves) quickest = { moves, id: g.id };
      if (p && PERSONA_RATINGS[p] && (!strongest || PERSONA_RATINGS[p]!.elo > PERSONA_RATINGS[strongest]!.elo)) strongest = p;
    }
    if (!longest || moves > longest.moves) longest = { moves, id: g.id };
  }
  return { winStreak: run, bestStreak: best, strongest, quickest, longest };
}
export const sideOf = (g: GameRecord): Color => g.you ?? 'w';
