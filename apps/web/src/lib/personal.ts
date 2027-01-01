import { PERSONA_ORDER } from '@roque/chess-engine';
import type { IconName } from '@roque/ui/icons';
import { accuracyOf, insights } from './insights';
import { database, type Attempt, type GameRecord } from './storage';
import { standing, type Standing } from './standing';
import { progress, type Progress } from './training';

export type MedalId = 'streak' | 'puzzles' | 'rush' | 'opponents' | 'wins' | 'lessons' | 'endgames' | 'history' | 'analyst' | 'accuracy' | 'brilliant';
export const MEDALS: { id: MedalId; icon: IconName; steps: number[] }[] = [
  { id: 'streak', icon: 'flame', steps: [3, 7, 30] }, { id: 'puzzles', icon: 'puzzle', steps: [25, 100, 500] }, { id: 'rush', icon: 'blitz', steps: [10, 20, 30] },
  { id: 'opponents', icon: 'ranking', steps: [1, 4, 8] }, { id: 'wins', icon: 'trophy', steps: [5, 25, 100] }, { id: 'lessons', icon: 'openings', steps: [5, 12, 18] },
  { id: 'endgames', icon: 'training', steps: [3, 8, 13] }, { id: 'history', icon: 'classical', steps: [1, 4, 8] }, { id: 'analyst', icon: 'analysis', steps: [1, 10, 50] },
  { id: 'accuracy', icon: 'medal', steps: [85, 90, 95] }, { id: 'brilliant', icon: 'coach', steps: [1, 5, 20] },
];
export interface Medal { id: MedalId; icon: IconName; value: number; /** Steps reached, 0 to 3. */ level: number; next: number | null }

export interface Personal {
  progress: Progress;
  games: GameRecord[];
  medals: Medal[];
  /** Seconds of play and training per local day, keyed by `dayStart`. */
  time: Map<number, number>;
  averageAccuracy: number | null;
  analysed: number;
  standing: Standing;
  /** Your accuracy in each reviewed game, by game id. */
  accuracy: Map<string, number>;
  /** Everything challenges and goals are measured on. */
  history: { games: GameRecord[]; attempts: Attempt[]; reviewed: Set<string> };
  /** First game or exercise on this device. */
  since: number | null;
}
const dayStart = (at: number) => new Date(at).setHours(0, 0, 0, 0);

/** Everything the personal pages show, computed from what is stored on this device. */
export async function personal(): Promise<Personal> {
  const db = await database();
  const [stats, games, { analysed }, reviews] = await Promise.all([progress(), db.getAllFromIndex('games', 'playedAt'), insights(), db.getAllKeys('analyses')]);
  games.reverse();
  const own = games.filter((g) => g.you !== null && g.result !== '*');
  const won = own.filter((g) => (g.result === '1-0') === (g.you === 'w') && g.result !== '1/2-1/2');
  const beaten = new Set(won.map((g) => (g.you === 'w' ? g.black : g.white).persona).filter((p) => p && PERSONA_ORDER.includes(p as never)));
  const refs = (kind: Attempt['kind']) => new Set(stats.attempts.filter((a) => a.kind === kind && a.solved).map((a) => a.ref)).size;
  const accuracies = analysed.flatMap((i) => { const v = accuracyOf(i); return v === null ? [] : [v]; });
  const long = analysed.filter((i) => i.record.moves.length >= 40).flatMap((i) => { const v = accuracyOf(i); return v === null ? [] : [v]; });
  const values: Record<MedalId, number> = {
    streak: bestStreak(stats.attempts.map((a) => a.at).concat(own.map((g) => g.playedAt))), puzzles: refs('tactic') + refs('rush'), rush: Math.max(0, ...Object.values(stats.best)), opponents: beaten.size, wins: won.length,
    lessons: refs('lesson'), endgames: refs('endgame'), history: refs('history'), analyst: analysed.length, accuracy: long.length ? Math.floor(Math.max(...long)) : 0,
    brilliant: analysed.reduce((n, i) => n + (i.record.you === 'w' ? i.review.white : i.review.black).counts.brilliant, 0),
  };
  const time = new Map<number, number>();
  const add = (at: number, seconds: number | undefined) => { if (seconds) { const day = dayStart(at); time.set(day, (time.get(day) ?? 0) + seconds); } };
  for (const g of games) add(g.playedAt, g.seconds);
  for (const a of stats.attempts) add(a.at, Math.min(a.seconds, 600));
  const first = Math.min(games.at(-1)?.playedAt ?? Infinity, ...stats.attempts.slice(0, 1).map((a) => a.at));
  return {
    standing: standing(games), since: Number.isFinite(first) ? first : null,
    accuracy: new Map(analysed.flatMap((i) => { const v = accuracyOf(i); return v === null ? [] : [[i.record.id, v] as const]; })),
    history: { games, attempts: stats.attempts, reviewed: new Set(reviews.map(String)) },
    progress: stats, games, time, analysed: analysed.length, averageAccuracy: accuracies.length ? accuracies.reduce((a, b) => a + b, 0) / accuracies.length : null,
    medals: MEDALS.map(({ id, icon, steps }) => { const level = steps.filter((s) => values[id] >= s).length; return { id, icon, value: values[id], level, next: steps[level] ?? null }; }),
  };
}
function bestStreak(times: number[]): number {
  const days = [...new Set(times.map(dayStart))].sort((a, b) => a - b);
  let best = 0, run = 0, before = 0;
  for (const day of days) { run = before && Math.round((day - before) / 86_400_000) === 1 ? run + 1 : 1; best = Math.max(best, run); before = day; }
  return best;
}

/** Totals for the running week or month, day by day, with the previous period for comparison. */
export function playTime(time: Personal['time'], period: 'week' | 'month', now = new Date()): { days: { at: number; seconds: number }[]; total: number; previous: number } {
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  if (period === 'week') start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); else start.setDate(1);
  const length = period === 'week' ? 7 : new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  const day = (offset: number) => { const d = new Date(start); d.setDate(d.getDate() + offset); return d.getTime(); };
  const days = Array.from({ length }, (_, i) => ({ at: day(i), seconds: time.get(day(i)) ?? 0 }));
  const before = new Date(start); if (period === 'week') before.setDate(before.getDate() - 7); else before.setMonth(before.getMonth() - 1);
  let previous = 0;
  for (const [at, seconds] of time) if (at >= before.getTime() && at < start.getTime()) previous += seconds;
  return { days, total: days.reduce((a, d) => a + d.seconds, 0), previous };
}
