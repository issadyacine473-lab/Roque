import { categoryOf, parseTimeControl, type ClockView, type GameView, type RatingCategory, type RatingChange } from '@roque/shared';
import pg from 'pg';
import { emptyRating, settleRated } from './ratings.ts';
import type { CategoryRating, Database, Profile, ProfilePatch, RatedSettlement, SavedOnlineGame } from './types.ts';

interface ProfileRow {
  id: string;
  handle: string;
  display_name: string;
  avatar: string;
  banner: string;
  country: string | null;
  created_at: Date;
  updated_at: Date;
}

interface RatingRow {
  user_id: string;
  category: RatingCategory;
  rating: number;
  deviation: number;
  volatility: number;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  peak: number;
  updated_at: Date;
}

interface GameRow {
  id: string;
  white_id: string | null;
  black_id: string | null;
  white_guest: string | null;
  black_guest: string | null;
  white_name: string;
  black_name: string;
  variant: 'standard' | 'chess960';
  category: RatingCategory;
  time_control: string;
  rated: boolean;
  start_fen: string;
  moves: string[];
  clocks: number[];
  clock: ClockView;
  status: 'playing' | 'ended';
  outcome: GameView['outcome'];
  rating_change: { w: RatingChange; b: RatingChange } | null;
  rematch_id: string | null;
  created_at: Date;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const toProfile = (r: ProfileRow): Profile => ({
  id: r.id,
  handle: r.handle,
  displayName: r.display_name,
  avatar: r.avatar,
  banner: r.banner,
  country: r.country,
  createdAt: r.created_at.getTime(),
  updatedAt: r.updated_at.getTime(),
});
const toRating = (r: RatingRow): CategoryRating => ({
  userId: r.user_id,
  category: r.category,
  rating: Number(r.rating),
  deviation: Number(r.deviation),
  volatility: Number(r.volatility),
  games: Number(r.games),
  wins: Number(r.wins),
  draws: Number(r.draws),
  losses: Number(r.losses),
  peak: Number(r.peak),
  updatedAt: r.updated_at.getTime(),
});
const toGame = (r: GameRow): SavedOnlineGame => ({
  v: 1,
  id: r.id,
  white: r.white_id
    ? { id: r.white_id, name: r.white_name, guest: false }
    : { id: r.white_guest ?? 'g_unknown', name: r.white_name, guest: true },
  black: r.black_id
    ? { id: r.black_id, name: r.black_name, guest: false }
    : { id: r.black_guest ?? 'g_unknown', name: r.black_name, guest: true },
  variant: r.variant,
  timeControl: r.time_control,
  rated: r.rated,
  startFen: r.start_fen,
  moves: r.moves,
  clocks: r.clocks.map(Number),
  clock: r.clock,
  outcome: r.outcome,
  rematchId: r.rematch_id,
  ratingChange: r.rating_change,
  createdAt: r.created_at.getTime(),
});

/** Postgres/Supabase-backed Database using pg.Pool and transactional Glicko-2 settlement. */
export class PostgresDatabase implements Database {
  private readonly pool: pg.Pool;

  constructor(connectionString: string, private readonly now: () => number = Date.now) {
    this.pool = new pg.Pool({ connectionString, max: 10, idleTimeoutMillis: 30_000 });
  }

  async getProfile(id: string): Promise<Profile | null> {
    if (!UUID_RE.test(id)) return null;
    const { rows } = await this.pool.query<ProfileRow>('select * from public.profiles where id = $1', [id]);
    return rows[0] ? toProfile(rows[0]) : null;
  }

  async getProfileByHandle(handle: string): Promise<Profile | null> {
    const { rows } = await this.pool.query<ProfileRow>('select * from public.profiles where lower(handle) = lower($1)', [handle]);
    return rows[0] ? toProfile(rows[0]) : null;
  }

