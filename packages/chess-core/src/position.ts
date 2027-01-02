import {
  fileOf, opposite, parseSquare, rankOf, squareAt, squareName, squareShade,
  type Color, type Move, type Piece, type PieceType, type PromotionType, type Square,
} from './types.ts';

/* Board cells hold 0 for empty, 1..6 for white p n b r q k, 9..14 for black. */
const TYPES: PieceType[] = ['p', 'n', 'b', 'r', 'q', 'k'];
const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
const BLACK = 8;
const code = (color: Color, type: PieceType): number => (color === 'b' ? BLACK : 0) + TYPES.indexOf(type) + 1;
const colorBit = (color: Color): number => (color === 'b' ? BLACK : 0);

const ORTHOGONAL = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const KNIGHT_STEPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]] as const;

const inBoard = (f: number, r: number): boolean => f >= 0 && f < 8 && r >= 0 && r < 8;
const leaps = (steps: readonly (readonly [number, number])[]): number[][] =>
  Array.from({ length: 64 }, (_, sq) =>
    steps.filter(([df, dr]) => inBoard(fileOf(sq) + df, rankOf(sq) + dr)).map(([df, dr]) => squareAt(fileOf(sq) + df, rankOf(sq) + dr)));
const rays = (dirs: readonly (readonly [number, number])[]): number[][][] =>
  Array.from({ length: 64 }, (_, sq) =>
    dirs.map(([df, dr]) => {
      const out: number[] = [];
      for (let f = fileOf(sq) + df, r = rankOf(sq) + dr; inBoard(f, r); f += df, r += dr) out.push(squareAt(f, r));
      return out;
    }));
const KNIGHT_MOVES = leaps(KNIGHT_STEPS);
const KING_MOVES = leaps([...ORTHOGONAL, ...DIAGONAL]);
const ROOK_RAYS = rays(ORTHOGONAL);
const BISHOP_RAYS = rays(DIAGONAL);
/** PAWN_ATTACKS[0] white, [1] black. */
const PAWN_ATTACKS = [leaps([[1, 1], [-1, 1]]), leaps([[1, -1], [-1, -1]])];

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const PROMOTIONS: PromotionType[] = ['q', 'r', 'b', 'n'];

export class FenError extends Error {}

/** Rook origin squares still entitled to castle; -1 when the right is lost. */
interface CastlingRights {
  wk: Square;
  wq: Square;
  bk: Square;
  bq: Square;
}

/**
 * Immutable chess position. Handles standard chess and Chess960 alike: castling
 * rights are stored as rook squares, so both share one code path.
 */
export class Position {
  private constructor(
    private readonly board: Uint8Array,
    readonly turn: Color,
    private readonly castling: Readonly<CastlingRights>,
    /** Raw en passant target after a double push, whether or not a capture exists. */
    private readonly epTarget: Square,
    readonly halfmoves: number,
    readonly fullmoves: number,
    private readonly kings: readonly [Square, Square],
  ) {}

  static initial(): Position {
    return Position.fromFen(START_FEN);
  }

