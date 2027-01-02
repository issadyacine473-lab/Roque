import { toSan, toUci } from './notation.ts';
import { Position, START_FEN } from './position.ts';
import { opposite, type Color, type Move } from './types.ts';

export type Result = '1-0' | '0-1' | '1/2-1/2';
export type EndReason =
  | 'checkmate' | 'stalemate' | 'deadPosition' | 'fivefoldRepetition' | 'seventyFiveMoves'
  | 'threefoldRepetition' | 'fiftyMoves' | 'agreement' | 'resignation' | 'timeout'
  | 'timeoutInsufficientMaterial' | 'abandonment';

export interface Outcome {
  result: Result;
  winner: Color | null;
  reason: EndReason;
}

export type DrawClaim = 'threefoldRepetition' | 'fiftyMoves';

export interface PlayedMove {
  move: Move;
  san: string;
  uci: string;
  position: Position;
}

export const win = (winner: Color, reason: EndReason): Outcome => ({ result: winner === 'w' ? '1-0' : '0-1', winner, reason });
export const draw = (reason: EndReason): Outcome => ({ result: '1/2-1/2', winner: null, reason });

/** A played line with the history that repetition and move-count rules depend on. */
export class Game {
  readonly start: Position;
  readonly startFen: string;
  readonly chess960: boolean;
  private readonly played: PlayedMove[] = [];
  private readonly keys: string[];
  private ended: Outcome | null;

  constructor(options: { fen?: string; chess960?: boolean } = {}) {
    this.start = Position.fromFen(options.fen ?? START_FEN);
    this.startFen = this.start.toFen();
    this.chess960 = options.chess960 ?? false;
    this.keys = [this.start.key()];
    this.ended = this.automaticOutcome();
  }

  static fromUci(moves: readonly string[], options: { fen?: string; chess960?: boolean } = {}): Game {
    const game = new Game(options);
    for (const uci of moves) {
      const from = uci.slice(0, 2);
      const to = uci.slice(2, 4);
      const move = game.position.resolve(
        (from.charCodeAt(0) - 97) + (from.charCodeAt(1) - 49) * 8, (to.charCodeAt(0) - 97) + (to.charCodeAt(1) - 49) * 8,
        uci[4] as 'q' | undefined);
      if (!move) throw new Error(`illegal move ${uci} at ply ${game.ply}`);
      game.play(move);
    }
    return game;
  }

  get position(): Position {
    return this.played.at(-1)?.position ?? this.start;
  }
  get turn(): Color {
    return this.position.turn;
  }
  get ply(): number {
    return this.played.length;
  }
  get history(): readonly PlayedMove[] {
    return this.played;
  }
  get outcome(): Outcome | null {
    return this.ended;
  }
  positionAt(ply: number): Position {
    return ply === 0 ? this.start : this.played[ply - 1]!.position;
  }

  play(move: Move): PlayedMove {
    if (this.ended) throw new Error('game is over');
    const before = this.position;
    const entry: PlayedMove = { move, san: toSan(before, move), uci: toUci(move, this.chess960), position: before.play(move) };
    this.played.push(entry);
    this.keys.push(entry.position.key());
    this.ended = this.automaticOutcome();
    return entry;
  }

  /** Removes plies from the end; only meaningful for casual play against the computer or locally. */
  undo(plies = 1): void {
    for (let i = 0; i < plies && this.played.length; i++) {
      this.played.pop();
      this.keys.pop();
    }
    this.ended = this.automaticOutcome();
  }

  repetitions(key = this.keys.at(-1)!): number {
    return this.keys.reduce((n, k) => n + (k === key ? 1 : 0), 0);
  }

  /** Endings the arbiter declares without a claim. Mate outranks the 75-move rule (FIDE 9.6.2). */
  private automaticOutcome(): Outcome | null {
    const position = this.position;
    if (!position.hasLegalMove()) return position.inCheck() ? win(opposite(position.turn), 'checkmate') : draw('stalemate');
    if (position.isDead()) return draw('deadPosition');
    if (this.repetitions() >= 5) return draw('fivefoldRepetition');
    if (position.halfmoves >= 150) return draw('seventyFiveMoves');
    return null;
  }

  /**
   * Draw the side to move may claim now, or by announcing `intended`
   * (FIDE 9.2.1 and 9.3.1 allow both).
   */
  claimableDraw(intended?: Move): DrawClaim | null {
    if (this.ended) return null;
    if (this.repetitions() >= 3) return 'threefoldRepetition';
    if (this.position.halfmoves >= 100) return 'fiftyMoves';
    if (intended) {
      const next = this.position.play(intended);
      if (this.repetitions(next.key()) >= 2) return 'threefoldRepetition';
      if (next.halfmoves >= 100) return 'fiftyMoves';
    }
    return null;
  }

  claimDraw(intended?: Move): Outcome | null {
    const reason = this.claimableDraw(intended);
    return reason ? (this.ended = draw(reason)) : null;
  }

  resign(color: Color): Outcome {
    return (this.ended ??= win(opposite(color), 'resignation'));
  }

  agreeDraw(): Outcome {
    return (this.ended ??= draw('agreement'));
  }

  /** Flag fall: a draw when the opponent has no possible mate. */
  flag(color: Color): Outcome {
    return (this.ended ??= this.position.cannotWin(opposite(color)) ? draw('timeoutInsufficientMaterial') : win(opposite(color), 'timeout'));
  }

  abandon(color: Color): Outcome {
    return (this.ended ??= this.position.cannotWin(opposite(color)) ? draw('abandonment') : win(opposite(color), 'abandonment'));
  }

  /** Restores an ending decided elsewhere (server, archive). */
  conclude(outcome: Outcome): void {
    this.ended = outcome;
  }
}

const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 } as const;

export interface Material {
  /** Net extra pieces per side, e.g. white is up a knight, black two pawns. */
  surplus: Record<Color, Partial<Record<'p' | 'n' | 'b' | 'r' | 'q', number>>>;
  /** Positive when white leads, in pawns. */
  balance: number;
}

export function materialOf(position: Position): Material {
  const counts = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  let balance = 0;
  for (const { piece } of position.pieces()) {
    if (piece.type === 'k') continue;
    const sign = piece.color === 'w' ? 1 : -1;
    counts[piece.type] += sign;
    balance += sign * VALUES[piece.type];
  }
  const surplus: Material['surplus'] = { w: {}, b: {} };
  for (const type of ['q', 'r', 'b', 'n', 'p'] as const) {
    if (counts[type] > 0) surplus.w[type] = counts[type];
    if (counts[type] < 0) surplus.b[type] = -counts[type];
  }
  return { surplus, balance };
}
