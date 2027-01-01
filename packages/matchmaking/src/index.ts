import type { GameSetup } from '@roque/shared';

export interface Seek {
  id: string;
  userId: string;
  setup: GameSetup;
  rating: number;
  deviation: number;
  /** ms timestamp of entry in the queue. */
  since: number;
  /** Users this seeker must not meet: blocks in either direction. */
  avoid: ReadonlySet<string>;
  /** Most recent opponents, newest first; used to vary pairings. */
  recent?: readonly string[];
}

/** Half-width of the accepted rating range: starts at 75, +25 per second, up to 600. */
export function tolerance(seek: Seek, now: number): number {
  const seconds = Math.max(0, now - seek.since) / 1000;
  const uncertain = Math.max(0, seek.deviation - 80) * 0.75;
  return Math.min(600, 75 + uncertain + seconds * 25);
}

const colorsAgree = (a: Seek, b: Seek) => a.setup.color === 'random' || b.setup.color === 'random' || a.setup.color !== b.setup.color;

export function compatible(a: Seek, b: Seek, now: number): boolean {
  if (a.userId === b.userId || a.avoid.has(b.userId) || b.avoid.has(a.userId)) return false;
  if (a.setup.timeControl !== b.setup.timeControl || a.setup.variant !== b.setup.variant || a.setup.rated !== b.setup.rated) return false;
  if (!colorsAgree(a, b)) return false;
  // Casual games are found on speed first: the range only matters when rated.
  const gap = Math.abs(a.rating - b.rating);
  const scale = a.setup.rated ? 1 : 2;
  return gap <= Math.min(tolerance(a, now), tolerance(b, now)) * scale;
}

/** Lower is better: rating gap, a nudge for waiting, a cost for an immediate rematch. */
function cost(a: Seek, b: Seek, now: number): number {
  const waited = (now - Math.min(a.since, b.since)) / 1000;
  const repeat = a.recent?.[0] === b.userId || b.recent?.[0] === a.userId ? 120 : 0;
  return Math.abs(a.rating - b.rating) + repeat - waited * 4;
}

/** Greedy best-first pairing. Each seek appears in at most one pair. */
export function pair(seeks: readonly Seek[], now: number): [Seek, Seek][] {
  const candidates: { a: Seek; b: Seek; cost: number }[] = [];
  for (let i = 0; i < seeks.length; i++) for (let j = i + 1; j < seeks.length; j++) {
    if (compatible(seeks[i]!, seeks[j]!, now)) candidates.push({ a: seeks[i]!, b: seeks[j]!, cost: cost(seeks[i]!, seeks[j]!, now) });
  }
  candidates.sort((x, y) => x.cost - y.cost);
  const taken = new Set<string>();
  const out: [Seek, Seek][] = [];
  for (const { a, b } of candidates) {
    if (taken.has(a.userId) || taken.has(b.userId)) continue;
    taken.add(a.userId).add(b.userId);
    out.push([a, b]);
  }
  return out;
}

/** Honours preferences, then balances: whoever had white less often gets it. */
export function assignColors(a: Seek, b: Seek, whiteBias: (userId: string) => number, coin: () => number = Math.random): { white: Seek; black: Seek } {
  if (a.setup.color === 'white' || b.setup.color === 'black') return { white: a, black: b };
  if (a.setup.color === 'black' || b.setup.color === 'white') return { white: b, black: a };
  const diff = whiteBias(a.userId) - whiteBias(b.userId);
  const aWhite = diff === 0 ? coin() < 0.5 : diff < 0;
  return aWhite ? { white: a, black: b } : { white: b, black: a };
}
