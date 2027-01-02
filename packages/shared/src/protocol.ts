import { z } from 'zod';
import { parseTimeControl, RATING_CATEGORIES } from './time.ts';

const id = z.string().regex(/^[A-Za-z0-9_-]{6,40}$/);
const uci = z.string().regex(/^[a-h][1-8][a-h][1-8][nbrq]?$/);
const timeControl = z.string().refine((text) => parseTimeControl(text) !== null, 'time control');
export const colorChoice = z.enum(['white', 'black', 'random']);
export const variant = z.enum(['standard', 'chess960']);

export const gameSetup = z.object({
  timeControl,
  variant: variant.default('standard'),
  rated: z.boolean().default(false),
  color: colorChoice.default('random'),
  /** Custom start, casual only. */
  fen: z.string().max(100).optional(),
});
export type GameSetup = z.infer<typeof gameSetup>;

/** One question, one answer. Whatever happens in between arrives on the channels. */
export const clientMessage = z.discriminatedUnion('t', [
  z.object({ t: z.literal('hello') }),
  /** Repeated every few seconds while searching: a silent search is forgotten. */
  z.object({ t: z.literal('seek'), setup: gameSetup }),
  z.object({ t: z.literal('unseek') }),
  z.object({ t: z.literal('challenge'), setup: gameSetup, to: z.string().max(40).optional() }),
  z.object({ t: z.literal('acceptChallenge'), id }),
  z.object({ t: z.literal('declineChallenge'), id }),
  z.object({ t: z.literal('cancelChallenge'), id }),
  z.object({ t: z.literal('watchChallenge'), id }),
  z.object({ t: z.literal('join'), game: id }),
  /** `ply` makes a repeated move harmless; `lag` is the client's own round-trip estimate. */
  z.object({ t: z.literal('move'), game: id, uci, ply: z.number().int().min(0).max(1200), lag: z.number().min(0).max(5000).optional() }),
  z.object({ t: z.literal('resign'), game: id }),
  z.object({ t: z.literal('abort'), game: id }),
  z.object({ t: z.literal('offerDraw'), game: id }),
  z.object({ t: z.literal('answerDraw'), game: id, accept: z.boolean() }),
  z.object({ t: z.literal('claimDraw'), game: id, uci: uci.optional() }),
  z.object({ t: z.literal('claimAbandon'), game: id }),
  /** "Time seems to be up": the server checks. */
  z.object({ t: z.literal('flag'), game: id }),
  z.object({ t: z.literal('rematch'), game: id, accept: z.boolean() }),
  z.object({ t: z.literal('signup'), name: z.string().max(40), password: z.string().min(8).max(72), avatar: z.string().max(40).optional() }),
  z.object({ t: z.literal('recover'), name: z.string().max(40), code: z.string().max(60), password: z.string().min(8).max(72) }),
  /** A new recovery code; the former stops working. */
  z.object({ t: z.literal('recoveryCode') }),
  z.object({ t: z.literal('deleteAccount'), name: z.string().max(40) }),
  z.object({ t: z.literal('sweep'), secret: z.string().max(100) }),
]);
export type ClientMessage = z.infer<typeof clientMessage>;
/** As written by clients: defaults may be left out. */
export type ClientMessageInput = z.input<typeof clientMessage>;

export interface PlayerView {
  id: string;
  /** Empty once the account is deleted. */
  name: string;
  guest: boolean;
  avatar?: string;
  rating?: number;
  provisional?: boolean;
}

export interface ClockView {
  /** Milliseconds left per side at `at`. */
  w: number;
  b: number;
  /** Side whose clock is running, null before the first moves and after the end. */
  running: 'w' | 'b' | null;
  /** Server time in ms the values were taken at. */
  at: number;
}

export interface RatingChange {
  before: number;
  after: number;
}

export interface GameView {
  id: string;
  /** Grows with every change: an older view never replaces a newer one. */
  version: number;
  white: PlayerView;
  black: PlayerView;
  variant: 'standard' | 'chess960';
  category: (typeof RATING_CATEGORIES)[number];
  timeControl: string;
  rated: boolean;
  startFen: string;
  moves: string[];
  /** Seconds left after each ply. */
  clocks: number[];
  clock: ClockView;
  status: 'playing' | 'ended';
  outcome: { result: '1-0' | '0-1' | '1/2-1/2' | '*'; winner: 'w' | 'b' | null; reason: string } | null;
  drawOffer: 'w' | 'b' | null;
  rematchOffer: 'w' | 'b' | null;
  rematchId: string | null;
  ratingChange: { w: RatingChange; b: RatingChange } | null;
  createdAt: number;
}

export interface ChallengeView {
  id: string;
  from: PlayerView;
  to: PlayerView | null;
  setup: GameSetup;
  createdAt: number;
}

/** A game in progress, as listed for its players. */
export interface ActiveGame { id: string; live: boolean; yours: boolean; foe: PlayerView; timeControl: string; due: number; /** Pieces on the board now, for games over several days: the engine stays off this position. */ board: string | null }

export type ErrorCode =
  | 'badMessage' | 'auth' | 'rateLimited' | 'notFound' | 'notYourTurn' | 'illegalMove' | 'notPlayer' | 'gameOver' | 'ratedNeedsAccount'
  | 'alreadyPlaying' | 'ownChallenge' | 'blocked' | 'badSetup' | 'notAllowed' | 'nameTaken' | 'badName' | 'weakPassword' | 'badCode' | 'internal';

export type ServerMessage =
  | { t: 'welcome'; you: PlayerView; now: number; games: ActiveGame[]; challenges: ChallengeView[]; inbox: string; unread: number; token?: string }
  | { t: 'seeking' }
  | { t: 'matched'; game: string }
  | { t: 'challenge'; challenge: ChallengeView }
  | { t: 'challengeEnded'; id: string; reason: 'accepted' | 'declined' | 'cancelled' }
  | { t: 'game'; game: GameView }
  /** The opponent moved in a game played over several days. */
  | { t: 'turn'; game: string }
  | { t: 'notify'; kind: string }
  | { t: 'account'; recovery: string }
  | { t: 'done' }
  | { t: 'error'; code: ErrorCode; game?: GameView };
