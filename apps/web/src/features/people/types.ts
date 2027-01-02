import type { GameView, PlayerView, RatingCategory, RatingChange } from '@roque/shared';

export interface Scores { rating: number; deviation: number; games: number; wins: number; draws: number; losses: number; best: number; at: number }
export interface Person { name: string; avatar: string }
export interface Friend extends Person { id: string; online: boolean; seen: number; playing: string | null }
export interface PublicPlayer extends Person {
  id: string; bio: string; since: number; online: boolean; playing: string | null; followers: number; following: number;
  ratings: Partial<Record<RatingCategory, Scores>>;
  you: { follows: boolean; followed: boolean; blocks: boolean };
}
export interface GameCard {
  id: string; white: PlayerView; black: PlayerView; avatars: { w: string | null; b: string | null }; timeControl: string; category: RatingCategory; rated: boolean;
  outcome: GameView['outcome']; change: { w: RatingChange; b: RatingChange } | null; plies: number; at: number; kudos: number; liked: boolean;
}
export interface Ranked extends Person { rating: number; games: number }
export interface Notice { id: number; kind: 'follow' | 'kudos' | 'challenge' | 'game'; name: string | null; avatar: string | null; ref: string | null; at: number; read: boolean; open: boolean }
