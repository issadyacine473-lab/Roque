import { describe, expect, it } from 'vitest';
import { chess960Fen, CLASSICAL_INDEX, Position, START_FEN } from '../src/index.ts';

/* Published node counts (chessprogramming.org; Chess960 set from the Stockfish test-suite). */
const SUITE: [string, string, number[]][] = [
  ['start', START_FEN, [20, 400, 8902, 197281]],
  ['kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
  ['rook endgame', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
  ['promotions', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
  ['talkchess', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]],
  ['960 a', 'bqnb1rkr/pp3ppp/3ppn2/2p5/5P2/P2P4/NPP1P1PP/BQ1BNRKR w HFhf - 2 9', [21, 528, 12189, 326672]],
  ['960 b', '2nnrbkr/p1qppppp/8/1ppb4/6PP/3PP3/PPP2P2/BQNNRBKR w HEhe - 1 9', [21, 807, 18002]],
  ['960 c', 'b1q1rrkb/pppppppp/3nn3/8/P7/1PPP4/4PPPP/BQNNRKRB w GE - 1 9', [20, 479, 10471]],
  ['960 d', 'qbbnnrkr/2pp2pp/p7/1p2pp2/8/P3PP2/1PPP1KPP/QBBNNR1R w hf - 0 9', [22, 593, 13440]],
  ['960 e', '1nbbnrkr/p1p1ppp1/3p4/1p3P1p/3Pq2P/8/PPP1P1P1/QNBBNRKR w HFhf - 0 9', [28, 1120, 31058]],
];

describe('perft', () => {
  for (const [name, fen, counts] of SUITE) {
    it(name, () => {
      const position = Position.fromFen(fen);
      expect(counts.map((_, i) => position.perft(i + 1))).toEqual(counts);
    });
  }
});

describe('chess960 setup', () => {
  it('maps the classical index to the classical array', () => expect(chess960Fen(CLASSICAL_INDEX)).toBe(START_FEN));
  it('yields 960 distinct legal arrays', () => {
    const all = new Set(Array.from({ length: 960 }, (_, i) => chess960Fen(i)));
    expect(all.size).toBe(960);
    for (const fen of all) {
      const back = fen.slice(0, 8);
      expect(back).toMatch(/r.*k.*r/);
      expect((back.indexOf('b') + back.lastIndexOf('b')) % 2).toBe(1);
      expect(Position.fromFen(fen).toFen()).toBe(fen);
    }
  });
});
