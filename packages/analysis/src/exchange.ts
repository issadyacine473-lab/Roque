import { opposite, type Color, type Move, type PieceType, type Position, type Square } from '@roque/chess-core';

/** Exchange values in pawns. The king is priceless, so it never pays for anything. */
export const VALUE: Record<PieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

const gainOf = (position: Position, move: Move): number => {
  const captured = move.enPassant !== undefined ? 1 : move.castle !== undefined ? 0 : VALUE[position.at(move.to)?.type ?? 'k'] % 100;
  return captured + (move.promotion ? VALUE[move.promotion] - 1 : 0);
};

/** Best net result of answering on `target`, with the cheapest attacker each time. Legal moves only, so pins count. */
function recapture(position: Position, target: Square): number {
  let cheapest: Move | null = null;
  let cost = Infinity;
  for (const move of position.legalMoves()) {
    if (move.to !== target || move.castle !== undefined || !position.at(target)) continue;
    const value = VALUE[position.at(move.from)!.type] - (move.promotion === 'q' ? 0.5 : 0);
    if (value < cost) { cost = value; cheapest = move; }
  }
  if (!cheapest) return 0;
  return Math.max(0, gainOf(position, cheapest) - recapture(position.play(cheapest), target));
}

/** Net material, in pawns, of playing `move` and letting the exchange on its square run its course. */
export const exchange = (position: Position, move: Move): number => gainOf(position, move) - recapture(position.play(move), move.to);

export interface Loose { square: Square; type: PieceType; loss: number; by: Move }

/** Pieces of `color` the other side can win right now, biggest loss first. */
export function loosePieces(position: Position, color: Color): Loose[] {
  const view = position.turn === color ? position.pass() : position;
  if (!view) return [];
  const worst = new Map<Square, Loose>();
  for (const move of view.legalMoves()) {
    const victim = move.enPassant === undefined ? view.at(move.to) : null;
    if (!victim || victim.color !== color || victim.type === 'k') continue;
    const loss = exchange(view, move);
    if (loss >= 1 && loss > (worst.get(move.to)?.loss ?? 0)) worst.set(move.to, { square: move.to, type: victim.type, loss, by: move });
  }
  return [...worst.values()].sort((a, b) => b.loss - a.loss);
}

/** Material balance from `color`'s side, in pawns. */
export function balance(position: Position, color: Color): number {
  let total = 0;
  for (const { piece } of position.pieces()) if (piece.type !== 'k') total += piece.color === color ? VALUE[piece.type] : -VALUE[piece.type];
  return total;
}

/** Squares of enemy pieces a piece on `from` attacks and that are worth attacking: dearer than it, undefended, or the king. */
export function threatened(position: Position, from: Square): Square[] {
  const attacker = position.at(from);
  if (!attacker) return [];
  const enemy = opposite(attacker.color);
  return position.attacksFrom(from).filter((sq) => {
    const target = position.at(sq);
    if (!target || target.color !== enemy) return false;
    return target.type === 'k' || (target.type !== 'p' && (VALUE[target.type] > VALUE[attacker.type] || position.attackers(sq, enemy).length === 0));
  });
}
