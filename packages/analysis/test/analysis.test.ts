import { Game, parseUci, Position } from '@roque/chess-core';
import { createNodeEngine } from '@roque/chess-engine/node';
import { afterAll, describe, expect, it } from 'vitest';
import { classify, dnaOf, evaluateGame, exchange, explain, factsOf, isSacrifice, lessonsOf, loosePieces, phasesOf, playLine, review, turningPoints } from '../src/index.ts';

const at = (fen: string, uci: string) => { const p = Position.fromFen(fen); return [p, parseUci(p, uci)!] as const; };

describe('exchange', () => {
  it('nets a defended pawn taken by a queen as a loss', () => expect(exchange(...at('4k3/2p5/3p4/8/8/3Q4/8/4K3 w - - 0 1', 'd3d6'))).toBe(1 - 9));
  it('ignores defenders that are pinned', () => expect(exchange(...at('3rk3/8/8/8/3n4/8/3RK3/3R4 w - - 0 1', 'd2d4'))).toBe(3));
  it('counts x-ray recaptures through the sequence', () => expect(exchange(...at('3r2k1/3r4/8/3p4/8/8/3R4/3R2K1 w - - 0 1', 'd2d5'))).toBe(1 - 5));
  it('finds the piece that hangs', () => expect(loosePieces(Position.fromFen('4k3/8/8/3n4/8/8/8/3RK3 b - - 0 1'), 'b').map((l) => l.loss)).toEqual([3]));
});

describe('classification', () => {
  const quiet = at('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'e2e4');
  const judge = (before: number, after: number, extra = {}) => classify(...quiet, { before, after, second: 50, isBest: false, forced: false, gift: 0, ...extra });
  it('follows the published thresholds', () => {
    expect([judge(50, 49.8), judge(50, 48.5), judge(50, 46), judge(50, 43), judge(50, 35), judge(50, 20)]).toEqual(['best', 'excellent', 'good', 'inaccuracy', 'mistake', 'blunder']);
  });
  it('calls a wasted gift a miss only while the position stays playable', () => {
    expect(judge(80, 55, { gift: 25 })).toBe('miss');
    expect(judge(80, 20, { gift: 25 })).toBe('blunder');
  });
  it('recognises a real sacrifice and refuses a plain trade', () => {
    expect(isSacrifice(...at('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1', 'c4f7'))).toBe(false);
    expect(isSacrifice(...at('6k1/5ppp/8/8/8/3B4/5PPP/6K1 w - - 0 1', 'd3h7'))).toBe(true);
  });
});

describe('explanations', () => {
  it('names a hanging queen and the square', () => {
    const before = Position.fromFen('rnbqkbnr/ppp1pppp/8/3p4/8/5Q2/PPPPPPPP/RNB1KBNR w KQkq - 0 1');
    const move = parseUci(before, 'f3f5')!;
    const e = explain({ before, move, played: before.play(move), bestLine: ['f3d5', 'd8d5'], replyLine: ['c8f5'], scoreBefore: { type: 'cp', value: 0 }, scoreAfter: { type: 'cp', value: -900 }, phase: 'opening' });
    expect(e).toMatchObject({ from: 'after', motif: { kind: 'hangs', piece: 'q' } });
  });
  it('recognises a knight fork that wins the queen', () => {
    const before = Position.fromFen('r2k4/ppp5/8/3q4/8/2N5/PP3PPP/6K1 b - - 0 1');
    const move = parseUci(before, 'd5e5')!;
    const e = explain({ before, move, played: before.play(move), bestLine: ['d5d4'], replyLine: ['f2f4', 'e5c3', 'b2c3'], scoreBefore: { type: 'cp', value: 500 }, scoreAfter: { type: 'cp', value: -300 }, phase: 'middlegame' });
    expect(e.line.length).toBeGreaterThan(0);
    expect(playLine(before.play(move), e.line).moves.length).toBe(e.line.length);
  });
});

it('splits a game into phases that only move forward', () => {
  const game = Game.fromUci(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6']);
  expect(phasesOf([0, 1, 2, 3, 4, 5, 6].map((p) => game.positionAt(p)))).toEqual(Array(7).fill('opening'));
  expect(phasesOf([Position.fromFen('8/5k2/8/8/8/3R4/5K2/8 w - - 0 1')])).toEqual(['endgame']);
});

describe('review with a real engine', () => {
  const engine = createNodeEngine();
  afterAll(() => engine.close());
  it('does not dwell on a mate that is already found', async () => {
    const opera = 'e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8'.split(' ');
    const last: number[] = [];
    const done = (await evaluateGame(engine, { startFen: Position.initial().toFen(), chess960: false, moves: opera }, { depth: 12, onProgress: () => last.push(Date.now()) }).result)!;
    expect(done).toHaveLength(34);
    expect(done[32]!.score).toEqual({ type: 'mate', value: 1 });
    expect(last[32]! - last[31]!).toBeLessThan(1500);
  }, 30_000);
  // Legal's trap: 5...Bxd1?? loses to a mate in two.
  const moves = ['e2e4', 'e7e5', 'g1f3', 'd7d6', 'f1c4', 'c8g4', 'b1c3', 'g7g6', 'f3e5', 'g4d1', 'c4f7', 'e8e7', 'c3d5'];
  const input = { startFen: Position.initial().toFen(), chess960: false, moves };
  it('finds the blunder, the sacrifice and the mate', async () => {
    const evaluations = (await evaluateGame(engine, input, { depth: 11 }).result)!;
    const r = review(input, evaluations);
    expect(r.moves[8]!.quality).toBe('brilliant');
    expect(r.moves[9]!.quality).toBe('blunder');
    expect(r.moves[9]!.explanation!.motif).toMatchObject({ kind: 'allowsMate' });
    expect(r.moves[12]!.quality).toBe('best');
    expect(r.white.accuracy!).toBeGreaterThan(r.black.accuracy!);
    expect(turningPoints(r).map((m) => m.ply)).toContain(10);
    // Your mistakes are questions, the other side's are told; without a side, all of them are questions.
    for (const you of ['w', 'b', null] as const) {
      const stops = lessonsOf(r, you);
      expect(stops.length).toBeLessThanOrEqual(6);
      expect(stops.map((l) => l.move.ply)).toEqual(stops.map((l) => l.move.ply).sort((a, b) => a - b));
      for (const { move, ask } of stops.filter((l) => l.ask)) { expect(ask && (you === null || move.color === you)).toBe(true); expect(r.evaluations[move.ply - 1]!.best).not.toBe(move.uci); }
    }
    expect(lessonsOf(r, 'b').find((l) => l.move.ply === 10)?.ask).toBe(true);
    expect(lessonsOf(r, 'w').find((l) => l.move.ply === 10)?.ask).toBe(false);
    for (const m of r.moves) if (m.explanation) {
      const start = m.explanation.from === 'after' ? Game.fromUci(moves.slice(0, m.ply)) : Game.fromUci(moves.slice(0, m.ply - 1));
      expect(playLine(start.position, m.explanation.line).moves.length).toBe(m.explanation.line.length);
    }
    const dna = dnaOf([factsOf({ id: 'x', playedAt: 0, you: 'w', input, review: r, result: 'win', initialSeconds: null, category: null })]);
    expect(dna).toMatchObject({ games: 1, confidence: 'none', profile: null });
    expect(dna.scores.endgame.value).toBeNull();
  }, 60_000);
});
