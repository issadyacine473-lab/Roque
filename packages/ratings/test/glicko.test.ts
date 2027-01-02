import { describe, expect, it } from 'vitest';
import { decay, DEFAULT_RATING, isProvisional, settle, update, winExpectancy } from '../src/index.ts';

describe('Glicko-2', () => {
  it("reproduces Glickman's worked example", () => {
    const next = update({ rating: 1500, deviation: 200, volatility: 0.06 }, [
      { rating: 1400, deviation: 30, score: 1 }, { rating: 1550, deviation: 100, score: 0 }, { rating: 1700, deviation: 300, score: 0 },
    ]);
    expect(next.rating).toBeCloseTo(1464.06, 1);
    expect(next.deviation).toBeCloseTo(151.52, 1);
    expect(next.volatility).toBeCloseTo(0.05999, 4);
  });
  it('is symmetric between equals, and quiet on an expected draw', () => {
    const [a, b] = settle(DEFAULT_RATING, DEFAULT_RATING, 1);
    expect(a.rating - 1500).toBeCloseTo(1500 - b.rating, 6);
    expect(settle(DEFAULT_RATING, DEFAULT_RATING, 0.5)[0].rating).toBeCloseTo(1500, 6);
  });
  it('recovers the strength gap in simulation', () => {
    let seed = 42;
    const random = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
    let strong = { ...DEFAULT_RATING };
    let weak = { ...DEFAULT_RATING };
    const truth = 1 / (1 + 10 ** (-200 / 400));
    let gap = 0;
    for (let i = 0; i < 1200; i++) {
      [strong, weak] = settle(strong, weak, random() < truth ? 1 : 0);
      if (i >= 400) gap += (strong.rating - weak.rating) / 800;
    }
    expect(gap).toBeGreaterThan(160);
    expect(gap).toBeLessThan(240);
    expect(isProvisional(strong)).toBe(false);
  });
  it('widens with inactivity, up to the cap', () => {
    const settled = { rating: 1800, deviation: 60, volatility: 0.06 };
    expect(decay(settled, 365).deviation).toBeGreaterThan(100);
    expect(decay(settled, 365 * 100).deviation).toBe(350);
    expect(decay(settled, 0).deviation).toBeCloseTo(60, 6);
  });
  it('expectancy', () => expect(winExpectancy({ rating: 1900, deviation: 50, volatility: 0.06 }, { rating: 1500, deviation: 50, volatility: 0.06 })).toBeGreaterThan(0.88));
});