  static fromFen(fen: string): Position {
    const parts = fen.trim().split(/\s+/);
    const [placement, turn = 'w', rights = '-', ep = '-', half = '0', full = '1'] = parts;
    if (!placement) throw new FenError('empty');
    const rows = placement.split('/');
    if (rows.length !== 8) throw new FenError('ranks');
    const board = new Uint8Array(64);
    const kings: [Square, Square] = [-1, -1];
    rows.forEach((row, i) => {
      let file = 0;
      for (const ch of row) {
        if (ch >= '1' && ch <= '8') { file += Number(ch); continue; }
        const type = ch.toLowerCase() as PieceType;
        if (!TYPES.includes(type) || file > 7) throw new FenError('placement');
        const color: Color = ch === type ? 'b' : 'w';
        const sq = squareAt(file, 7 - i);
        board[sq] = code(color, type);
        if (type === 'k') {
          const slot = color === 'w' ? 0 : 1;
          if (kings[slot] !== -1) throw new FenError('kings');
          kings[slot] = sq;
        }
        file++;
      }
      if (file !== 8) throw new FenError('placement');
    });
    if (kings[0] === -1 || kings[1] === -1) throw new FenError('kings');
    if (turn !== 'w' && turn !== 'b') throw new FenError('turn');
    for (let f = 0; f < 8; f++) for (const r of [0, 7]) if ((board[squareAt(f, r)]! & 7) === PAWN) throw new FenError('pawns');
    if (!/^(-|[KQkqA-Ha-h]{1,4})$/.test(rights)) throw new FenError('castling');

    const castling: CastlingRights = { wk: -1, wq: -1, bk: -1, bq: -1 };
    if (rights !== '-') {
      for (const ch of rights) {
        const white = ch === ch.toUpperCase();
        const king = kings[white ? 0 : 1];
        const home = white ? 0 : 7;
        if (rankOf(king) !== home) continue;
        const rook = code(white ? 'w' : 'b', 'r');
        const lower = ch.toLowerCase();
        let rookSq = -1;
        if (lower === 'k') {
          for (let f = 7; f > fileOf(king); f--) if (board[squareAt(f, home)] === rook) { rookSq = squareAt(f, home); break; }
        } else if (lower === 'q') {
          for (let f = 0; f < fileOf(king); f++) if (board[squareAt(f, home)] === rook) { rookSq = squareAt(f, home); break; }
        } else {
          const sq = squareAt(lower.charCodeAt(0) - 97, home);
          if (board[sq] === rook) rookSq = sq;
        }
        if (rookSq === -1) continue;
        const side = rookSq > king ? 'k' : 'q';
        castling[`${white ? 'w' : 'b'}${side}`] = rookSq;
      }
    }

    let epTarget = -1;
    if (ep !== '-') {
      const sq = parseSquare(ep);
      if (sq === undefined) throw new FenError('enPassant');
      const pawnRank = turn === 'w' ? 4 : 3;
      if (rankOf(sq) === (turn === 'w' ? 5 : 2) && board[sq] === 0 && board[squareAt(fileOf(sq), pawnRank)] === code(opposite(turn), 'p')) epTarget = sq;
    }
    const halfmoves = Number(half);
    const fullmoves = Number(full);
    if (!Number.isInteger(halfmoves) || halfmoves < 0 || !Number.isInteger(fullmoves) || fullmoves < 0) throw new FenError('counters');
    const position = new Position(board, turn, castling, epTarget, halfmoves, Math.max(1, fullmoves), kings);
    if (position.isAttacked(kings[turn === 'w' ? 1 : 0], turn)) throw new FenError('check');
    return position;
  }

  static tryFen(fen: string): Position | null {
    try {
      return Position.fromFen(fen);
    } catch {
      return null;
    }
  }

  /** X-FEN: KQkq unless an inner rook holds the right, in which case its file letter. */
  toFen({ counters = true } = {}): string {
    let placement = '';
    for (let r = 7; r >= 0; r--) {
      let empty = 0;
      for (let f = 0; f < 8; f++) {
        const piece = this.at(squareAt(f, r));
        if (!piece) { empty++; continue; }
        if (empty) { placement += empty; empty = 0; }
        placement += piece.color === 'w' ? piece.type.toUpperCase() : piece.type;
      }
      if (empty) placement += empty;
      if (r) placement += '/';
    }
    const ep = this.legalEnPassant();
    const fields = [placement, this.turn, this.castlingField(), ep === -1 ? '-' : squareName(ep)];
    if (counters) fields.push(String(this.halfmoves), String(this.fullmoves));
    return fields.join(' ');
  }

  private castlingField(): string {
    const letter = (rookSq: Square, color: Color, side: 'k' | 'q'): string => {
      if (rookSq === -1) return '';
      const home = rankOf(rookSq);
      const rook = code(color, 'r');
      const outer = side === 'k' ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
      const first = outer.find((f) => this.board[squareAt(f, home)] === rook);
      const ch = first === fileOf(rookSq) ? side : 'abcdefgh'[fileOf(rookSq)]!;
      return color === 'w' ? ch.toUpperCase() : ch;
    };
    const { wk, wq, bk, bq } = this.castling;
    return letter(wk, 'w', 'k') + letter(wq, 'w', 'q') + letter(bk, 'b', 'k') + letter(bq, 'b', 'q') || '-';
  }

  /** Identity for repetition purposes (FIDE 9.2.3). */
  key(): string {
    return this.toFen({ counters: false });
  }

  at(sq: Square): Piece | null {
    const value = this.board[sq]!;
    return value === 0 ? null : { color: value & BLACK ? 'b' : 'w', type: TYPES[(value & 7) - 1]! };
  }

  king(color: Color): Square {
    return this.kings[color === 'w' ? 0 : 1];
  }

