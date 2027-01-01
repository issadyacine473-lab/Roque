import { chess960Fen, Game, opposite, parseUci, type Color } from '@roque/chess-core';
import { categoryOf, parseTimeControl, type ClockView, type ErrorCode, type GameView, type PlayerView, type TimeControl } from '@roque/shared';
import type { SavedGame } from './store.ts';

const DAY = 86_400_000;
/** Lag given back per move never exceeds this, whatever the client reports. */
const MAX_LAG = 300;
/** Plies to wait before offering a draw again. */
const OFFER_GAP = 6;

export interface RoomSetup { id: string; white: PlayerView; black: PlayerView; variant: 'standard' | 'chess960'; timeControl: string; rated: boolean; fen?: string; now: number }

/** One game: rules, clocks and offers. It knows nothing of sockets or timers. */
export class Room {
  readonly control: TimeControl;
  readonly game: Game;
  drawOffer: Color | null = null;
  rematchOffer: Color | null = null;
  /** When each side lost its last connection. */
  readonly away: Record<Color, number | null> = { w: null, b: null };
  private readonly offeredAt: Record<Color, number> = { w: -OFFER_GAP, b: -OFFER_GAP };

  private constructor(readonly saved: SavedGame, game: Game) {
    this.game = game;
    this.control = parseTimeControl(saved.timeControl)!;
  }

  static create({ now, fen, ...setup }: RoomSetup): Room {
    const start = setup.variant === 'chess960' ? chess960Fen(Math.floor(Math.random() * 960)) : fen;
    const game = new Game({ fen: start, chess960: setup.variant === 'chess960' });
    const control = parseTimeControl(setup.timeControl)!, each = control.days ? control.days * DAY : control.initial! * 1000;
    return new Room({ v: 1, ...setup, startFen: game.startFen, moves: [], clocks: [], clock: { w: each, b: each, running: control.days ? game.turn : null, at: now }, outcome: null, rematchId: null, createdAt: now }, game);
  }

  static restore(saved: SavedGame, now: number): Room {
    const game = Game.fromUci(saved.moves, { fen: saved.startFen, chess960: saved.variant === 'chess960' });
    const room = new Room(saved, game);
    // The server was away, not the players: a live clock resumes where it stood.
    if (!saved.outcome && !room.control.days) saved.clock.at = now;
    return room;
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
    if (this.drawOffer === opposite(color)) this.drawOffer = null;
    if (game.outcome) this.end(game.outcome, now);
    return null;
  }

  flag(color: Color, now: number): void { this.end(this.game.flag(color), now); }
  resign(color: Color, now: number): void { this.end(this.game.resign(color), now); }
  abandon(color: Color, now: number): void { this.end(this.game.abandon(color), now); }
  abort(now: number): void { this.end({ result: '*', winner: null, reason: 'aborted' }, now); }

  offerDraw(color: Color, now: number): boolean {
    if (this.drawOffer === opposite(color)) { this.end(this.game.agreeDraw(), now); return true; }
    const ply = this.saved.moves.length;
    if (this.drawOffer === color || ply < 2 || ply - this.offeredAt[color] < OFFER_GAP) return false;
    this.drawOffer = color;
    this.offeredAt[color] = ply;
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
    this.drawOffer = null;
  }

  view(userId: string | null, now: number, present: (color: Color) => boolean, spectators = 0): GameView {
    const { saved } = this;
    const you = userId ? this.colorOf(userId) : null;
    const delayed = !this.over && saved.rated && you === null && saved.moves.length > 2;
    const shown = delayed ? saved.moves.length - 2 : saved.moves.length;
    return {
      id: saved.id, white: saved.white, black: saved.black, you, variant: saved.variant, category: categoryOf(this.control, saved.variant),
      timeControl: saved.timeControl, rated: saved.rated, startFen: saved.startFen,
      moves: delayed ? saved.moves.slice(0, shown) : saved.moves,
      clocks: delayed ? saved.clocks.slice(0, shown) : saved.clocks,
      clock: this.clockAt(now), status: this.over ? 'ended' : 'playing', outcome: saved.outcome,
      drawOffer: this.drawOffer, rematchOffer: this.rematchOffer, rematchId: saved.rematchId,
      presence: { w: present('w'), b: present('b') }, ratingChange: saved.ratingChange ?? null,
      createdAt: saved.createdAt, delayed, spectators,
    };
  }
}
