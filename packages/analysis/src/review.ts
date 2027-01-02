import { Game, type Color, type Position } from '@roque/chess-core';
import { toCentipawns, winPercent, flip, type Engine, type Score, type Search } from '@roque/chess-engine';
import { classify, gameAccuracy, moveAccuracy, QUALITIES, type Quality } from './classify.ts';
import { explain, ideasOf, type Explanation } from './motifs.ts';
import { phasesOf, type Phase } from './phases.ts';

/** Bump when stored analyses should be recomputed. */
export const REVIEW_VERSION = 1;

export interface GameInput { startFen: string; chess960: boolean; moves: readonly string[]; clocks?: readonly number[]; /** Plies known to opening theory. */ book?: number }

export interface Evaluated { /** From White's side. */ score: Score; best: string | null; line: string[]; second: Score | null; depth: number }

export interface ReviewedMove {
  ply: number;
  uci: string;
  san: string;
  color: Color;
  quality: Quality;
  book: boolean;
  /** Mover's expected score in percent. */
  before: number;
  after: number;
  accuracy: number;
  /** Centipawns given up, capped at 1000. */
  loss: number;
  phase: Phase;
  forced: boolean;
  critical: boolean;
  ideas: { fork: boolean; pin: boolean; sacrifice: number };
  explanation: Explanation | null;
  seconds: number | null;
}

export interface SideReview {
  accuracy: number | null;
  acpl: number | null;
  counts: Record<Quality, number>;
  phases: Record<Phase, { accuracy: number | null; moves: number }>;
}

export interface Review {
  version: number;
  depth: number;
  evaluations: Evaluated[];
  moves: ReviewedMove[];
  white: SideReview;
  black: SideReview;
}

const other = (color: Color) => (color === 'w' ? 'b' : 'w') as Color;
const side = (score: Score, color: Color) => (color === 'w' ? score : flip(score));

/** The longest a single position may hold up a review, in milliseconds. Ordinary positions reach their depth well before. */
const longest = (depth: number) => (depth <= 12 ? 2000 : depth <= 16 ? 4000 : 15000);

/** One search per position, to the same depth, so that the numbers of a review can be compared. */
export function evaluateGame(engine: Engine, input: GameInput, options: { depth: number; /** Positions already evaluated at this depth, from a review that was stopped. */ known?: readonly Evaluated[]; onProgress?: (done: number, total: number, evaluations: readonly Evaluated[]) => void }): { result: Promise<Evaluated[] | null>; stop: () => void } {
  let stopped = false;
  let current: Search | null = null;
  const run = async (): Promise<Evaluated[] | null> => {
    const game = Game.fromUci(input.moves, { fen: input.startFen, chess960: input.chess960 });
    const total = game.ply + 1;
    const out = [...(options.known ?? [])];
    for (let ply = out.length; ply < total; ply++) {
      if (stopped) return null;
      const position = game.positionAt(ply);
      const turn = position.turn;
      if (position.isCheckmate()) out.push({ score: side({ type: 'mate', value: -1 }, turn), best: null, line: [], second: null, depth: 0 });
      else if (!position.hasLegalMove() || position.isDead()) out.push({ score: { type: 'cp', value: 0 }, best: null, line: [], second: null, depth: 0 });
      else {
        // Once a mate is found, the runner-up could keep the engine busy for half a minute and would change nothing.
        let settled = false;
        const search: Search = engine.search({ fen: position.toFen(), depth: options.depth, movetime: longest(options.depth), multiPv: 2, chess960: input.chess960 }, (found, depth) => {
          if (settled || depth < 8 || found.length < 2 || found[0]!.score.type !== 'mate') return;
          settled = true;
          search.stop();
        });
        current = search;
        const { lines, complete } = await search.result;
        if (stopped || !(complete || settled) || !lines[0]) return null;
        out.push({ score: side(lines[0].score, turn), best: lines[0].pv[0] ?? null, line: lines[0].pv, second: lines[1] ? side(lines[1].score, turn) : null, depth: lines[0].depth });
      }
      options.onProgress?.(ply + 1, total, out);
    }
    return out;
  };
  return { result: run(), stop: () => { stopped = true; current?.stop(); } };
}

/** Expected score in percent for `color`; a delivered mate is a full point. */
function expected(evaluated: Evaluated, position: Position, color: Color): number {
  if (position.isCheckmate()) return position.turn === color ? 0 : 100;
  return winPercent(side(evaluated.score, color));
}

