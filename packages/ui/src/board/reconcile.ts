import type { Piece, Position, Square } from '@roque/chess-core';

export interface Sprite {
  key: number;
  piece: Piece;
  square: Square;
}

let nextKey = 1;
const distance = (a: Square, b: Square) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3)));
const same = (a: Piece, b: Piece) => a.color === b.color && a.type === b.type;

/**
 * Carries sprite identity from one position to the next so that pieces slide
 * instead of blinking: untouched pieces first, then nearest of the same kind,
 * then a pawn that turned into the newly arrived piece.
 */
export function reconcile(previous: readonly Sprite[], position: Position): Sprite[] {
  const next: Sprite[] = [];
  const free = new Map(previous.map((s) => [s.square, s]));
  const arrivals: { square: Square; piece: Piece }[] = [];
  for (const entry of position.pieces()) {
    const held = free.get(entry.square);
    if (held && same(held.piece, entry.piece)) {
      free.delete(entry.square);
      next.push(held);
    } else arrivals.push(entry);
  }
  for (const { square, piece } of arrivals) {
    let best: Sprite | undefined;
    for (const candidate of free.values()) {
      if (same(candidate.piece, piece) && (!best || distance(candidate.square, square) < distance(best.square, square))) best = candidate;
    }
    if (!best && (square >> 3 === 7 || square >> 3 === 0)) {
      for (const candidate of free.values()) if (candidate.piece.type === 'p' && candidate.piece.color === piece.color && distance(candidate.square, square) === 1) best = candidate;
    }
    if (best) free.delete(best.square);
    next.push({ key: best?.key ?? nextKey++, piece, square });
  }
  return next.sort((a, b) => a.key - b.key);
}