  pieces(): { square: Square; piece: Piece }[] {
    const out: { square: Square; piece: Piece }[] = [];
    for (let sq = 0; sq < 64; sq++) {
      const piece = this.at(sq);
      if (piece) out.push({ square: sq, piece });
    }
    return out;
  }

  castlingRook(color: Color, side: 'k' | 'q'): Square {
    return this.castling[`${color}${side}`];
  }

  isAttacked(sq: Square, by: Color, board: Uint8Array = this.board): boolean {
    const own = colorBit(by);
    for (const s of PAWN_ATTACKS[by === 'w' ? 1 : 0]![sq]!) if (board[s] === own + PAWN) return true;
    for (const s of KNIGHT_MOVES[sq]!) if (board[s] === own + KNIGHT) return true;
    for (const s of KING_MOVES[sq]!) if (board[s] === own + KING) return true;
    for (const ray of ROOK_RAYS[sq]!) for (const s of ray) {
      const v = board[s]!;
      if (v === 0) continue;
      if (v === own + ROOK || v === own + QUEEN) return true;
      break;
    }
    for (const ray of BISHOP_RAYS[sq]!) for (const s of ray) {
      const v = board[s]!;
      if (v === 0) continue;
      if (v === own + BISHOP || v === own + QUEEN) return true;
      break;
    }
    return false;
  }

  /** Squares from which `by` attacks `sq`, x-rays excluded. */
  attackers(sq: Square, by: Color): Square[] {
    const own = colorBit(by);
    const out: Square[] = [];
    for (const s of PAWN_ATTACKS[by === 'w' ? 1 : 0]![sq]!) if (this.board[s] === own + PAWN) out.push(s);
    for (const s of KNIGHT_MOVES[sq]!) if (this.board[s] === own + KNIGHT) out.push(s);
    for (const s of KING_MOVES[sq]!) if (this.board[s] === own + KING) out.push(s);
    for (const [set, slider] of [[ROOK_RAYS, ROOK], [BISHOP_RAYS, BISHOP]] as const) {
      for (const ray of set[sq]!) for (const s of ray) {
        const v = this.board[s]!;
        if (v === 0) continue;
        if (v === own + slider || v === own + QUEEN) out.push(s);
        break;
      }
    }
    return out;
  }

  /** Squares controlled by the piece on `from`, occupied ones included. */
  attacksFrom(from: Square): Square[] {
    const v = this.board[from]!;
    const type = v & 7;
    if (type === 0) return [];
    if (type === PAWN) return PAWN_ATTACKS[v & BLACK ? 1 : 0]![from]!;
    if (type === KNIGHT) return KNIGHT_MOVES[from]!;
    if (type === KING) return KING_MOVES[from]!;
    const out: Square[] = [];
    const sets = type === ROOK ? [ROOK_RAYS] : type === BISHOP ? [BISHOP_RAYS] : [ROOK_RAYS, BISHOP_RAYS];
    for (const set of sets) for (const ray of set[from]!) for (const s of ray) {
      out.push(s);
      if (this.board[s] !== 0) break;
    }
    return out;
  }

  inCheck(color: Color = this.turn): boolean {
    return this.isAttacked(this.king(color), opposite(color));
  }

  private pseudo(from: Square, out: Move[]): void {
    const v = this.board[from]!;
    const white = this.turn === 'w';
    const own = colorBit(this.turn);
    if (v === 0 || (v & BLACK) !== own) return;
    const type = v & 7;
    const free = (sq: Square) => this.board[sq] === 0;
    const enemy = (sq: Square) => this.board[sq] !== 0 && (this.board[sq]! & BLACK) !== own;
    if (type === PAWN) {
      const step = white ? 8 : -8;
      const last = white ? 7 : 0;
      const push = (to: Square) => {
        if (rankOf(to) === last) for (const promotion of PROMOTIONS) out.push({ from, to, promotion });
        else out.push({ from, to });
      };
      if (free(from + step)) {
        push(from + step);
        if (rankOf(from) === (white ? 1 : 6) && free(from + 2 * step)) out.push({ from, to: from + 2 * step });
      }
      for (const to of PAWN_ATTACKS[white ? 0 : 1]![from]!) {
        if (enemy(to)) push(to);
        else if (to === this.epTarget) out.push({ from, to, enPassant: to - step });
      }
      return;
    }
    if (type === KNIGHT || type === KING) {
      for (const to of (type === KNIGHT ? KNIGHT_MOVES : KING_MOVES)[from]!) if (free(to) || enemy(to)) out.push({ from, to });
      if (type === KING) this.castlingMoves(from, out);
      return;
    }
    const sets = type === ROOK ? [ROOK_RAYS] : type === BISHOP ? [BISHOP_RAYS] : [ROOK_RAYS, BISHOP_RAYS];
    for (const set of sets) for (const ray of set[from]!) for (const to of ray) {
      if (free(to)) { out.push({ from, to }); continue; }
      if (enemy(to)) out.push({ from, to });
      break;
    }
  }

