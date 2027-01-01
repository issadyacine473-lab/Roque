/**
 * Plays the opponents against each other and against Stockfish capped on its
 * own Elo scale, then fits a rating per opponent by maximum likelihood.
 *   pnpm exec tsx scripts/calibrate-opponents.ts [gamesPerPairing] [parallel] [--architect] [--dry]
 * Writes packages/chess-engine/src/calibration.json.
 */
import { writeFileSync } from 'node:fs';
import { Game, parseUci, toUci } from '../packages/chess-core/src/index.ts';
import { PERSONAS, PERSONA_ORDER, reply, toCentipawns, type Engine, type PersonaId } from '../packages/chess-engine/src/index.ts';
import { createNodeEngine } from '../packages/chess-engine/src/node.ts';

const rounds = Number(process.argv[2] ?? 12);
const parallel = Number(process.argv[3] ?? 3);
const ANCHORS = [1320, 1500, 1700, 1900, 2100, 2300, 2600];
type Player = PersonaId | `sf${number}`;
const anchorElo = (p: Player) => (p.startsWith('sf') ? Number(p.slice(2)) : null);

async function move(engine: Engine, game: Game, player: Player) {
  const elo = anchorElo(player);
  if (elo === null) return (await reply(engine, game, PERSONAS[player as PersonaId])).move;
  const moves = game.history.map((h) => toUci(h.move, game.chess960));
  const { best } = await engine.search({ fen: game.startFen, moves, nodes: 25_000, elo, chess960: game.chess960 }).result;
  return parseUci(game.position, best!)!;
}

async function playOne(engine: Engine, white: Player, black: Player, opening: string[]): Promise<number> {
  const game = new Game();
  for (const uci of opening) game.play(parseUci(game.position, uci)!);
  while (!game.outcome && game.ply < 180) {
    game.play(await move(engine, game, game.turn === 'w' ? white : black));
    if (game.claimableDraw()) game.claimDraw();
  }
  if (game.outcome) return game.outcome.winner === 'w' ? 1 : game.outcome.winner === 'b' ? 0 : 0.5;
  const verdict = await engine.search({ fen: game.position.toFen(), nodes: 100_000 }).result;
  const cp = toCentipawns(verdict.lines[0]!.score) * (game.turn === 'w' ? 1 : -1);
  return cp > 400 ? 1 : cp < -400 ? 0 : 0.5;
}

/* Balanced two-move openings, so that pairings are not one game repeated. */
const OPENINGS = ['e2e4 e7e5', 'd2d4 d7d5', 'c2c4 e7e5', 'e2e4 c7c5', 'd2d4 g8f6', 'g1f3 d7d5', 'e2e4 e7e6', 'e2e4 c7c6', 'c2c4 c7c5', 'd2d4 e7e6', 'e2e4 d7d6', 'b1c3 d7d5', ''].map((l) => l.split(' ').filter(Boolean));

const personas = PERSONA_ORDER.filter((p) => p !== 'architect');
const pairings: [Player, Player][] = [];
personas.forEach((a, i) => {
  for (const b of personas.slice(i + 1, i + 4)) pairings.push([a, b]);
  for (const elo of ANCHORS.slice(Math.max(0, i - 3), i + 2)) pairings.push([a, `sf${elo}`]);
});
// Slow, and only needed to confirm that the last opponent is out of reach.
const summit = process.argv.includes('--architect');
if (summit) pairings.push(['architect', 'sf2800'], ['architect', 'sofia']);

const jobs = pairings.flatMap(([a, b]) => Array.from({ length: a === 'architect' ? 4 : rounds }, (_, i) => ({ white: i % 2 ? b : a, black: i % 2 ? a : b, opening: OPENINGS[i % OPENINGS.length]! })));
const results: { white: Player; black: Player; score: number }[] = [];
await Promise.all(Array.from({ length: parallel }, async () => {
  const engine = createNodeEngine();
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    results.push({ white: job.white, black: job.black, score: await playOne(engine, job.white, job.black, job.opening) });
    if (results.length % 25 === 0) console.log(`${results.length} played, ${jobs.length} left`);
  }
  engine.close();
}));

const rating = new Map<Player, number>();
for (const r of results) for (const p of [r.white, r.black]) rating.set(p, anchorElo(p) ?? 1600);
const expected = (a: Player, b: Player) => 1 / (1 + 10 ** ((rating.get(b)! - rating.get(a)!) / 400));
for (let step = 0; step < 4000; step++) for (const p of rating.keys()) {
  if (anchorElo(p) !== null) continue;
  let gradient = 0, curvature = 1e-4;
  for (const r of results) {
    if (r.white !== p && r.black !== p) continue;
    const foe = r.white === p ? r.black : r.white;
    const e = expected(p, foe);
    gradient += (r.white === p ? r.score : 1 - r.score) - e;
    curvature += e * (1 - e);
  }
  rating.set(p, rating.get(p)! + Math.max(-20, Math.min(20, (gradient / curvature) * (400 / Math.LN10) * 0.3)));
}
const report = Object.fromEntries(PERSONA_ORDER.filter((p) => summit || p !== 'architect').map((p) => {
  const own = results.filter((r) => r.white === p || r.black === p);
  const information = own.reduce((sum, r) => { const e = expected(r.white, r.black); return sum + e * (1 - e); }, 0);
  const points = own.reduce((sum, r) => sum + (r.white === p ? r.score : 1 - r.score), 0);
  return [p, { elo: Math.round(rating.get(p)! / 10) * 10, margin: Math.round((1.96 * 400) / Math.LN10 / Math.sqrt(Math.max(information, 1e-6)) / 10) * 10, games: own.length, points }];
}));
console.table(report);
if (!process.argv.includes('--dry')) writeFileSync(new URL('../packages/chess-engine/src/calibration.json', import.meta.url), `${JSON.stringify({ scale: 'Stockfish 19 UCI_Elo, 25k nodes per move', rounds, opponents: report }, null, 2)}\n`);
process.exit(0);
