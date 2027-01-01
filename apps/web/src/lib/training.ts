import { newSchedule, reschedule } from '@roque/coaching';
import { DEFAULT_RATING, update, type Rating } from '@roque/ratings';
import type { Puzzle } from './puzzles';
import { database, notifyStorage, type Attempt, type Card } from './storage';

/** Puzzle strength, on the scale of the puzzle collection. Starts low so that the first ones are welcoming. */
export const START: Rating = { ...DEFAULT_RATING, rating: 1000, deviation: 250 };
export const tacticRating = async (): Promise<Rating> => ((await (await database()).get('kv', 'tactics')) as Rating | undefined) ?? START;
const PUZZLE_DEVIATION = 75;

export async function recordAttempt(attempt: Omit<Attempt, 'id' | 'at'>): Promise<void> {
  await (await database()).add('attempts', { ...attempt, at: Date.now() });
  notifyStorage();
}

/** Scores a rated puzzle: the strength moves, and a failed puzzle comes back for review. */
export async function scorePuzzle(puzzle: Puzzle, solved: boolean, seconds: number, kind: Attempt['kind'], rated: boolean): Promise<{ before: number; after: number }> {
  const db = await database();
  const before = await tacticRating();
  const after = rated ? update(before, [{ rating: puzzle.rating, deviation: PUZZLE_DEVIATION, score: solved ? 1 : 0 }]) : before;
  if (rated) await db.put('kv', after, 'tactics');
  if (!solved) { const id = `p:${puzzle.id}`; if (!(await db.get('cards', id))) await db.put('cards', { id, kind: 'puzzle', ref: puzzle.id, ...newSchedule(Date.now()), data: puzzle }); }
  await recordAttempt({ kind, ref: puzzle.id, solved, seconds, rating: after.rating, themes: puzzle.themes });
  return { before: before.rating, after: after.rating };
}

export async function gradeCard(card: Card, grade: 'again' | 'hard' | 'good'): Promise<Card> {
  const { due, interval, ease, reps, lapses } = card;
  const next = { ...card, ...reschedule({ due, interval, ease, reps, lapses }, grade, Date.now()) };
  await (await database()).put('cards', next);
  notifyStorage();
  return next;
}
export const removeCard = async (id: string) => { await (await database()).delete('cards', id); notifyStorage(); };
export const dueCards = async (now = Date.now()): Promise<Card[]> => (await database()).getAllFromIndex('cards', 'due', IDBKeyRange.upperBound(now));

export interface Progress {
  attempts: Attempt[];
  seen: Set<string>;
  solved: Set<string>;
  due: number;
  nextDue: number | null;
  rating: Rating;
  /** Consecutive days with at least one exercise, today or yesterday included. */
  streak: number;
  themes: Map<string, { tried: number; solved: number }>;
  best: Record<string, number>;
}
/** Nothing done yet. */
export const FRESH: Progress = { attempts: [], seen: new Set(), solved: new Set(), due: 0, nextDue: null, rating: START, streak: 0, themes: new Map(), best: {} };
export async function progress(): Promise<Progress> {
  const db = await database();
  const [attempts, cards, rating, best] = await Promise.all([db.getAll('attempts'), db.getAllFromIndex('cards', 'due'), tacticRating(), db.get('kv', 'rush')]);
  const now = Date.now();
  const days = new Set(attempts.map((a) => new Date(a.at).toDateString()));
  let streak = 0;
  for (let d = new Date(), first = true; ; d.setDate(d.getDate() - 1), first = false) { if (days.has(d.toDateString())) streak++; else if (!first) break; }
  const themes: Progress['themes'] = new Map();
  for (const a of attempts) for (const theme of a.themes ?? []) { const row = themes.get(theme) ?? { tried: 0, solved: 0 }; row.tried++; if (a.solved) row.solved++; themes.set(theme, row); }
  return {
    attempts, rating, streak, themes, seen: new Set(attempts.filter((a) => a.kind !== 'lesson').map((a) => a.ref)), solved: new Set(attempts.filter((a) => a.solved).map((a) => `${a.kind}:${a.ref}`)),
    due: cards.filter((c) => c.due <= now).length, nextDue: cards.find((c) => c.due > now)?.due ?? null, best: (best as Record<string, number> | undefined) ?? {},
  };
}
export async function recordRush(mode: string, score: number): Promise<boolean> {
  const db = await database();
  const best = ((await db.get('kv', 'rush')) as Record<string, number> | undefined) ?? {};
  const record = score > (best[mode] ?? 0);
  if (record) await db.put('kv', { ...best, [mode]: score }, 'rush');
  notifyStorage();
  return record;
}
