import type { Position } from './position.ts';
import { fileOf, parseSquare, rankOf, squareName, type Move, type PromotionType } from './types.ts';

/** UCI text. With `chess960`, castling is written king-takes-rook as engines expect. */
export function toUci(move: Move, chess960 = false): string {
  const target = chess960 && move.castle !== undefined ? move.castle : move.to;
  return squareName(move.from) + squareName(target) + (move.promotion ?? '');
}

export function parseUci(position: Position, uci: string): Move | null {
  const match = /^([a-h][1-8])([a-h][1-8])([nbrq])?$/.exec(uci);
  if (!match) return null;
  return position.resolve(parseSquare(match[1]!)!, parseSquare(match[2]!)!, match[3] as PromotionType | undefined);
}

export function toSan(position: Position, move: Move): string {
  let san: string;
  const piece = position.at(move.from);
  if (!piece) throw new Error('no piece to move');
  if (move.castle !== undefined) {
    san = fileOf(move.to) === 6 ? 'O-O' : 'O-O-O';
  } else if (piece.type === 'p') {
    san = position.isCapture(move) ? `${'abcdefgh'[fileOf(move.from)]}x${squareName(move.to)}` : squareName(move.to);
    if (move.promotion) san += `=${move.promotion.toUpperCase()}`;
  } else {
    const rivals = position.legalMoves().filter((m) => m.to === move.to && m.from !== move.from && m.castle === undefined && position.at(m.from)!.type === piece.type);
    let hint = '';
    if (rivals.length) {
      const sameFile = rivals.some((m) => fileOf(m.from) === fileOf(move.from));
      const sameRank = rivals.some((m) => rankOf(m.from) === rankOf(move.from));
      const name = squareName(move.from);
      hint = !sameFile ? name[0]! : !sameRank ? name[1]! : name;
    }
    san = piece.type.toUpperCase() + hint + (position.isCapture(move) ? 'x' : '') + squareName(move.to);
  }
  const next = position.play(move);
  if (next.inCheck()) san += next.hasLegalMove() ? '+' : '#';
  return san;
}

/** Lenient SAN reader: tolerates missing or extra check marks, `0-0`, `e8Q`, annotations. */
export function parseSan(position: Position, text: string): Move | null {
  const san = text.replace(/[+#!?]+$/g, '').replace(/0/g, 'O').replace(/e\.p\.$/, '').trim();
  const moves = position.legalMoves();
  if (/^O-O(-O)?$/.test(san)) {
    const file = san === 'O-O' ? 6 : 2;
    return moves.find((m) => m.castle !== undefined && fileOf(m.to) === file) ?? null;
  }
  const match = /^([NBRQK])?([a-h])?([1-8])?[x:-]?([a-h][1-8])(?:=?([NBRQnbrq]))?$/.exec(text.replace(/[+#!?]+$/g, '').trim());
  if (!match) return null;
  const type = (match[1] ?? 'P').toLowerCase();
  const to = parseSquare(match[4]!)!;
  const promotion = match[5]?.toLowerCase();
  const found = moves.filter((m) =>
    m.to === to && m.castle === undefined && position.at(m.from)!.type === type && m.promotion === promotion &&
    (match[2] === undefined || fileOf(m.from) === match[2].charCodeAt(0) - 97) &&
    (match[3] === undefined || rankOf(m.from) === Number(match[3]) - 1));
  return found.length === 1 ? found[0]! : null;
}