  private castlingMoves(king: Square, out: Move[]): void {
    const foe = opposite(this.turn);
    const home = this.turn === 'w' ? 0 : 7;
    for (const side of ['k', 'q'] as const) {
      const rook = this.castling[`${this.turn}${side}`];
      if (rook === -1) continue;
      const kingTo = squareAt(side === 'k' ? 6 : 2, home);
      const rookTo = squareAt(side === 'k' ? 5 : 3, home);
      const low = Math.min(king, rook, kingTo, rookTo);
      const high = Math.max(king, rook, kingTo, rookTo);
      let clear = true;
      for (let sq = low; sq <= high && clear; sq++) if (sq !== king && sq !== rook && this.board[sq] !== 0) clear = false;
      if (!clear) continue;
      const without = this.board.slice();
      without[king] = 0;
      for (let sq = Math.min(king, kingTo); sq <= Math.max(king, kingTo) && clear; sq++) if (this.isAttacked(sq, foe, without)) clear = false;
      // The rook may have been shielding the king (Chess960 only): legality is re-checked after the move.
      if (clear) out.push({ from: king, to: kingTo, castle: rook });
    }
  }

  private apply(move: Move): Uint8Array {
    const board = this.board.slice();
    const moving = board[move.from]!;
    if (move.castle !== undefined) {
      const rook = board[move.castle]!;
      board[move.from] = 0;
      board[move.castle] = 0;
      board[move.to] = moving;
      board[squareAt(fileOf(move.to) === 6 ? 5 : 3, rankOf(move.to))] = rook;
      return board;
    }
    board[move.from] = 0;
    if (move.enPassant !== undefined) board[move.enPassant] = 0;
    board[move.to] = move.promotion ? code(this.turn, move.promotion) : moving;
    return board;
  }

  private safe(move: Move): boolean {
    const king = move.from === this.king(this.turn) ? move.to : this.king(this.turn);
    return !this.isAttacked(king, opposite(this.turn), this.apply(move));
  }

  legalMoves(from?: Square): Move[] {
    const out: Move[] = [];
    if (from !== undefined) this.pseudo(from, out);
    else for (let sq = 0; sq < 64; sq++) this.pseudo(sq, out);
    return out.filter((move) => this.safe(move));
  }

  hasLegalMove(): boolean {
    for (let sq = 0; sq < 64; sq++) {
      const out: Move[] = [];
      this.pseudo(sq, out);
      if (out.some((move) => this.safe(move))) return true;
    }
    return false;
  }

  private legalEnPassant(): Square {
    if (this.epTarget === -1) return -1;
    for (const from of PAWN_ATTACKS[this.turn === 'w' ? 1 : 0]![this.epTarget]!) {
      if (this.board[from] !== code(this.turn, 'p')) continue;
      if (this.safe({ from, to: this.epTarget, enPassant: this.epTarget + (this.turn === 'w' ? -8 : 8) })) return this.epTarget;
    }
    return -1;
  }

  /** Assumes `move` came from `legalMoves` or `resolve`. */
  play(move: Move): Position {
    const board = this.apply(move);
    const moving = this.board[move.from]! & 7;
    const capture = move.castle === undefined && this.board[move.to] !== 0;
    const kings: [Square, Square] = [this.kings[0], this.kings[1]];
    const castling = { ...this.castling };
    if (moving === KING) {
      kings[this.turn === 'w' ? 0 : 1] = move.to;
      castling[`${this.turn}k`] = -1;
      castling[`${this.turn}q`] = -1;
    }
    for (const right of ['wk', 'wq', 'bk', 'bq'] as const) if (castling[right] === move.from || castling[right] === move.to) castling[right] = -1;
    const double = moving === PAWN && Math.abs(move.to - move.from) === 16;
    return new Position(
      board, opposite(this.turn), castling, double ? (move.from + move.to) / 2 : -1,
      moving === PAWN || capture ? 0 : this.halfmoves + 1,
      this.fullmoves + (this.turn === 'b' ? 1 : 0), kings,
    );
  }

