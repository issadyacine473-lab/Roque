/**
 * Turns the raw CC0 tables into the compact files the app downloads.
 *   pnpm tsx scripts/build-data.ts <folder with a.tsv..e.tsv and puzzle.csv.zst>
 * Sources: github.com/lichess-org/chess-openings, database.lichess.org (both CC0).
 * A partial puzzle file is fine: reading stops where the data does.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { zstdDecompressSync } from 'node:zlib';
import { parsePgn, parseUci, mainline, Position, type Move } from '../packages/chess-core/src/index.ts';

const raw = process.argv[2];
if (!raw) throw new Error('usage: build-data.ts <raw folder>');
const out = new URL('../apps/web/public/data/', import.meta.url).pathname;
mkdirSync(`${out}puzzles`, { recursive: true });

/* Openings: [eco, name, uci moves]. Shorter lines first, so a parent always precedes its children. */
const openings = ['a', 'b', 'c', 'd', 'e'].flatMap((letter) =>
  readFileSync(`${raw}/${letter}.tsv`, 'utf8').trim().split('\n').slice(1).map((line) => {
    const [eco, name, pgn] = line.split('\t') as [string, string, string];
    return [eco, name, mainline(parsePgn(pgn).root).map((n) => n.uci).join(' ')] as const;
  }),
).sort((a, b) => a[2].length - b[2].length || a[2].localeCompare(b[2]));
writeFileSync(`${out}openings.json`, JSON.stringify(openings));
console.log(`${openings.length} openings`);

/* Puzzles: the first move is the opponent's, as in the source. */
const THEMES = ['mateIn1', 'mateIn2', 'mateIn3', 'fork', 'pin', 'skewer', 'discoveredAttack', 'doubleCheck', 'sacrifice', 'deflection', 'attraction', 'interference', 'intermezzo', 'clearance', 'hangingPiece', 'trappedPiece', 'backRankMate', 'smotheredMate', 'promotion', 'underPromotion', 'enPassant', 'zugzwang', 'quietMove', 'defensiveMove', 'kingsideAttack', 'queensideAttack', 'advancedPawn', 'attackingF2F7', 'capturingDefender', 'xRayAttack', 'exposedKing', 'opening', 'middlegame', 'endgame', 'rookEndgame', 'pawnEndgame', 'queenEndgame', 'bishopEndgame', 'knightEndgame', 'long', 'short', 'veryLong'];
const TACTICAL = new Set(THEMES.slice(0, 31));
const BUCKET = 200;
const PER_BUCKET = 420;
const PER_THEME = 40;
type Row = [id: string, fen: string, moves: string, rating: number, themes: number[]];
const buckets = new Map<number, Row[]>();
const perTheme = new Map<string, number>();
/** The archive is a series of independent frames; whole ones are usable even when the download was partial. */
function* rows(): Generator<string> {
  const archive = readFileSync(`${raw}/puzzle.csv.zst`);
  const starts: number[] = [];
  for (let at = archive.indexOf(MAGIC); at !== -1; at = archive.indexOf(MAGIC, at + 4)) starts.push(at);
  let tail = '';
  for (const [i, start] of starts.entries()) {
    let text: string;
    try { text = zstdDecompressSync(archive.subarray(start, starts[i + 1] ?? archive.length)).toString(); } catch { return; }
    const lines = (tail + text).split('\n');
    tail = lines.pop()!;
    yield* lines;
  }
}
const MAGIC = Buffer.from([0x28, 0xb5, 0x2f, 0xfd]);
let seen = 0;
const legal = (fen: string, moves: string[]): boolean => {
  let p = Position.tryFen(fen);
  for (const uci of moves) { const m: Move | null = p && parseUci(p, uci); if (!m) return false; p = p!.play(m); }
  return true;
};
for (const line of rows()) {
  const [id, fen, moves, rating, deviation, popularity, plays, themes] = line.split(',');
  if (!themes || id === 'PuzzleId' || Number(deviation) > 90 || Number(popularity) < 92 || Number(plays) < 800) continue;
  seen++;
  const r = Number(rating);
  const key = Math.max(600, Math.min(2600, Math.floor(r / BUCKET) * BUCKET));
  const list = buckets.get(key) ?? [];
  if (list.length >= PER_BUCKET) continue;
  const named = themes.split(' ').filter((t) => THEMES.includes(t));
  const main = named.filter((t) => TACTICAL.has(t));
  if (!main.length || main.every((t) => (perTheme.get(key + t) ?? 0) >= PER_THEME)) continue;
  if (!legal(fen!, moves!.split(' '))) { console.warn('illegal', id); continue; }
  for (const t of main) perTheme.set(key + t, (perTheme.get(key + t) ?? 0) + 1);
  list.push([id!, fen!, moves!, r, named.map((t) => THEMES.indexOf(t))]);
  buckets.set(key, list);
}
const index = [...buckets].sort((a, b) => a[0] - b[0]).map(([from, list]) => { writeFileSync(`${out}puzzles/${from}.json`, JSON.stringify(list)); return { from, count: list.length }; });
writeFileSync(`${out}puzzles/index.json`, JSON.stringify({ step: BUCKET, themes: THEMES, buckets: index }));
console.log(`${seen} candidates`, index.map((b) => `${b.from}:${b.count}`).join(' '));
