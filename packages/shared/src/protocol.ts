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

export const clientMessage = z.discriminatedUnion('t', [
  z.object({ t: z.literal('hello'), v: z.number(), token: z.string().max(4096).optional() }),
  z.object({ t: z.literal('ping'), at: z.number() }),
  z.object({ t: z.literal('seek'), setup: gameSetup }),
  z.object({ t: z.literal('unseek') }),
  z.object({ t: z.literal('challenge'), setup: gameSetup, to: z.string().max(40).optional() }),
  z.object({ t: z.literal('acceptChallenge'), id }),
  z.object({ t: z.literal('declineChallenge'), id }),
  z.object({ t: z.literal('cancelChallenge'), id }),
  z.object({ t: z.literal('watchChallenge'), id }),
  z.object({ t: z.literal('join'), game: id }),
  z.object({ t: z.literal('leave'), game: id }),
  z.object({ t: z.literal('watchLive') }),
  z.object({ t: z.literal('unwatchLive') }),
  z.object({ t: z.literal('listMyGames') }),
  /** `ply` makes a retransmitted move idempotent; `lag` is the client's own round-trip estimate. */
  z.object({ t: z.literal('move'), game: id, uci, ply: z.number().int().min(0).max(1200), lag: z.number().min(0).max(5000).optional() }),
  z.object({ t: z.literal('resign'), game: id }),
  z.object({ t: z.literal('abort'), game: id }),
  z.object({ t: z.literal('offerDraw'), game: id }),
  z.object({ t: z.literal('answerDraw'), game: id, accept: z.boolean() }),
  z.object({ t: z.literal('claimDraw'), game: id, uci: uci.optional() }),
  z.object({ t: z.literal('claimAbandon'), game: id }),
  z.object({ t: z.literal('rematch'), game: id, accept: z.boolean() }),
  z.object({ t: z.literal('chat'), game: id, text: z.string().trim().min(1).max(200) }),
]);
export type ClientMessage = z.infer<typeof clientMessage>;
/** As written by clients: defaults may be left out. */
export type ClientMessageInput = z.input<typeof clientMessage>;

export interface PlayerView {
  id: string;
  name: string;
  guest: boolean;
  rating?: number;
  provisional?: boolean;
  country?: string;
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
  white: PlayerView;
  black: PlayerView;
  you: 'w' | 'b' | null;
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
  presence: { w: boolean; b: boolean };
  ratingChange: { w: RatingChange; b: RatingChange } | null;
  createdAt: number;
  /** Plies hidden from spectators by the broadcast delay. */
  delayed: boolean;
  /** Current number of spectators watching (players excluded). */
  spectators: number;
}

export interface LiveGameSummary {
  id: string;
  white: PlayerView;
  black: PlayerView;
  variant: 'standard' | 'chess960';
  category: (typeof RATING_CATEGORIES)[number];
  timeControl: string;
  rated: boolean;
  plies: number;
  spectators: number;
  createdAt: number;
}

export interface MyGameSummary {
  id: string;
  white: PlayerView;
  black: PlayerView;
  you: 'w' | 'b';
  turn: 'w' | 'b';
  variant: 'standard' | 'chess960';
  category: (typeof RATING_CATEGORIES)[number];
  timeControl: string;
  rated: boolean;
  plies: number;
  clock: ClockView;
  createdAt: number;
}

export interface ChallengeView {
  id: string;
  from: PlayerView;
  to: PlayerView | null;
  setup: GameSetup;
  createdAt: number;
}

export type ErrorCode =
  | 'badMessage' | 'upgrade' | 'auth' | 'rateLimited' | 'notFound' | 'notYourTurn' | 'illegalMove' | 'notPlayer'
  | 'gameOver' | 'ratedNeedsAccount' | 'alreadyPlaying' | 'ownChallenge' | 'blocked' | 'badSetup' | 'notAllowed' | 'internal';

export type ServerMessage =
  | { t: 'welcome'; v: number; you: PlayerView; now: number; activeGames: string[]; token?: string }
  | { t: 'pong'; at: number; now: number }
  | { t: 'seeking'; since: number; setup: GameSetup }
  | { t: 'seekEnded'; reason: 'matched' | 'cancelled' | 'expired' }
  | { t: 'matched'; game: string }
  | { t: 'challengeCreated'; challenge: ChallengeView }
  | { t: 'challenge'; challenge: ChallengeView }
  | { t: 'challengeEnded'; id: string; reason: 'accepted' | 'declined' | 'cancelled' | 'expired'; game?: string }
  | { t: 'game'; game: GameView }
  | { t: 'move'; game: string; ply: number; uci: string; clock: ClockView; drawOffer: 'w' | 'b' | null }
  | { t: 'moveRejected'; game: string; ply: number; code: ErrorCode }
  | { t: 'ended'; game: GameView }
  | { t: 'offers'; game: string; drawOffer: 'w' | 'b' | null; rematchOffer: 'w' | 'b' | null; rematchId: string | null }
  | { t: 'presence'; game: string; w: boolean; b: boolean; /** ms until an absent opponent's game can be claimed */ claimIn: number | null }
  | { t: 'spectators'; game: string; count: number }
  | { t: 'liveGames'; games: LiveGameSummary[] }
  | { t: 'myGames'; games: MyGameSummary[] }
  | { t: 'chat'; game: string; from: string; text: string; at: number }
  | { t: 'notify'; kind: string }
  | { t: 'error'; code: ErrorCode; re?: string };