export function review(input: GameInput, evaluations: Evaluated[]): Review {
  const game = Game.fromUci(input.moves, { fen: input.startFen, chess960: input.chess960 });
  const positions: Position[] = Array.from({ length: game.ply + 1 }, (_, ply) => game.positionAt(ply));
  const phases = phasesOf(positions);
  const moves: ReviewedMove[] = [];
  let gift = 0;
  game.history.forEach(({ move, san, uci }, i) => {
    const before = positions[i]!;
    const after = positions[i + 1]!;
    const color = before.turn;
    const [was, now] = [evaluations[i]!, evaluations[i + 1]!];
    const winBefore = expected(was, before, color);
    const isBest = was.best === uci;
    // The best move cannot lose anything: a gap there is only the next search seeing one ply further.
    const winAfter = isBest ? Math.max(winBefore, expected(now, after, color)) : expected(now, after, color);
    const forced = before.legalMoves().length === 1;
    const second = was.second ? winPercent(side(was.second, color)) : null;
    const loss = after.isCheckmate() || isBest ? 0 : Math.max(0, toCentipawns(side(was.score, color)) - toCentipawns(side(now.score, color)));
    const quality = after.isCheckmate() ? 'best' : classify(before, move, { before: winBefore, after: winAfter, second, isBest, forced, gift });
    const bad = quality === 'inaccuracy' || quality === 'mistake' || quality === 'blunder' || quality === 'miss';
    const clock = input.clocks;
    moves.push({
      ply: i + 1, uci, san, color, quality, book: i < (input.book ?? 0), before: winBefore, after: winAfter, accuracy: moveAccuracy(winBefore, winAfter), loss, phase: phases[i]!, forced,
      critical: !forced && second !== null && winBefore - second >= 15,
      ideas: ideasOf(before, move),
      explanation: bad ? explain({ before, move, played: after, bestLine: was.line, replyLine: now.line, scoreBefore: side(was.score, color), scoreAfter: side(now.score, color), phase: phases[i]! }) : null,
      seconds: clock && i >= 2 && clock[i - 2] !== undefined && clock[i] !== undefined ? Math.max(0, clock[i - 2]! - clock[i]!) : null,
    });
    gift = Math.max(0, winBefore - winAfter);
  });
  // Moves played while the game is swinging weigh more than moves played when it is settled.
  const curve = evaluations.map((e, ply) => expected(e, positions[ply]!, 'w'));
  const volatility = (i: number) => {
    const window = curve.slice(Math.max(0, i - 2), i + 3);
    const mean = window.reduce((a, b) => a + b, 0) / window.length;
    return Math.max(0.5, Math.min(12, Math.sqrt(window.reduce((a, b) => a + (b - mean) ** 2, 0) / window.length)));
  };
  const sideOf = (color: Color): SideReview => {
    const own = moves.filter((m) => m.color === color);
    const accuracyOf = (list: ReviewedMove[]) => gameAccuracy(list.map((m) => ({ accuracy: m.accuracy, weight: volatility(m.ply - 1) })));
    const counts = Object.fromEntries(QUALITIES.map((q) => [q, own.filter((m) => m.quality === q).length])) as Record<Quality, number>;
    const phase = (name: Phase) => { const list = own.filter((m) => m.phase === name); return { accuracy: list.length >= 3 ? accuracyOf(list) : null, moves: list.length }; };
    return { accuracy: accuracyOf(own), acpl: own.length ? own.reduce((sum, m) => sum + m.loss, 0) / own.length : null, counts, phases: { opening: phase('opening'), middlegame: phase('middlegame'), endgame: phase('endgame') } };
  };
  return { version: REVIEW_VERSION, depth: Math.min(...evaluations.filter((e) => e.depth).map((e) => e.depth), 99), evaluations, moves, white: sideOf('w'), black: sideOf('b') };
}

/** The moments worth stopping at: the largest swings, in game order. */
export function turningPoints(r: Review, limit = 5): ReviewedMove[] {
  return r.moves
    .filter((m) => m.before - m.after >= 8 || m.quality === 'brilliant')
    .sort((a, b) => (b.before - b.after) - (a.before - a.after) || Number(b.quality === 'brilliant') - Number(a.quality === 'brilliant'))
    .slice(0, limit)
    .sort((a, b) => a.ply - b.ply);
}

/** One stop of a guided review: a question when a better move was there to be found, a comment otherwise. */
export interface Lesson { move: ReviewedMove; ask: boolean }
/** Your costliest moves first, as questions; then what else decided the game. In the order they were played. */
export function lessonsOf(r: Review, you: Color | null, limit = 6): Lesson[] {
  const drop = (m: ReviewedMove) => m.before - m.after;
  const ask = r.moves
    .filter((m) => { const best = r.evaluations[m.ply - 1]?.best; return !m.book && !m.forced && drop(m) >= 8 && m.before > 15 && (you === null || m.color === you) && Boolean(best) && best !== m.uci; })
    .sort((a, b) => drop(b) - drop(a)).slice(0, 4);
  const tell = r.moves
    .filter((m) => !ask.includes(m) && !m.book && (m.quality === 'brilliant' || (you !== null && m.color !== you && drop(m) >= 10)))
    .sort((a, b) => Number(b.quality === 'brilliant') - Number(a.quality === 'brilliant') || drop(b) - drop(a)).slice(0, Math.max(0, limit - ask.length));
  return [...ask.map((move) => ({ move, ask: true })), ...tell.map((move) => ({ move, ask: false }))].sort((a, b) => a.move.ply - b.move.ply);
}
export { other };
