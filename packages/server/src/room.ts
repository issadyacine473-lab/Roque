import { chess960Fen, Game, opposite, parseUci, type Color } from '@roque/chess-core';
import { categoryOf, parseTimeControl, speedOf, type ClockView, type ErrorCode, type GameView, type PlayerView, type RatingChange, type TimeControl } from '@roque/shared';

const DAY = 86_400_000;
/** Lag given back per move never exceeds this, whatever the client reports. */
const MAX_LAG = 300;
/** Plies to wait before offering a draw again. */
const OFFER_GAP = 6;

/** All that is needed to rebuild a game; the position is always replayed from the moves. */
export interface SavedGame {
  v: 2;
  id: string;
  white: PlayerView;
  black: PlayerView;
  variant: 'standard' | 'chess960';
  timeControl: string;
  rated: boolean;
  startFen: string;
  moves: string[];
  clocks: number[];
  clock: ClockView;
  outcome: GameView['outcome'];
  drawOffer: Color | null;
  /** Ply of each side's last draw offer. */
  offered: Record<Color, number>;
  rematchOffer: Color | null;
  rematchId: string | null;
  ratingChange: { w: RatingChange; b: RatingChange } | null;
  createdAt: number;
}

export interface RoomSetup { id: string; white: PlayerView; black: PlayerView; variant: 'standard' | 'chess960'; timeControl: string; rated: boolean; fen?: string; now: number }

/** One game: rules, clocks and offers. It knows nothing of the network or the database. */
export class Room {
  readonly control: TimeControl;
  readonly game: Game;

  private constructor(readonly saved: SavedGame, game: Game) {
    this.game = game;
    this.control = parseTimeControl(saved.timeControl)!;
  }

  static create({ now, fen, ...setup }: RoomSetup): Room {
    const start = setup.variant === 'chess960' ? chess960Fen(Math.floor(Math.random() * 960)) : fen;
    const game = new Game({ fen: start, chess960: setup.variant === 'chess960' });
    const control = parseTimeControl(setup.timeControl)!, each = control.days ? control.days * DAY : control.initial! * 1000;
    return new Room({ v: 2, ...setup, startFen: game.startFen, moves: [], clocks: [], clock: { w: each, b: each, running: control.days ? game.turn : null, at: now }, outcome: null, drawOffer: null, offered: { w: -OFFER_GAP, b: -OFFER_GAP }, rematchOffer: null, rematchId: null, ratingChange: null, createdAt: now }, game);
  }

  static restore(saved: SavedGame): Room {
    return new Room(saved, Game.fromUci(saved.moves, { fen: saved.startFen, chess960: saved.variant === 'chess960' }));
  }

  get id(): string { return this.saved.id; }
  get over(): boolean { return this.saved.outcome !== null; }
  get live(): boolean { return !this.control.days; }
  colorOf(userId: string): Color | null { return this.saved.white.id === userId ? 'w' : this.saved.black.id === userId ? 'b' : null; }
  player(color: Color): PlayerView { return color === 'w' ? this.saved.white : this.saved.black; }

  left(color: Color, now: number): number {
    const { clock } = this.saved;
    return clock[color] - (clock.running === color ? now - clock.at : 0);
  }
  clockAt(now: number): ClockView {
    return { w: Math.max(0, this.left('w', now)), b: Math.max(0, this.left('b', now)), running: this.saved.clock.running, at: now };
  }

  /** A legal move in turn is played; anything else says why not. */
  move(color: Color, uci: string, ply: number, lag: number, now: number): ErrorCode | 'known' | 'flag' | null {
    const { saved, game } = this;
    if (this.over) return 'gameOver';
    if (ply < saved.moves.length) return saved.moves[ply] === uci ? 'known' : 'illegalMove';
    if (ply > saved.moves.length || game.turn !== color) return 'notYourTurn';
    const { clock } = saved;
    const spent = clock.running === color ? Math.max(0, now - clock.at - Math.min(lag, MAX_LAG)) : 0;
    const left = clock[color] - spent;
    if (clock.running === color && left <= 0) return 'flag';
    const move = parseUci(game.position, uci);
    if (!move) return 'illegalMove';
    const played = game.play(move);
    saved.moves.push(played.uci);
    if (this.control.days) clock[color] = this.control.days * DAY;
    // The first move of each side is free.
    else clock[color] = left + (clock.running === color ? this.control.increment! * 1000 : 0);
    saved.clocks.push(Math.round((this.control.days ? left : clock[color]) / 100) / 10);
    clock.at = now;
    clock.running = this.control.days || saved.moves.length >= 2 ? game.turn : null;
    if (saved.drawOffer === opposite(color)) saved.drawOffer = null;
    if (game.outcome) this.end(game.outcome, now);
    return null;
  }

  flag(color: Color, now: number): void { this.end(this.game.flag(color), now); }
  resign(color: Color, now: number): void { this.end(this.game.resign(color), now); }
  abandon(color: Color, now: number): void { this.end(this.game.abandon(color), now); }
  abort(now: number): void { this.end({ result: '*', winner: null, reason: 'aborted' }, now); }

  offerDraw(color: Color, now: number): boolean {
    if (this.saved.drawOffer === opposite(color)) { this.end(this.game.agreeDraw(), now); return true; }
    const ply = this.saved.moves.length;
    if (this.saved.drawOffer === color || ply < 2 || ply - this.saved.offered[color] < OFFER_GAP) return false;
    this.saved.drawOffer = color;
    this.saved.offered[color] = ply;
    return true;
  }
  claimDraw(color: Color, uci: string | undefined, now: number): boolean {
    if (this.game.turn !== color) return false;
    const intended = uci ? parseUci(this.game.position, uci) : undefined;
    const outcome = intended === null ? null : this.game.claimDraw(intended);
    if (outcome) this.end(outcome, now);
    return outcome !== null;
  }

  private end(outcome: NonNullable<GameView['outcome']>, now: number): void {
    if (this.over) return;
    this.saved.clock = { ...this.clockAt(now), running: null };
    this.saved.outcome = outcome;
    this.saved.drawOffer = null;
  }

  /** When the game ends by itself if nobody does anything: the clock, or the patience for a first move. */
  due(): number {
    const { running, at } = this.saved.clock;
    return running ? at + this.saved.clock[running] : at + (speedOf(this.control) === 'bullet' ? 20_000 : 40_000);
  }

  view(version: number, now: number): GameView {
    const { v, offered, ...saved } = this.saved;
    return { ...saved, version, category: categoryOf(this.control, saved.variant), clock: this.clockAt(now), status: this.over ? 'ended' : 'playing' };
  }
}
