import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { MemoryDatabase, emptyRating, settleRated, verifyAccessToken } from '../src/index.ts';
import type { SavedOnlineGame } from '../src/index.ts';

const UUID_A = '11111111-1111-4111-8111-111111111111';
const UUID_B = '22222222-2222-4222-8222-222222222222';
const SECRET = 'super-secret-jwt-key-for-roque-unit-tests';

function makeJwt(payload: Record<string, unknown>, secret = SECRET, alg = 'HS256'): string {
  const header = Buffer.from(JSON.stringify({ alg, typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function makeGame(overrides: Partial<SavedOnlineGame> = {}): SavedOnlineGame {
  return {
    v: 1,
    id: 'game_0001',
    white: { id: UUID_A, name: 'alice', guest: false },
    black: { id: UUID_B, name: 'bob', guest: false },
    variant: 'standard',
    timeControl: '3+2',
    rated: true,
    startFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'],
    clocks: [180, 180, 179, 179],
    clock: { w: 179_000, b: 179_000, running: null, at: 1_800_000_000_000 },
    outcome: { result: '0-1', winner: 'b', reason: 'checkmate' },
    rematchId: null,
    createdAt: 1_800_000_000_000,
    ...overrides,
  };
}

describe('settleRated', () => {
  it('updates Glicko-2 ratings, counts and peaks for winner and loser', () => {
    const now = 1_800_000_000_000;
    const white = emptyRating(UUID_A, 'blitz', now);
    const black = emptyRating(UUID_B, 'blitz', now);
    const result = settleRated(white, black, 'b', now);
    expect(result.white.rating).toBeLessThan(1500);
    expect(result.black.rating).toBeGreaterThan(1500);
    expect(result.change.w.after).toBeLessThan(result.change.w.before);
    expect(result.change.b.after).toBeGreaterThan(result.change.b.before);
    expect(result.white.losses).toBe(1);
    expect(result.black.wins).toBe(1);
    expect(result.white.games).toBe(1);
    expect(result.black.games).toBe(1);
    expect(result.black.peak).toBe(result.black.rating);
  });
});

describe('MemoryDatabase', () => {
  it('stores profiles with case-insensitive unique handles', async () => {
    const db = new MemoryDatabase(() => 1_800_000_000_000);
    const p = await db.upsertProfile(UUID_A, { handle: 'AliceChess', displayName: 'Alice' });
    expect(p.handle).toBe('AliceChess');
    expect((await db.getProfileByHandle('alicechess'))?.id).toBe(UUID_A);
    await expect(db.upsertProfile(UUID_B, { handle: 'ALICECHESS' })).rejects.toThrow(/taken/);
    const updated = await db.upsertProfile(UUID_A, { banner: 'emerald' });
    expect(updated.banner).toBe('emerald');
    expect(updated.displayName).toBe('Alice');
  });

  it('tracks blocks symmetrically for lookup and lists owner blocks', async () => {
    const db = new MemoryDatabase();
    await db.block(UUID_A, UUID_B);
    expect(await db.isBlocked(UUID_A, UUID_B)).toBe(true);
    expect(await db.isBlocked(UUID_B, UUID_A)).toBe(true);
    expect(await db.listBlocks(UUID_A)).toEqual([UUID_B]);
    expect(await db.listBlocks(UUID_B)).toEqual([]);
    await db.unblock(UUID_A, UUID_B);
    expect(await db.isBlocked(UUID_A, UUID_B)).toBe(false);
  });

  it('saves, lists unfinished, and settles rated games only once', async () => {
    const db = new MemoryDatabase(() => 1_800_000_000_000);
    await db.saveGame(makeGame({ id: 'live_0001', outcome: null }));
    await db.saveGame(makeGame({ id: 'done_0001' }));
    expect((await db.unfinishedGames()).map((g) => g.id)).toEqual(['live_0001']);
    const game = makeGame();
    const first = await db.settleRatedGame(game);
    expect(first).not.toBeNull();
    expect(first!.change.b.after).toBeGreaterThan(1500);
    const stored = await db.findGame(game.id);
    expect(stored?.ratingChange).toEqual(first!.change);
    // Settling again keeps ratings unchanged.
    const ratingAfterFirst = (await db.getRating(UUID_B, 'blitz'))!.rating;
    await db.settleRatedGame(game);
    expect((await db.getRating(UUID_B, 'blitz'))!.rating).toBe(ratingAfterFirst);
    // Casual or guest games are never settled.
    expect(await db.settleRatedGame(makeGame({ id: 'casual_01', rated: false }))).toBeNull();
    expect(await db.settleRatedGame(makeGame({ id: 'guest_001', white: { id: 'g_1234567890abcdef', name: '12345', guest: true } }))).toBeNull();
  });
});

describe('verifyAccessToken', () => {
  const nowSec = 1_800_000_000;
  const nowMs = () => nowSec * 1000;

  it('accepts valid HS256 JWTs and rejects expired, tampered, bad alg, and guest tokens', async () => {
    const valid = makeJwt({ sub: UUID_A, exp: nowSec + 3600 });
    expect(await verifyAccessToken(valid, { jwtSecret: SECRET, now: nowMs })).toEqual({ id: UUID_A });
    const expired = makeJwt({ sub: UUID_A, exp: nowSec - 10 });
    expect(await verifyAccessToken(expired, { jwtSecret: SECRET, now: nowMs })).toBeNull();
    const wrongSecret = makeJwt({ sub: UUID_A, exp: nowSec + 3600 }, 'other-secret-value');
    expect(await verifyAccessToken(wrongSecret, { jwtSecret: SECRET, now: nowMs })).toBeNull();
    const badAlg = makeJwt({ sub: UUID_A, exp: nowSec + 3600 }, SECRET, 'none');
    expect(await verifyAccessToken(badAlg, { jwtSecret: SECRET, now: nowMs })).toBeNull();
    expect(await verifyAccessToken('g_1234567890abcdef.sig', { jwtSecret: SECRET, now: nowMs })).toBeNull();
  });

  it('falls back to Supabase /auth/v1/user when jwtSecret is absent', async () => {
    const fakeFetch: typeof fetch = async (input) => {
      expect(String(input)).toBe('https://example.supabase.co/auth/v1/user');
      return new Response(JSON.stringify({ id: UUID_B }), { status: 200 });
    };
    const token = makeJwt({ sub: UUID_B, exp: nowSec + 3600 });
    expect(await verifyAccessToken(token, { supabaseUrl: 'https://example.supabase.co', supabaseKey: 'pub', now: nowMs, fetchFn: fakeFetch })).toEqual({ id: UUID_B });
  });
});
