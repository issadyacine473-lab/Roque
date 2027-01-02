import { toUci, type Move, type Position } from '@roque/chess-core';
import { flip, winPercent, type Score } from '@roque/chess-engine';
import { engine } from './engine';

/** Another move is accepted when the engine finds it within five points of the best one. `score` is from White's side, as reviews store it. */
export const judge = (score: Score) => async (position: Position, move: Move): Promise<boolean> => {
  const { lines } = await engine().search({ fen: position.toFen(), depth: 15, searchMoves: [toUci(move)] }).result;
  return lines.length > 0 && winPercent(position.turn === 'w' ? score : flip(score)) - winPercent(lines[0]!.score) < 5;
};
