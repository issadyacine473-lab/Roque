import { describe, expect, it } from 'vitest';
import { firstSteps, today, weekly, weekStart } from '../src/lib/challenges';
import { PLACEMENT, records, rivalry, settled, standing, tally, tierOf } from '../src/lib/standing';
import type { Attempt, GameRecord } from '../src/lib/storage';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const NOW = new Date(2027, 0, 6, 15).getTime();
let n = 0;
const game = (patch: Partial<GameRecord> = {}, persona = 'viktor'): GameRecord => ({ id: `g${++n}`, source: 'computer', playedAt: NOW - 3_600_000 + n, startFen: START, chess960: false, moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'], timeControl: '10+0', category: 'rapid', rated: false, white: { name: 'Toi' }, black: { name: persona, persona }, you: 'w', result: '1-0', reason: 'checkmate', ...patch } as GameRecord);
const attempt = (patch: Partial<Attempt>): Attempt => ({ kind: 'tactic', ref: `p${++n}`, solved: true, seconds: 5, at: NOW - 1000, ...patch } as Attempt);

describe('standing', () => {
  it('counts only clocked, standard games against a measured opponent', () => {
    const s = standing([game(), game({ category: null, timeControl: null }), game({ chess960: true }), game({ startFen: '8/8/8/3k4/8/8/8/KQ6 w - - 0 1' }), game({}, 'architect'), game({ source: 'local' }), game({ result: '*' })]);
    expect(s.ladders.rapid!.games).toBe(1);
    expect(s.changes.size).toBe(1);
    expect(s.ladders.blitz).toBeNull();
  });
  it('rises with a win, falls with a loss, and reads your colour', () => {
    expect(standing([game()]).ladders.rapid!.value).toBeGreaterThan(1200);
    expect(standing([game({ result: '0-1' }, 'arthur')]).ladders.rapid!.value).toBeLessThan(1200);
    expect(standing([game({ result: '0-1', you: 'b', white: { name: 'Viktor', persona: 'viktor' }, black: { name: 'Toi' } })]).ladders.rapid!.value).toBeGreaterThan(1200);
  });
  it('marks placement games, and leaves them out of the peak and the graph', () => {
    const list = Array.from({ length: 8 }, (_, i) => game({ result: i < 1 ? '1-0' : '0-1' })), s = standing(list), l = s.ladders.rapid!;
    expect(list.map((g) => s.changes.get(g.id)!.placing)).toEqual([true, true, true, true, true, false, false, false]);
    expect(settled(l)).toHaveLength(8 - PLACEMENT + 1);
    expect(l.peak).toBe(Math.max(...settled(l).map((p) => p.value)));
  });
  it('gives tiers by threshold', () => {
    expect(tierOf(999).id).toBe('slate'); expect(tierOf(1000).id).toBe('basalt'); expect(tierOf(2400)).toMatchObject({ id: 'obsidian', next: null, progress: 1 });
  });
  it('sums results, rivalries and records', () => {
    const list = [game(), game({ result: '1/2-1/2' }), game({ result: '0-1' }, 'arthur')];
    expect(tally(list)).toEqual({ wins: 1, draws: 1, losses: 1, games: 3 });
    expect(rivalry(list, 'viktor')).toMatchObject({ wins: 1, draws: 1, losses: 0, quickest: 2 });
    expect(records(list)).toMatchObject({ bestStreak: 1, strongest: 'viktor' });
  });
});

describe('challenges', () => {
  const now = new Date(NOW);
  it('offers three a week, all different, the same all week long', () => {
    for (let w = 0; w < 12; w++) { const at = (d: number) => weekly({ games: [], attempts: [], reviewed: new Set() }, new Date(weekStart(now) + (w * 7 + d) * 86_400_000 + 43_200_000)).list.map((c) => c.id); expect(new Set(at(0)).size).toBe(3); expect(at(6)).toEqual(at(0)); }
  });
  it('only counts the running week', () => {
    const old = weekStart(now) - 1000, none = weekly({ games: [game({ playedAt: old })], attempts: [attempt({ at: old, kind: 'endgame' }), attempt({ at: old })], reviewed: new Set() }, now);
    expect(none.list.every((c) => c.value === 0)).toBe(true);
  });
  it('closes the day with the puzzle, five problems and a game', () => {
    const attempts = [attempt({ kind: 'daily' }), ...Array.from({ length: 5 }, () => attempt({}))];
    expect(today({ games: [game()], attempts, reviewed: new Set() }, now).every((g) => g.done)).toBe(true);
    expect(today({ games: [], attempts: [], reviewed: new Set() }, now).some((g) => g.done)).toBe(false);
  });
  it('starts a new player with nothing done', () => expect(firstSteps({ games: [], attempts: [], reviewed: new Set() }, false).some((s) => s.done)).toBe(false));
});
