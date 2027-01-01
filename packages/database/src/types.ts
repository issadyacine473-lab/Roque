import type { Rating } from '@roque/ratings';
import type { ClockView, GameView, PlayerView, RatingCategory, RatingChange } from '@roque/shared';

export interface Profile {
  id: string;
  handle: string;
  displayName: string;
  avatar: string;
  banner: string;
  country: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface ProfilePatch {
  handle?: string;
  displayName?: string;
  avatar?: string;
  banner?: string;
  country?: string | null;
}

export interface CategoryRating extends Rating {
  userId: string;
  category: RatingCategory;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  peak: number;
  updatedAt: number;
}

/** Persistent online game state, matching the realtime server's SavedGame shape. */
export interface SavedOnlineGame {
  v: 1;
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
  rematchId: string | null;
  ratingChange?: { w: RatingChange; b: RatingChange } | null;
  createdAt: number;
}

export interface RatedSettlement {
  white: CategoryRating;
  black: CategoryRating;
  change: { w: RatingChange; b: RatingChange };
}

export interface Database {
  getProfile(id: string): Promise<Profile | null>;
  getProfileByHandle(handle: string): Promise<Profile | null>;
  upsertProfile(id: string, patch: ProfilePatch): Promise<Profile>;
  getRating(userId: string, category: RatingCategory): Promise<CategoryRating | null>;
  getRatings(userId: string): Promise<CategoryRating[]>;
  listBlocks(blockerId: string): Promise<string[]>;
  isBlocked(a: string, b: string): Promise<boolean>;
  block(blockerId: string, blockedId: string): Promise<void>;
  unblock(blockerId: string, blockedId: string): Promise<void>;
  saveGame(game: SavedOnlineGame): Promise<void>;
  findGame(id: string): Promise<SavedOnlineGame | null>;
  unfinishedGames(): Promise<SavedOnlineGame[]>;
  settleRatedGame(game: SavedOnlineGame): Promise<RatedSettlement | null>;
  close(): Promise<void>;
}