  async upsertProfile(id: string, patch: ProfilePatch): Promise<Profile> {
    const handle = patch.handle ?? `player_${id.replace(/-/g, '').slice(0, 8)}`;
    const { rows } = await this.pool.query<ProfileRow>(
      `insert into public.profiles (id, handle, display_name, avatar, banner, country)
       values ($1, $2, coalesce($3, ''), coalesce($4, 'n.w.emerald'), coalesce($5, 'cut'), $6)
       on conflict (id) do update set
         handle = coalesce($7, public.profiles.handle),
         display_name = coalesce($3, public.profiles.display_name),
         avatar = coalesce($4, public.profiles.avatar),
         banner = coalesce($5, public.profiles.banner),
         country = case when $8 then $6 else public.profiles.country end
       returning *`,
      [
        id,
        handle,
        patch.displayName ?? null,
        patch.avatar ?? null,
        patch.banner ?? null,
        patch.country ?? null,
        patch.handle ?? null,
        patch.country !== undefined,
      ],
    );
    return toProfile(rows[0]!);
  }

  async getRating(userId: string, category: RatingCategory): Promise<CategoryRating | null> {
    if (!UUID_RE.test(userId)) return null;
    const { rows } = await this.pool.query<RatingRow>(
      'select * from public.ratings where user_id = $1 and category = $2',
      [userId, category],
    );
    return rows[0] ? toRating(rows[0]) : null;
  }

  async getRatings(userId: string): Promise<CategoryRating[]> {
    if (!UUID_RE.test(userId)) return [];
    const { rows } = await this.pool.query<RatingRow>('select * from public.ratings where user_id = $1', [userId]);
    return rows.map(toRating);
  }

  async listBlocks(blockerId: string): Promise<string[]> {
    if (!UUID_RE.test(blockerId)) return [];
    const { rows } = await this.pool.query<{ blocked_id: string }>(
      'select blocked_id from public.blocks where blocker_id = $1',
      [blockerId],
    );
    return rows.map((r) => r.blocked_id);
  }

  async isBlocked(a: string, b: string): Promise<boolean> {
    if (!UUID_RE.test(a) || !UUID_RE.test(b)) return false;
    const { rowCount } = await this.pool.query(
      'select 1 from public.blocks where (blocker_id = $1 and blocked_id = $2) or (blocker_id = $2 and blocked_id = $1) limit 1',
      [a, b],
    );
    return (rowCount ?? 0) > 0;
  }

  async block(blockerId: string, blockedId: string): Promise<void> {
    if (blockerId === blockedId) return;
    await this.pool.query(
      'insert into public.blocks (blocker_id, blocked_id) values ($1, $2) on conflict do nothing',
      [blockerId, blockedId],
    );
  }

  async unblock(blockerId: string, blockedId: string): Promise<void> {
    await this.pool.query('delete from public.blocks where blocker_id = $1 and blocked_id = $2', [blockerId, blockedId]);
  }

  async saveGame(game: SavedOnlineGame): Promise<void> {
    const tc = parseTimeControl(game.timeControl);
    const category = tc ? categoryOf(tc, game.variant) : 'blitz';
    const whiteId = !game.white.guest && UUID_RE.test(game.white.id) ? game.white.id : null;
    const blackId = !game.black.guest && UUID_RE.test(game.black.id) ? game.black.id : null;
    const whiteGuest = game.white.guest ? game.white.id : null;
    const blackGuest = game.black.guest ? game.black.id : null;
    await this.pool.query(
      `insert into public.games (
         id, white_id, black_id, white_guest, black_guest, white_name, black_name,
         variant, category, time_control, rated, start_fen, moves, clocks, clock,
         status, outcome, rating_change, rematch_id, created_at, ended_at
       ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
       on conflict (id) do update set
         moves = excluded.moves,
         clocks = excluded.clocks,
         clock = excluded.clock,
         status = excluded.status,
         outcome = excluded.outcome,
         rating_change = coalesce(excluded.rating_change, public.games.rating_change),
         rematch_id = excluded.rematch_id,
         ended_at = coalesce(public.games.ended_at, excluded.ended_at)`,
      [
        game.id,
        whiteId,
        blackId,
        whiteGuest,
        blackGuest,
        game.white.name,
        game.black.name,
        game.variant,
        category,
        game.timeControl,
        game.rated,
        game.startFen,
        game.moves,
        game.clocks,
        JSON.stringify(game.clock),
        game.outcome ? 'ended' : 'playing',
        game.outcome ? JSON.stringify(game.outcome) : null,
        game.ratingChange ? JSON.stringify(game.ratingChange) : null,
        game.rematchId,
        new Date(game.createdAt),
        game.outcome ? new Date(this.now()) : null,
      ],
    );
  }

