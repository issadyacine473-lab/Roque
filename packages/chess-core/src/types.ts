export type Color = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type PromotionType = 'n' | 'b' | 'r' | 'q';
/** 0..63, a1 = 0, h1 = 7, a8 = 56. */
export type Square = number;

export interface Piece {
  color: Color;
  type: PieceType;
}

export interface Move {
  from: Square;
  /** King destination for castling, in every variant. */
  to: Square;
  promotion?: PromotionType;
  /** Origin of the castling rook; present only when castling. */
  castle?: Square;
  /** Square of the captured pawn; present only for en passant. */
  enPassant?: Square;
}

export const opposite = (color: Color): Color => (color === 'w' ? 'b' : 'w');
export const fileOf = (sq: Square): number => sq & 7;
export const rankOf = (sq: Square): number => sq >> 3;
export const squareAt = (file: number, rank: number): Square => rank * 8 + file;
export const squareName = (sq: Square): string => 'abcdefgh'[fileOf(sq)]! + (rankOf(sq) + 1);
/** 0 for dark squares (a1), 1 for light ones. */
export const squareShade = (sq: Square): 0 | 1 => ((fileOf(sq) + rankOf(sq)) & 1) as 0 | 1;

export function parseSquare(name: string): Square | undefined {
  if (!/^[a-h][1-8]$/.test(name)) return undefined;
  return squareAt(name.charCodeAt(0) - 97, name.charCodeAt(1) - 49);
}

export const sameMove = (a: Move, b: Move): boolean =>
  a.from === b.from && a.to === b.to && a.promotion === b.promotion && a.castle === b.castle;
