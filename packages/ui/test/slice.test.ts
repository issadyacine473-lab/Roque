import { describe, expect, it } from 'vitest';
// @ts-expect-error plain script, no types
import { slice } from '../brand/slice.mjs';

const cut = slice as (d: string, slope: number, at: number, side: -1 | 1) => string;
/** Signed area by sampling lines and arcs of the path that `slice` writes. */
function area(d: string): number {
  let sum = 0, at = [0, 0], start = at;
  const go = (to: number[]) => { sum += (at[0]! * to[1]! - to[0]! * at[1]!) / 2; at = to; };
  for (const [, op, args] of d.matchAll(/([MLAZ])([^MLAZ]*)/g)) {
    const n = args!.trim().split(' ').map(Number);
    if (op === 'M') at = start = n;
    else if (op === 'L') go(n);
    else if (op === 'Z') go(start);
    else {
      const [r, , , large, sweep, x, y] = n as [number, number, number, number, number, number, number];
      const angle = 2 * Math.asin(Math.min(1, Math.hypot(x - at[0]!, y - at[1]!) / 2 / r)), turn = large ? 2 * Math.PI - angle : angle;
      sum += ((r * r) / 2) * (turn - Math.sin(turn)) * (sweep ? 1 : -1);
      go([x, y]);
    }
  }
  return Math.abs(sum);
}

describe('slice', () => {
  const square = 'M0 0H10V10H0Z', ring = 'M0 10a10 10 0 1 1 20 0a10 10 0 1 1 -20 0ZM5 10a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z';
  it('parts a square', () => {
    expect(area(cut(square, 0, 4, -1))).toBeCloseTo(40, 1);
    expect(area(cut(square, 0, 4, 1))).toBeCloseTo(60, 1);
  });
  it.each([[0, 10], [0.3, 14], [0.72, 20], [0, 3]])('loses nothing of a ring cut at slope %f', (slope, at) => {
    expect(area(cut(ring, slope, at, -1)) + area(cut(ring, slope, at, 1))).toBeCloseTo(75 * Math.PI, 0);
  });
  it('leaves alone what the cut misses', () => {
    expect(area(cut(ring, 0, 30, -1))).toBeCloseTo(75 * Math.PI, 1);
    expect(cut(ring, 0, 30, 1)).toBe('');
  });
});