  async findGame(id: string): Promise<SavedOnlineGame | null> {
    const { rows } = await this.pool.query<GameRow>('select * from public.games where id = $1', [id]);
    return rows[0] ? toGame(rows[0]) : null;
  }

  async unfinishedGames(): Promise<SavedOnlineGame[]> {
    const { rows } = await this.pool.query<GameRow>(
      "select * from public.games where status = 'playing' order by created_at asc",
    );
    return rows.map(toGame);
  }

  async settleRatedGame(game: SavedOnlineGame): Promise<RatedSettlement | null> {
    if (!game.rated || game.white.guest || game.black.guest) return null;
    if (!game.outcome || game.outcome.result === '*' || game.moves.length < 2) return null;
    if (!UUID_RE.test(game.white.id) || !UUID_RE.test(game.black.id)) return null;
    const tc = parseTimeControl(game.timeControl);
    if (!tc) return null;
    const category = categoryOf(tc, game.variant);
    const now = this.now();
    const client = await this.pool.connect();
    try {
      await client.query('begin');
      // Avoid duplicate settlement if a game finishes twice or replays on restart.
      const existing = await client.query<{ rating_change: { w: RatingChange; b: RatingChange } | null }>(
        'select rating_change from public.games where id = $1 for update',
        [game.id],
      );
      if (existing.rows[0]?.rating_change) {
        await client.query('commit');
        return null;
      }
      // Lock in deterministic UUID order to avoid deadlocks when two games finish at once.
      const ordered = [game.white.id, game.black.id].sort();
      for (const uid of ordered) {
        await client.query(
          `insert into public.ratings (user_id, category, updated_at)
           values ($1, $2, $3) on conflict do nothing`,
          [uid, category, new Date(now)],
        );
      }
      const { rows } = await client.query<RatingRow>(
        'select * from public.ratings where user_id = any($1::uuid[]) and category = $2 order by user_id for update',
        [ordered, category],
      );
      const byId = new Map(rows.map((r) => [r.user_id, toRating(r)]));
      const white = byId.get(game.white.id) ?? emptyRating(game.white.id, category, now);
      const black = byId.get(game.black.id) ?? emptyRating(game.black.id, category, now);
      const settlement = settleRated(white, black, game.outcome.winner, now);
      for (const next of [settlement.white, settlement.black]) {
        await client.query(
          `update public.ratings set
             rating = $3, deviation = $4, volatility = $5,
             games = $6, wins = $7, draws = $8, losses = $9,
             peak = $10, updated_at = $11
           where user_id = $1 and category = $2`,
          [
            next.userId,
            next.category,
            next.rating,
            next.deviation,
            next.volatility,
            next.games,
            next.wins,
            next.draws,
            next.losses,
            next.peak,
            new Date(next.updatedAt),
          ],
        );
      }
      await client.query(
        `insert into public.rating_history (user_id, game_id, category, rating_before, rating_after, created_at)
         values ($1, $2, $3, $4, $5, $6), ($7, $2, $3, $8, $9, $6)`,
        [
          game.white.id,
          game.id,
          category,
          settlement.change.w.before,
          settlement.change.w.after,
          new Date(now),
          game.black.id,
          settlement.change.b.before,
          settlement.change.b.after,
        ],
      );
      await client.query(
        `update public.games set rating_change = $2, status = 'ended', outcome = $3, ended_at = coalesce(ended_at, $4)
         where id = $1`,
        [game.id, JSON.stringify(settlement.change), JSON.stringify(game.outcome), new Date(now)],
      );
      await client.query('commit');
      return settlement;
    } catch (error) {
      await client.query('rollback');
      throw error;
    } finally {
      client.release();
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
