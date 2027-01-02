import { describe, expect, it } from 'vitest';
import { assignColors, compatible, pair, tolerance, type Seek } from '../src/index.ts';

const seek = (userId: string, rating: number, extra: Partial<Seek> = {}, setup: Partial<Seek['setup']> = {}): Seek => ({
  id: userId, userId, rating, deviation: 60, since: 0, avoid: new Set(),
  setup: { timeControl: '3+0', variant: 'standard', rated: true, color: 'random', ...setup }, ...extra,
});

describe('matchmaking', () => {
  it('widens with time, and stops widening', () => {
    const s = seek('a', 1500);
    expect(tolerance(s, 0)).toBe(75);
    expect(tolerance(s, 10_000)).toBe(325);
    expect(tolerance(s, 1e9)).toBe(600);
    expect(compatible(seek('a', 1500), seek('b', 1700), 0)).toBe(false);
    expect(compatible(seek('a', 1500), seek('b', 1700), 6000)).toBe(true);
    expect(compatible(seek('a', 800), seek('b', 2400), 1e9)).toBe(false);
  });
  it('never pairs across settings, blocks or with oneself', () => {
    expect(compatible(seek('a', 1500), seek('a', 1500), 0)).toBe(false);
    expect(compatible(seek('a', 1500), seek('b', 1500, {}, { rated: false }), 0)).toBe(false);
    expect(compatible(seek('a', 1500), seek('b', 1500, {}, { variant: 'chess960' }), 0)).toBe(false);
    expect(compatible(seek('a', 1500, { avoid: new Set(['b']) }), seek('b', 1500), 0)).toBe(false);
    expect(compatible(seek('a', 1500, {}, { color: 'white' }), seek('b', 1500, {}, { color: 'white' }), 0)).toBe(false);
  });
  it('prefers the closest rating and uses everyone once', () => {
    const pairs = pair([seek('a', 1500), seek('b', 1560), seek('c', 1505), seek('d', 1550)], 0).map(([x, y]) => [x.userId, y.userId].sort().join());
    expect(pairs.sort()).toEqual(['a,c', 'b,d']);
  });
  it('varies opponents when it can', () => {
    const pairs = pair([seek('a', 1500, { recent: ['b'] }), seek('b', 1500, { recent: ['a'] }), seek('c', 1540)], 0);
    expect([pairs[0]![0].userId, pairs[0]![1].userId]).toContain('c');
  });
  it('balances colours', () => {
    const [a, b] = [seek('a', 1500), seek('b', 1500)];
    expect(assignColors(a, b, (u) => (u === 'a' ? 3 : 0)).white.userId).toBe('b');
    expect(assignColors(a, seek('b', 1500, {}, { color: 'white' }), () => 0).white.userId).toBe('b');
  });
});
