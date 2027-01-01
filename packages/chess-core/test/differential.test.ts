import { Chess } from 'chess.js';
import { Chess as Ops, castlingSide } from 'chessops/chess';
import { makeFen, parseFen } from 'chessops/fen';
import { parseUci as opsUci } from 'chessops/util';
import { describe, expect, it } from 'vitest';
import { chess960Fen, Game, parseSan, toSan, toUci } from '../src/index.ts';

/** Deterministic generator, so a failure can be replayed. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
}

describe('agreement with independent implementations on random games', () => {
  it('matches chess.js on legal moves, SAN and FEN (standard)', () => {
    const random = rng(7);
    for (let g = 0; g < 25; g++) {
      const game = new Game();
      const oracle = new Chess();
      for (let ply = 0; ply < 160 && !game.outcome; ply++) {
        const ours = game.position.legalMoves().map((m) => toSan(game.position, m)).sort();
        expect(ours).toEqual(oracle.moves().sort());
        const san = ours[Math.floor(random() * ours.length)]!;
        game.play(parseSan(game.position, san)!);
        oracle.move(san);
        expect(game.position.toFen().split(' ').slice(0, 3)).toEqual(oracle.fen().split(' ').slice(0, 3));
        expect(game.position.inCheck()).toBe(oracle.inCheck());
      }
    }
  });

  it('matches chessops on legal moves, material verdicts and FEN (Chess960)', () => {
    const random = rng(99);
    for (let g = 0; g < 40; g++) {
      const game = new Game({ fen: chess960Fen(Math.floor(random() * 960)), chess960: true });
      let oracle = Ops.fromSetup(parseFen(game.startFen).unwrap()).unwrap();
      for (let ply = 0; ply < 200 && !game.outcome; ply++) {
        const ours = game.position.legalMoves();
        const theirs: string[] = [];
        for (const [from, dests] of oracle.allDests()) for (const to of dests) {
          const name = (s: number) => 'abcdefgh'[s & 7]! + ((s >> 3) + 1);
          const promotes = oracle.board.get(from)!.role === 'pawn' && (to >> 3 === 0 || to >> 3 === 7);
          const castle = castlingSide(oracle, { from, to });
          if (castle && oracle.board.get(to)?.role !== 'rook') continue; // standard-notation alias
          for (const p of promotes ? ['q', 'r', 'b', 'n'] : ['']) theirs.push(name(from) + name(to) + p);
        }
        expect(ours.map((m) => toUci(m, true)).sort()).toEqual(theirs.sort());
        for (const [c, name] of [['w', 'white'], ['b', 'black']] as const) {
          if (oracle.hasInsufficientMaterial(name)) expect(game.position.cannotWin(c)).toBe(true);
        }
        const move = ours[Math.floor(random() * ours.length)]!;
        oracle = oracle.clone();
        oracle.play(opsUci(toUci(move, true))!);
        game.play(move);
        expect(game.position.toFen().split(' ')[0]).toBe(makeFen(oracle.toSetup()).split(' ')[0]);
      }
    }
  });
});
