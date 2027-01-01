import { fileOf, opposite, parseSan, parseUci, rankOf, toUci, type Color, type Game, type Move, type Position } from '@roque/chess-core';
import { winPercent } from './evaluation.ts';
import type { Persona, Style } from './personas.ts';
import type { Engine, PvLine } from './uci.ts';

export type Random = () => number;
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 } as const;

function gaussian(random: Random): number {
  return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
}

const nonPawn = (position: Position, color?: Color) =>
  position.pieces().reduce((sum, { piece }) => sum + (piece.type === 'p' || (color && piece.color !== color) ? 0 : VALUE[piece.type]), 0);

/** Describes a move by what it does on the board, each trait in [0, 1]. */
export function traits(position: Position, move: Move): Record<keyof Style, number> {
  const me = position.turn;
  const foe = opposite(me);
  const piece = position.at(move.from)!;
  const victim = move.enPassant !== undefined ? 'p' : move.castle === undefined ? position.at(move.to)?.type : undefined;
  const next = position.play(move);
  const king = position.king(foe);
  const near = (sq: number) => Math.max(Math.abs(fileOf(sq) - fileOf(king)), Math.abs(rankOf(sq) - rankOf(king)));
  const guarded = next.attackers(move.to, me).length > 0;
  const raiders = next.attackers(move.to, foe).map((sq) => VALUE[next.at(sq)!.type]);
  const cheapest = raiders.length ? Math.min(...raiders.map((v) => v || 99)) : 99;
  const offered = VALUE[move.promotion ?? piece.type] - (victim ? VALUE[victim] : 0);
  const hangs = raiders.length > 0 && (!guarded || cheapest < VALUE[piece.type]);
  const trade = victim && raiders.length > 0 && Math.abs(VALUE[victim] - VALUE[piece.type]) <= 1;
  const ahead = nonPawn(position, me) - nonPawn(position, foe);
  const forward = me === 'w' ? rankOf(move.to) - rankOf(move.from) : rankOf(move.from) - rankOf(move.to);
  const late = nonPawn(position) <= 26;
  const flank = fileOf(move.to) < 2 || fileOf(move.to) > 5;
  const check = next.inCheck();
  return {
    capture: victim ? 1 : 0,
    check: check ? 1 : 0,
    sacrifice: hangs && offered >= 2 ? Math.min(1, offered / 5) : 0,
    attack: piece.type !== 'p' && piece.type !== 'k' && near(move.to) < near(move.from) ? (near(move.to) <= 2 ? 1 : 0.5) : 0,
    pawnStorm: piece.type === 'p' && forward > 0 && Math.abs(fileOf(move.to) - fileOf(king)) <= 1 ? 1 : 0,
    trade: trade ? 1 : 0,
    tradeAhead: trade && ahead > 0 ? 1 : 0,
    quiet: !victim && !check && piece.type !== 'p' ? 1 : 0,
    solidity: move.castle !== undefined ? 1 : guarded && !hangs ? 0.6 : piece.type === 'p' && flank && !late ? -0.6 : hangs ? -1 : 0,
    centre: [27, 28, 35, 36].includes(move.to) ? 1 : next.attacksFrom(move.to).filter((sq) => [27, 28, 35, 36].includes(sq)).length / 4,
    endgame: late && (piece.type === 'k' || (piece.type === 'p' && forward > 0)) ? 1 : 0,
    surprise: flank && !late ? 0.6 : 0,
  };
}

export interface Candidate {
  move: Move;
  uci: string;
  /** Expected score lost against the best candidate, in points. */
  loss: number;
  line: PvLine;
}

function candidatesFrom(position: Position, lines: readonly PvLine[]): Candidate[] {
  const best = lines.length ? Math.max(...lines.map((l) => winPercent(l.score))) : 0;
  return lines.flatMap((line) => {
    const move = line.pv[0] ? parseUci(position, line.pv[0]) : null;
    return move ? [{ move, uci: line.pv[0]!, loss: best - winPercent(line.score), line }] : [];
  });
}

