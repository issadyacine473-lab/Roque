import { dnaOf, factsOf, REVIEW_VERSION, type DnaGame, type Facts, type Review } from '@roque/analysis';
import { newSchedule } from '@roque/coaching';
import { parseUci, Position, type Color } from '@roque/chess-core';
import { parseTimeControl } from '@roque/shared';
import { database, notifyStorage, type Card, type GameRecord } from './storage';

export interface Insight { record: GameRecord & { you: Color }; review: Review }
/** Shorter games say nothing about a player. */
const MEANINGFUL = 16;

const mine = (r: GameRecord): r is Insight['record'] => r.you !== null && r.moves.length >= MEANINGFUL && r.result !== '*';

/** Your reviewed games, newest first, and those still waiting for a review. */
export async function insights(): Promise<{ analysed: Insight[]; pending: GameRecord[] }> {
  const db = await database();
  const [games, rows] = await Promise.all([db.getAllFromIndex('games', 'playedAt'), db.getAll('analyses')]);
  const reviews = new Map(rows.filter((r) => r.version === REVIEW_VERSION).map((r) => [r.id, r.data as Review]));
  const analysed: Insight[] = [];
  const pending: GameRecord[] = [];
  for (const record of games.reverse()) if (mine(record)) { const review = reviews.get(record.id); if (review) analysed.push({ record, review }); else pending.push(record); }
  return { analysed, pending };
}

const facts = new Map<string, Facts>();
/** Facts never change once a game is reviewed, so each game is read once per visit. */
export function factsFor({ record, review }: Insight): Facts {
  const key = `${record.id}:${review.depth}`;
  let found = facts.get(key);
  if (!found) {
    const game: DnaGame = {
      id: record.id, playedAt: record.playedAt, you: record.you, input: record, review, category: record.category, initialSeconds: (record.clocks && record.timeControl && parseTimeControl(record.timeControl)?.initial) || null,
      result: record.result === '1/2-1/2' ? 'draw' : (record.result === '1-0') === (record.you === 'w') ? 'win' : 'loss',
    };
    found = factsOf(game);
    facts.set(key, found);
  }
  return found;
}

export const dnaFrom = (list: readonly Insight[]) => dnaOf(list.map(factsFor));
export const accuracyOf = ({ record, review }: Insight) => (record.you === 'w' ? review.white : review.black).accuracy;

export interface MistakeData { fen: string; line: string[]; score: { type: 'cp' | 'mate'; value: number }; played: string; game: string; ply: number; opponent: string }

/** The costliest mistakes of a reviewed game become exercises, scheduled for spaced repetition. */
export async function cardsFromReview(record: GameRecord, review: Review): Promise<number> {
  if (!record.you) return 0;
  const db = await database();
  const opponent = (record.you === 'w' ? record.black : record.white).name;
  const worst = review.moves.filter((m) => m.color === record.you && !m.book && m.before - m.after >= 10 && m.before > 15).sort((a, b) => (b.before - b.after) - (a.before - a.after)).slice(0, 4);
  let made = 0;
  for (const m of worst) {
    const id = `m:${record.id}:${m.ply}`;
    const evaluation = review.evaluations[m.ply - 1]!;
    if (!evaluation.best || await db.get('cards', id)) continue;
    const position = positionBefore(record, m.ply);
    const data: MistakeData = { fen: position, line: [evaluation.best], score: evaluation.score, played: m.uci, game: record.id, ply: m.ply, opponent };
    const card: Card = { id, kind: 'mistake', ref: id, ...newSchedule(Date.now()), data };
    await db.put('cards', card);
    made++;
  }
  if (made) notifyStorage();
  return made;
}
function positionBefore(record: GameRecord, ply: number): string {
  let position = Position.fromFen(record.startFen);
  for (const uci of record.moves.slice(0, ply - 1)) position = position.play(parseUci(position, uci)!);
  return position.toFen();
}
