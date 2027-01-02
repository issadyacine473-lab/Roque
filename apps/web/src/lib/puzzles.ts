export interface Puzzle {
  id: string;
  /** Position before `lead`, or the position to solve when there is none. */
  fen: string;
  lead?: string;
  /** The solver's move first, then alternating. */
  line: string[];
  rating: number;
  themes: string[];
}
interface Index { step: number; themes: string[]; buckets: { from: number; count: number }[] }

const cached = <T>(load: () => Promise<T>) => { let value: Promise<T> | null = null; return () => (value ??= load().catch((e: unknown) => { value = null; throw e; })); };
const json = async (path: string) => { const r = await fetch(path); if (!r.ok) throw new Error(path); return r.json() as Promise<unknown>; };
export const puzzleIndex = cached(async () => (await json('/data/puzzles/index.json')) as Index);

const buckets = new Map<number, () => Promise<Puzzle[]>>();
export function bucket(from: number): Promise<Puzzle[]> {
  let load = buckets.get(from);
  if (!load) {
    load = cached(async () => {
      const [index, rows] = await Promise.all([puzzleIndex(), json(`/data/puzzles/${from}.json`)]);
      return (rows as [string, string, string, number, number[]][]).map(([id, fen, moves, rating, themes]) => { const [lead, ...line] = moves.split(' '); return { id, fen, lead, line, rating, themes: themes.map((t) => index.themes[t]!) }; });
    });
    buckets.set(from, load);
  }
  return load();
}

/** A puzzle near `rating`, with `theme` when asked for; the search widens until something unseen turns up. */
export async function pickPuzzle({ rating, theme, seen, random = Math.random }: { rating: number; theme?: string | null; seen: ReadonlySet<string>; random?: () => number }): Promise<Puzzle | null> {
  const { buckets: list, step } = await puzzleIndex();
  const order = [...list].sort((a, b) => Math.abs(a.from + step / 2 - rating) - Math.abs(b.from + step / 2 - rating));
  let fallback: Puzzle | null = null;
  for (const { from } of order) {
    const pool = (await bucket(from)).filter((p) => !theme || p.themes.includes(theme));
    const fresh = pool.filter((p) => !seen.has(p.id));
    const near = fresh.filter((p) => Math.abs(p.rating - rating) < 100);
    const from_ = near.length ? near : fresh;
    if (from_.length) return from_[Math.floor(random() * from_.length)]!;
    fallback ??= pool[Math.floor(random() * pool.length)] ?? null;
  }
  return fallback;
}

/** The same puzzle for everyone on a given calendar day, by local date. */
export async function dailyPuzzle(date = new Date()): Promise<Puzzle> {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  const from = [1200, 1400, 1400, 1600, 1600, 1800, 1200][day % 7]!;
  const pool = await bucket(from);
  return pool[(day * 7919) % pool.length]!;
}
export const dayKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export async function findPuzzle(id: string, rating: number): Promise<Puzzle | null> {
  const { buckets: list, step } = await puzzleIndex();
  const home = list.find((b) => rating >= b.from && rating < b.from + step);
  for (const b of home ? [home, ...list] : list) { const found = (await bucket(b.from)).find((p) => p.id === id); if (found) return found; }
  return null;
}