/** Weighs soundness, temperament and hand-tremor; the highest total is played. */
export function decide(position: Position, candidates: readonly Candidate[], persona: Persona, random: Random): Candidate {
  if (persona.temperature === 0 || candidates.length === 1) return candidates[0]!;
  const taste = Object.entries(persona.style) as [keyof Style, number][];
  let top = candidates[0]!;
  let topScore = -Infinity;
  for (const candidate of candidates) {
    const traitsOf = taste.length ? traits(position, candidate.move) : null;
    const charm = traitsOf ? taste.reduce((sum, [key, weight]) => sum + weight * traitsOf[key], 0) : 0;
    const score = -candidate.loss + charm + gaussian(random) * persona.temperature;
    if (score > topScore) { top = candidate; topScore = score; }
  }
  return top;
}

function bookMove(game: Game, persona: Persona, random: Random): Move | null {
  if (game.chess960 || game.start.fullmoves !== 1 || game.start.toFen() !== game.startFen || game.ply > 14) return null;
  if (!game.startFen.startsWith('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w')) return null;
  const played = game.history.map((entry) => entry.san);
  const lines = persona.openings[game.turn === 'w' ? 'white' : 'black'].map((line) => line.split(' ')).filter((line) => line.length > played.length && played.every((san, i) => line[i] === san));
  if (!lines.length) return null;
  return parseSan(game.position, lines[Math.floor(random() * lines.length)]![played.length]!);
}

export interface Reply {
  move: Move;
  source: 'book' | 'search' | 'glance';
  /** Side-to-move evaluation the choice was based on, when one exists. */
  line: PvLine | null;
  candidates: Candidate[];
}

/** Picks the persona's move. Node-limited, so strength does not depend on the device. */
export async function reply(engine: Engine, game: Game, persona: Persona, random: Random = Math.random): Promise<Reply> {
  const { position } = game;
  const legal = position.legalMoves();
  if (!legal.length) throw new Error('no legal move');
  const book = bookMove(game, persona, random);
  if (book) return { move: book, source: 'book', line: null, candidates: [] };
  if (legal.length === 1 && persona.nodes < 100000) return { move: legal[0]!, source: 'search', line: null, candidates: [] };

  const base = { fen: game.startFen, moves: game.history.map((entry) => toUci(entry.move, game.chess960)), chess960: game.chess960 };
  const glance = random() < persona.oversight;
  const { lines } = await engine.search(
    glance ? { ...base, depth: 1, multiPv: Math.min(legal.length, 24) } : { ...base, nodes: persona.nodes, multiPv: Math.min(legal.length, persona.lines) },
  ).result;
  const candidates = candidatesFrom(position, lines);
  if (!candidates.length) return { move: legal[Math.floor(random() * legal.length)]!, source: 'search', line: null, candidates };
  const first = candidates[0]!;
  // Mates within reach are played; longer ones are left to chance like any other move.
  if (first.line.score.type === 'mate' && first.line.score.value > 0 && first.line.score.value <= persona.mateVision) return { move: first.move, source: 'search', line: first.line, candidates };
  const chosen = decide(position, candidates, glance ? { ...persona, temperature: Math.max(4, persona.temperature) } : persona, random);
  return { move: chosen.move, source: glance ? 'glance' : 'search', line: chosen.line, candidates };
}

/** How long the persona appears to think, in ms. Slower on real choices, quick in the book and in time trouble. */
export function thinkingTime(persona: Persona, context: { clock: number | null; increment: number; reply: Reply; legalMoves: number; ply: number }, random: Random = Math.random): number {
  const { clock, increment, reply: choice, legalMoves, ply } = context;
  const wobble = Math.exp(gaussian(random) * persona.tempo.spread * 0.6);
  if (clock === null) return Math.min(3500, Math.max(350, (choice.source === 'book' ? 500 : 1100) * wobble));
  const budget = clock * persona.tempo.share + increment * 0.7;
  const close = choice.candidates.filter((c) => c.loss < 4).length;
  const weight = choice.source === 'book' || legalMoves === 1 ? 0.15 : ply < 12 ? 0.5 : close > 2 ? 1.35 : 0.8;
  return Math.max(clock < 10_000 ? 90 : 250, Math.min(budget * weight * wobble, clock * 0.12, 45_000));
}