  /** Same position with the other side to move; used to detect threats. Null while in check. */
  pass(): Position | null {
    if (this.inCheck()) return null;
    return new Position(this.board, opposite(this.turn), this.castling, -1, this.halfmoves, this.fullmoves, this.kings);
  }

  /**
   * Finds the legal move meant by a pair of squares. Castling accepts the king's
   * destination, or the king dropped on its own rook as Chess960 requires.
   */
  resolve(from: Square, to: Square, promotion?: PromotionType): Move | null {
    const moves = this.legalMoves(from);
    const onRook = moves.find((m) => m.castle === to);
    if (onRook) return onRook;
    const matches = moves.filter((m) => m.to === to);
    const plain = matches.find((m) => m.castle === undefined && m.promotion === promotion);
    if (plain) return plain;
    // A king step and a castle can share a destination in Chess960: the step wins, the rook drop castles.
    return matches.find((m) => m.castle !== undefined && from !== to) ?? null;
  }

  needsPromotion(from: Square, to: Square): boolean {
    return this.legalMoves(from).some((m) => m.to === to && m.promotion !== undefined);
  }

  isCapture(move: Move): boolean {
    return move.enPassant !== undefined || (move.castle === undefined && this.board[move.to] !== 0);
  }

  isCheckmate(): boolean {
    return this.inCheck() && !this.hasLegalMove();
  }

  isStalemate(): boolean {
    return !this.inCheck() && !this.hasLegalMove();
  }

  /**
   * True when `color` could not deliver mate by any sequence of legal moves,
   * the opponent's worst play included (FIDE 6.9).
   */
  cannotWin(color: Color): boolean {
    const own: PieceType[] = [];
    const foe: PieceType[] = [];
    const bishopShades = new Set<number>();
    let knights = 0;
    let pawns = 0;
    for (const { square, piece } of this.pieces()) {
      if (piece.type === 'k') continue;
      (piece.color === color ? own : foe).push(piece.type);
      if (piece.type === 'b') bishopShades.add(squareShade(square));
      if (piece.type === 'n') knights++;
      if (piece.type === 'p') pawns++;
    }
    if (own.length === 0) return true;
    if (own.every((t) => t === 'n')) {
      // A lone knight needs a foreign blocker other than a queen to mate.
      if (own.length === 1 && foe.every((t) => t === 'q')) return true;
    } else if (own.every((t) => t === 'b')) {
      if (bishopShades.size === 1 && knights === 0 && pawns === 0) return true;
    }
    return this.isSealed();
  }

  /** Neither side can ever mate (FIDE 5.2.2). */
  isDead(): boolean {
    return this.cannotWin('w') && this.cannotWin('b');
  }

  /**
   * Kings and mutually blocked pawns only, with neither king able to reach a
   * capture. General dead-position detection is intractable; this covers the
   * case that occurs in practice and never returns a false positive.
   */
  private isSealed(): boolean {
    const pawnControl: [Set<Square>, Set<Square>] = [new Set(), new Set()];
    for (const { square, piece } of this.pieces()) {
      if (piece.type === 'k') continue;
      if (piece.type !== 'p') return false;
      const ahead = square + (piece.color === 'w' ? 8 : -8);
      if ((this.board[ahead]! & 7) !== PAWN) return false;
      const slot = piece.color === 'w' ? 0 : 1;
      for (const target of PAWN_ATTACKS[slot]![square]!) {
        pawnControl[slot].add(target);
        if (this.board[target] === code(opposite(piece.color), 'p')) return false;
      }
    }
    if (this.legalEnPassant() !== -1) return false;
    for (const color of ['w', 'b'] as const) {
      const guarded = pawnControl[color === 'w' ? 1 : 0];
      const seen = new Set<Square>([this.king(color)]);
      const queue = [this.king(color)];
      while (queue.length) {
        for (const next of KING_MOVES[queue.pop()!]!) {
          if (seen.has(next) || guarded.has(next)) continue;
          const v = this.board[next]!;
          if (v === code(opposite(color), 'p')) return false;
          if (v === code(color, 'p')) continue;
          seen.add(next);
          queue.push(next);
        }
      }
    }
    return true;
  }

  perft(depth: number): number {
    const moves = this.legalMoves();
    if (depth <= 1) return depth === 0 ? 1 : moves.length;
    let nodes = 0;
    for (const move of moves) nodes += this.play(move).perft(depth - 1);
    return nodes;
  }
}
