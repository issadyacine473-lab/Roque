import { PERSONA_RATINGS } from '@roque/chess-engine';
import type { IconName } from '@roque/ui/icons';
import { personaOf, scoreOf, standing } from './standing';
import type { Attempt, GameRecord } from './storage';

/** Monday, midnight, local time. */
export function weekStart(now = new Date()): number { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
export const dayStart = (now = new Date()): number => new Date(now).setHours(0, 0, 0, 0);

export interface History { games: readonly GameRecord[]; attempts: readonly Attempt[]; /** Ids of reviewed games. */ reviewed: ReadonlySet<string> }
export type ChallengeId = 'wins' | 'tactics' | 'endgames' | 'rapid' | 'reviews' | 'rush' | 'upset' | 'dailies' | 'days' | 'rivals';
interface Rule { id: ChallengeId; icon: IconName; href: string; goal: number; /** `h` only holds the running week; `all` is everything before too. */ count: (h: History, all: History) => number }
const distinct = (list: readonly Attempt[], ...kinds: Attempt['kind'][]) => new Set(list.filter((a) => a.solved && kinds.includes(a.kind)).map((a) => `${a.kind}${a.ref}`)).size;
const won = (games: readonly GameRecord[]) => games.filter((g) => scoreOf(g) === 1);

const RULES: Rule[] = [
  { id: 'wins', icon: 'trophy', href: '/play/computer', goal: 3, count: (h) => won(h.games).length },
  { id: 'tactics', icon: 'puzzle', href: '/training/tactics', goal: 25, count: (h) => distinct(h.attempts, 'tactic', 'daily') },
  { id: 'endgames', icon: 'training', href: '/training/endgames', goal: 3, count: (h) => distinct(h.attempts, 'endgame') },
  { id: 'rapid', icon: 'rapid', href: '/play', goal: 3, count: (h) => h.games.filter((g) => g.category === 'rapid' && scoreOf(g) !== null).length },
  { id: 'reviews', icon: 'analysis', href: '/profile/games', goal: 3, count: (h) => h.games.filter((g) => g.you !== null && h.reviewed.has(g.id)).length },
  { id: 'rush', icon: 'blitz', href: '/training/rush', goal: 20, count: (h) => distinct(h.attempts, 'rush') },
  { id: 'upset', icon: 'ranking', href: '/play/computer', goal: 1, count: (h, all) => { const { changes } = standing(all.games); return won(h.games).filter((g) => { const p = personaOf(g), c = changes.get(g.id); return Boolean(p && c && PERSONA_RATINGS[p] && PERSONA_RATINGS[p].elo > c.before); }).length; } },
  { id: 'dailies', icon: 'flame', href: '/training/daily', goal: 4, count: (h) => distinct(h.attempts, 'daily') },
  { id: 'days', icon: 'medal', href: '/training', goal: 5, count: (h) => new Set([...h.games.map((g) => g.playedAt), ...h.attempts.map((a) => a.at)].map((at) => dayStart(new Date(at)))).size },
  { id: 'rivals', icon: 'community', href: '/play/computer', goal: 3, count: (h) => new Set(h.games.filter((g) => scoreOf(g) !== null).flatMap((g) => personaOf(g) ?? [])).size },
];
export interface Challenge { id: ChallengeId; icon: IconName; href: string; value: number; goal: number; done: boolean }

/** Three challenges a week, the same for everyone, met by what you actually do. */
export function weekly(all: History, now = new Date()): { ends: number; list: Challenge[] } {
  const from = weekStart(now), week = Math.round((from - new Date(from).getTimezoneOffset() * 60_000) / 604_800_000);
  const mine: History = { ...all, games: all.games.filter((g) => g.playedAt >= from), attempts: all.attempts.filter((a) => a.at >= from) };
  const ends = new Date(from); ends.setDate(ends.getDate() + 7);
  // Steps of 3 through ten rules: all of them come up, and two weeks in a row share none.
  return { ends: ends.getTime(), list: [0, 1, 2].map((i) => { const rule = RULES[(week * 3 + i) % RULES.length]!; const value = Math.min(rule.goal, rule.count(mine, all)); return { id: rule.id, icon: rule.icon, href: rule.href, goal: rule.goal, value, done: value >= rule.goal }; }) };
}

export interface Goal { id: 'daily' | 'puzzles' | 'game'; value: number; goal: number; done: boolean; href: string }
/** What makes a full day. */
export function today({ games, attempts }: History, now = new Date()): Goal[] {
  const from = dayStart(now), tries = attempts.filter((a) => a.at >= from);
  const goals: Omit<Goal, 'done'>[] = [
    { id: 'daily', value: tries.some((a) => a.kind === 'daily') ? 1 : 0, goal: 1, href: '/training/daily' },
    { id: 'puzzles', value: Math.min(5, distinct(tries, 'tactic', 'rush')), goal: 5, href: '/training/tactics' },
    { id: 'game', value: games.some((g) => g.playedAt >= from && scoreOf(g) !== null) ? 1 : 0, goal: 1, href: '/play' },
  ];
  return goals.map((g) => ({ ...g, done: g.value >= g.goal }));
}

export interface Step { id: 'game' | 'puzzle' | 'rival' | 'review' | 'board'; done: boolean; href: string }
/** First steps: what stands in for statistics until there are some. */
export function firstSteps({ games, attempts, reviewed }: History, customised: boolean): Step[] {
  return [
    { id: 'puzzle', done: attempts.some((a) => a.solved && ['tactic', 'daily', 'rush'].includes(a.kind)), href: '/training/daily' },
    { id: 'game', done: games.some((g) => scoreOf(g) !== null), href: '/play' },
    { id: 'rival', done: won(games).some((g) => personaOf(g)), href: '/play/computer' },
    { id: 'review', done: reviewed.size > 0, href: '/analysis' },
    { id: 'board', done: customised, href: '/settings#board' },
  ];
}
