import { fileOf, rankOf, squareAt, type Color, type Square } from '@roque/chess-core';

/** Column and row on screen, 0..7 from the top-left. */
export const screenOf = (sq: Square, orientation: Color): [number, number] =>
  orientation === 'w' ? [fileOf(sq), 7 - rankOf(sq)] : [7 - fileOf(sq), rankOf(sq)];

export function squareFromPoint(x: number, y: number, rect: DOMRect, orientation: Color): Square | null {
  const col = Math.floor(((x - rect.left) / rect.width) * 8);
  const row = Math.floor(((y - rect.top) / rect.height) * 8);
  if (col < 0 || col > 7 || row < 0 || row > 7) return null;
  return orientation === 'w' ? squareAt(col, 7 - row) : squareAt(7 - col, row);
}
