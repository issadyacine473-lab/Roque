import { categoryOf, parseTimeControl, type RatingCategory } from '@roque/shared';
import { emptyRating, settleRated } from './ratings.ts';
import type { CategoryRating, Database, Profile, ProfilePatch, RatedSettlement, SavedOnlineGame } from './types.ts';

const ratingKey = (userId: string, category: RatingCategory) => `${userId}:${category}`;
const blockKey = (blockerId: string, blockedId: string) => `${blockerId}:${blockedId}`;

/** In-memory Database implementation for unit tests and local development without Postgres. */
export class MemoryDatabase implements Database {
  private readonly profiles = new Map<string, Profile>();
  private readonly ratings = new Map<string, CategoryRating>();
  private readonly games = new Map<string, SavedOnlineGame>();
  private readonly blocks = new Set<string>();
  private readonly settled = new Set<string>();

  constructor(private readonly now: () => number = Date.now) {}

  async getProfile(id: string): Promise<Profile | null> {
    return structuredClone(this.profiles.get(id) ?? null);
  }

  async getProfileByHandle(handle: string): Promise<Profile | null> {
    const target = handle.toLowerCase();
    for (const profile of this.profiles.values()) {
      if (profile.handle.toLowerCase() === target) return structuredClone(profile);
    }
    return null;
  }

  async upsertProfile(id: string, patch: ProfilePatch): Promise<Profile> {
    const now = this.now();
    const existing = this.profiles.get(id);
    const nextHandle = patch.handle ?? existing?.handle ?? `player_${id.replace(/-/g, '').slice(0, 8)}`;
    for (const [otherId, other] of this.profiles) {
      if (otherId !== id && other.handle.toLowerCase() === nextHandle.toLowerCase()) {
        throw new Error(`handle already taken: ${nextHandle}`);
      }
    }
    const profile: Profile = {
      id,
      handle: nextHandle,
      displayName: patch.displayName ?? existing?.displayName ?? '',
      avatar: patch.avatar ?? existing?.avatar ?? 'n.w.emerald',
      banner: patch.banner ?? existing?.banner ?? 'cut',
      country: patch.country !== undefined ? patch.country : (existing?.country ?? null),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    this.profiles.set(id, profile);
    return structuredClone(profile);
  }

  async getRating(userId: string, category: RatingCategory): Promise<CategoryRating | null> {
    return structuredClone(this.ratings.get(ratingKey(userId, category)) ?? null);
  }

  async getRatings(userId: string): Promise<CategoryRating[]> {
    const out: CategoryRating[] = [];
    for (const rating of this.ratings.values()) {
      if (rating.userId === userId) out.push(structuredClone(rating));
    }
    return out;
  }

  async listBlocks(blockerId: string): Promise<string[]> {
    const prefix = `${blockerId}:`;
    const out: string[] = [];
    for (const key of this.blocks) {
      if (key.startsWith(prefix)) out.push(key.slice(prefix.length));
    }
    return out;
  }

  async isBlocked(a: string, b: string): Promise<boolean> {
    return this.blocks.has(blockKey(a, b)) || this.blocks.has(blockKey(b, a));
  }

  async block(blockerId: string, blockedId: string): Promise<void> {
    if (blockerId === blockedId) return;
    this.blocks.add(blockKey(blockerId, blockedId));
  }

  async unblock(blockerId: string, blockedId: string): Promise<void> {
    this.blocks.delete(blockKey(blockerId, blockedId));
  }

  async saveGame(game: SavedOnlineGame): Promise<void> {
    this.games.set(game.id, structuredClone(game));
  }

  async findGame(id: string): Promise<SavedOnlineGame | null> {
    return structuredClone(this.games.get(id) ?? null);
  }

  async unfinishedGames(): Promise<SavedOnlineGame[]> {
    return [...this.games.values()].filter((g) => !g.outcome).map((g) => structuredClone(g));
  }

  async settleRatedGame(game: SavedOnlineGame): Promise<RatedSettlement | null> {
    if (!game.rated || game.white.guest || game.black.guest) return null;
    if (!game.outcome || game.outcome.result === '*' || game.moves.length < 2) return null;
    if (this.settled.has(game.id)) {
      const saved = this.games.get(game.id);
      if (saved?.ratingChange) {
        const tc = parseTimeControl(game.timeControl)!;
        const category = categoryOf(tc, game.variant);
        const white = this.ratings.get(ratingKey(game.white.id, category));
        const black = this.ratings.get(ratingKey(game.black.id, category));
        if (white && black) return { white: structuredClone(white), black: structuredClone(black), change: structuredClone(saved.ratingChange) };
      }
      return null;
    }
    const tc = parseTimeControl(game.timeControl);
    if (!tc) return null;
    const category = categoryOf(tc, game.variant);
    const now = this.now();
    const white = this.ratings.get(ratingKey(game.white.id, category)) ?? emptyRating(game.white.id, category, now);
    const black = this.ratings.get(ratingKey(game.black.id, category)) ?? emptyRating(game.black.id, category, now);
    const settlement = settleRated(white, black, game.outcome.winner, now);
    this.ratings.set(ratingKey(game.white.id, category), settlement.white);
    this.ratings.set(ratingKey(game.black.id, category), settlement.black);
    this.settled.add(game.id);
    this.games.set(game.id, structuredClone({ ...game, ratingChange: settlement.change }));
    return structuredClone(settlement);
  }

  async close(): Promise<void> {}
}
