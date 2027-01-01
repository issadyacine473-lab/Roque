import { rankOf, type Position } from '@roque/chess-core';
import { VALUE } from './exchange.ts';

export type Phase = 'opening' | 'middlegame' | 'endgame';

const pieceMaterial = (position: Position) => position.pieces().reduce((sum, { piece }) => sum + (piece.type === 'p' || piece.type === 'k' ? 0 : VALUE[piece.type]), 0);

/** Minor pieces still on their first rank. */
function undeveloped(position: Position): number {
  return position.pieces().filter(({ piece, square }) => (piece.type === 'n' || piece.type === 'b') && rankOf(square) === (piece.color === 'w' ? 0 : 7)).length;
}

/**
 * Opening until at most two minor pieces remain at home, or move 15.
 * Endgame once no more than 13 points of pieces are left per side on average.
 */
export function phasesOf(positions: readonly Position[]): Phase[] {
  let phase: Phase = 'opening';
  return positions.map((position, ply) => {
    const material = pieceMaterial(position);
    if (phase !== 'endgame' && material <= 26) phase = 'endgame';
    else if (phase === 'opening' && (ply >= 30 || undeveloped(position) <= 2 || material <= 44)) phase = 'middlegame';
    return phase;
  });
}
