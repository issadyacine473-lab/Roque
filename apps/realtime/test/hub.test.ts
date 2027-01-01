import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PROTOCOL_VERSION, type ClientMessageInput, type GameSetup, type GameView, type ServerMessage } from '@roque/shared';
import { Guests } from '../src/guests.ts';
import { Hub, Peer } from '../src/hub.ts';
import { FileStore, MemoryStore, type Store } from '../src/store.ts';

type Of<T extends ServerMessage['t']> = Extract<ServerMessage, { t: T }>;
const SECRET = 'a secret used by the tests only, long enough';
const BLITZ: GameSetup = { timeControl: '3+2', variant: 'standard', rated: false, color: 'random' };

/** A browser, minus the browser. */
class Client {
  readonly got: ServerMessage[] = [];
  readonly peer = new Peer((message) => this.got.push(structuredClone(message)));
  constructor(readonly hub: Hub, readonly token?: string) { this.send({ t: 'hello', v: PROTOCOL_VERSION, token }); }
  send(message: ClientMessageInput): void { this.hub.receive(this.peer, JSON.stringify(message)); }
  all<T extends ServerMessage['t']>(t: T): Of<T>[] { return this.got.filter((m): m is Of<T> => m.t === t); }
  last<T extends ServerMessage['t']>(t: T): Of<T> { const found = this.all(t).at(-1); if (!found) throw new Error(`no ${t} in ${this.got.map((m) => m.t).join()}`); return found; }
  get id(): string { return this.last('welcome').you.id; }
  get code(): string | undefined { return this.all('error').at(-1)?.code; }
  drop(): void { this.hub.leave(this.peer); }
}
const settle = () => vi.advanceTimersByTimeAsync(0);

let hub: Hub, store: Store;
const boot = (kept: Store = new MemoryStore()) => { store = kept; hub = new Hub(store, new Guests(SECRET)); };
beforeEach(() => { vi.useFakeTimers({ now: 1_800_000_000_000 }); boot(); });
afterEach(() => { hub.close(); vi.useRealTimers(); });

/** Two players at the board, White first. */
async function seated(setup: Partial<GameSetup> = {}): Promise<{ w: Client; b: Client; id: string }> {
  const w = new Client(hub), b = new Client(hub);
  w.send({ t: 'challenge', setup: { ...BLITZ, ...setup, color: 'white' } });
  b.send({ t: 'acceptChallenge', id: w.last('challengeCreated').challenge.id });
  await settle();
  const id = b.last('matched').game;
  for (const c of [w, b]) c.send({ t: 'join', game: id });
  await settle();
  return { w, b, id };
}
async function play(game: { w: Client; b: Client; id: string }, moves: string, from = 0): Promise<void> {
  for (const [i, uci] of moves.split(' ').entries()) { const ply = from + i; (ply % 2 ? game.b : game.w).send({ t: 'move', game: game.id, uci, ply }); await settle(); }
}
const ending = (c: Client): GameView['outcome'] => c.last('ended').game.outcome;

describe('joining', () => {
  it('gives guests a signed identity that survives a reconnection', () => {
    const first = new Client(hub), { you, token } = first.last('welcome');
    expect(you.guest).toBe(true);
    expect(new Client(hub, token).last('welcome')).toMatchObject({ you: { id: you.id } });
    const forged = new Client(hub, `${you.id}.${'A'.repeat(43)}`);
    expect(forged.id).not.toBe(you.id);
  });
  it('refuses nonsense, strangers and old clients', () => {
    const peer = new Peer(() => {}), seen: ServerMessage[] = [], mute = new Peer((m) => seen.push(m));
    for (const raw of ['', '{', '[]', 'null', '{"t":"move"}', '{"t":"drop table"}']) hub.receive(peer, raw);
    hub.receive(mute, JSON.stringify({ t: 'seek', setup: BLITZ }));
    hub.receive(mute, JSON.stringify({ t: 'hello', v: 0 }));
    expect(seen).toEqual([{ t: 'error', code: 'auth', re: 'seek' }, { t: 'error', code: 'upgrade' }]);
  });
});

describe('finding a game', () => {
  it('pairs two players who want the same game', async () => {
    const a = new Client(hub), b = new Client(hub);
    a.send({ t: 'seek', setup: BLITZ }); b.send({ t: 'seek', setup: BLITZ });
    await vi.advanceTimersByTimeAsync(3000);
    expect(a.last('matched').game).toBe(b.last('matched').game);
    expect(a.last('seekEnded').reason).toBe('matched');
  });
  it('never pairs different games, nor someone with themselves', async () => {
    const a = new Client(hub), b = new Client(hub), again = new Client(hub, a.last('welcome').token);
    a.send({ t: 'seek', setup: BLITZ }); again.send({ t: 'seek', setup: BLITZ }); b.send({ t: 'seek', setup: { ...BLITZ, timeControl: '10+0' } });
    await vi.advanceTimersByTimeAsync(30_000);
    expect([a, b, again].flatMap((c) => c.all('matched'))).toEqual([]);
  });
  it('forgets a search when its player leaves or changes their mind', async () => {
    const a = new Client(hub), b = new Client(hub), c = new Client(hub);
    a.send({ t: 'seek', setup: BLITZ }); a.drop();
    b.send({ t: 'seek', setup: BLITZ }); b.send({ t: 'unseek' });
    c.send({ t: 'seek', setup: BLITZ });
    await vi.advanceTimersByTimeAsync(5000);
    expect(c.all('matched')).toEqual([]);
  });
  it('keeps rated games for accounts, and one live game at a time', async () => {
    const { w } = await seated();
    w.send({ t: 'seek', setup: BLITZ }); await settle();
    expect(w.code).toBe('alreadyPlaying');
    const guest = new Client(hub);
    guest.send({ t: 'seek', setup: { ...BLITZ, rated: true } }); await settle();
    expect(guest.code).toBe('ratedNeedsAccount');
  });
  it('invites by link: shown to the friend, closed once used or withdrawn', async () => {
    const host = new Client(hub), friend = new Client(hub), late = new Client(hub);
    host.send({ t: 'challenge', setup: { ...BLITZ, color: 'black' } });
    const { id } = host.last('challengeCreated').challenge;
    friend.send({ t: 'watchChallenge', id }); late.send({ t: 'watchChallenge', id }); await settle();
    expect(friend.last('challenge').challenge.from.id).toBe(host.id);
    host.send({ t: 'acceptChallenge', id }); await settle();
    expect(host.code).toBe('ownChallenge');
    friend.send({ t: 'acceptChallenge', id }); await settle();
    const { game } = friend.last('challengeEnded');
    expect(game).toBeTruthy();
    expect(late.last('challengeEnded').game).toBeUndefined();
    friend.send({ t: 'join', game: game! }); await settle();
    expect(friend.last('game').game.you).toBe('w');
    late.send({ t: 'acceptChallenge', id }); await settle();
    expect(late.code).toBe('notFound');
  });
});

describe('a game', () => {
  it('is played to mate and seen the same by both', async () => {
    const game = await seated();
    await play(game, 'f2f3 e7e5 g2g4 d8h4');
    for (const c of [game.w, game.b]) expect(ending(c)).toMatchObject({ result: '0-1', winner: 'b', reason: 'checkmate' });
    expect((await store.find(game.id))?.moves).toHaveLength(4);
  });
  it('refuses illegal moves, moves out of turn and moves by others', async () => {
    const game = await seated(), other = new Client(hub);
    game.w.send({ t: 'move', game: game.id, uci: 'e2e5', ply: 0 });
    game.b.send({ t: 'move', game: game.id, uci: 'e7e5', ply: 0 });
    other.send({ t: 'join', game: game.id });
    other.send({ t: 'move', game: game.id, uci: 'e2e4', ply: 0 });
    await settle();
    expect(game.w.last('moveRejected').code).toBe('illegalMove');
    expect(game.b.last('moveRejected').code).toBe('notYourTurn');
    expect(other.code).toBe('notPlayer');
    expect(other.last('game').game.moves).toEqual([]);
  });
  it('plays a repeated message once', async () => {
    const game = await seated();
    await play(game, 'e2e4');
    game.w.send({ t: 'move', game: game.id, uci: 'e2e4', ply: 0 }); await settle();
    expect(game.w.last('game').game.moves).toEqual(['e2e4']);
    expect(game.b.all('move')).toHaveLength(1);
  });
  it('runs the clock from the third ply, adds the increment and calls the flag', async () => {
    const game = await seated();
    await vi.advanceTimersByTimeAsync(5000);
    await play(game, 'e2e4 e7e5');
    await vi.advanceTimersByTimeAsync(10_000);
    await play(game, 'g1f3', 2);
    expect(game.w.last('move').clock).toMatchObject({ w: 172_000, b: 180_000, running: 'b' });
    await vi.advanceTimersByTimeAsync(180_400);
    expect(ending(game.w)).toMatchObject({ winner: 'w', reason: 'timeout' });
  });
  it('does not trust the delay a client claims', async () => {
    const game = await seated();
    await play(game, 'e2e4 e7e5');
    await vi.advanceTimersByTimeAsync(10_000);
    game.w.send({ t: 'move', game: game.id, uci: 'g1f3', ply: 2, lag: 5000 }); await settle();
    expect(game.w.last('move').clock.w).toBe(172_000);
  });
  it('is cancelled when the first move never comes', async () => {
    const game = await seated();
    await vi.advanceTimersByTimeAsync(41_000);
    expect(ending(game.b)).toMatchObject({ result: '*', reason: 'aborted' });
  });
  it('agrees draws, and only when one was offered', async () => {
    const game = await seated();
    await play(game, 'e2e4 e7e5');
    game.b.send({ t: 'answerDraw', game: game.id, accept: true }); await settle();
    expect(game.b.code).toBe('notAllowed');
    game.w.send({ t: 'offerDraw', game: game.id }); await settle();
    expect(game.b.last('offers').drawOffer).toBe('w');
    game.b.send({ t: 'answerDraw', game: game.id, accept: true }); await settle();
    expect(ending(game.w)).toMatchObject({ result: '1/2-1/2' });
  });
  it('resigns, then offers a rematch with colours reversed', async () => {
    const game = await seated();
    await play(game, 'e2e4 e7e5');
    game.w.send({ t: 'resign', game: game.id }); await settle();
    expect(ending(game.b)).toMatchObject({ winner: 'b', reason: 'resignation' });
    game.w.send({ t: 'rematch', game: game.id, accept: true }); game.b.send({ t: 'rematch', game: game.id, accept: true }); await settle();
    const next = game.w.last('offers').rematchId!;
    game.w.send({ t: 'join', game: next }); await settle();
    expect(game.w.last('game').game).toMatchObject({ id: next, you: 'b', status: 'playing' });
  });
  it('starts Chess960 from one of its positions', async () => {
    const game = await seated({ variant: 'chess960' });
    expect(game.w.last('game').game.startFen).toMatch(/^[bnrqk]{8}\/pppppppp\//);
  });
});

describe('connections and restarts', () => {
  it('comes back to the same game with the clock still running', async () => {
    const game = await seated();
    await play(game, 'e2e4 e7e5');
    const { token } = game.w.last('welcome');
    game.w.drop();
    expect(game.b.last('presence')).toMatchObject({ w: false, b: true, claimIn: 40_000 });
    await vi.advanceTimersByTimeAsync(7000);
    const back = new Client(hub, token);
    expect(back.last('welcome').activeGames).toEqual([game.id]);
    back.send({ t: 'join', game: game.id }); await settle();
    expect(back.last('game').game).toMatchObject({ you: 'w', moves: ['e2e4', 'e7e5'], clock: { w: 173_000, running: 'w' } });
    expect(game.b.last('presence')).toMatchObject({ w: true, claimIn: null });
  });
  it('lets a deserted player claim the game, not before the delay', async () => {
    const game = await seated();
    await play(game, 'e2e4 e7e5');
    game.w.drop();
    game.b.send({ t: 'claimAbandon', game: game.id }); await settle();
    expect(game.b.code).toBe('notAllowed');
    await vi.advanceTimersByTimeAsync(40_000);
    game.b.send({ t: 'claimAbandon', game: game.id }); await settle();
    expect(ending(game.b)).toMatchObject({ winner: 'b', reason: 'abandonment' });
  });
  it('restores games from disk after the server stops', async () => {
    vi.useRealTimers();
    const folder = await mkdtemp(join(tmpdir(), 'roque-'));
    try {
      hub.close(); boot(new FileStore(folder));
      const turn = () => new Promise((done) => setTimeout(done, 20));
      const w = new Client(hub), b = new Client(hub);
      w.send({ t: 'challenge', setup: { ...BLITZ, color: 'white' } });
      b.send({ t: 'acceptChallenge', id: w.last('challengeCreated').challenge.id }); await turn();
      const id = w.last('matched').game;
      w.send({ t: 'move', game: id, uci: 'd2d4', ply: 0 }); await turn();
      hub.close(); await store.flush();
      boot(new FileStore(folder));
      expect(await hub.restore()).toBe(1);
      const back = new Client(hub, b.last('welcome').token);
      back.send({ t: 'join', game: id }); await turn();
      expect(back.last('game').game).toMatchObject({ moves: ['d2d4'], you: 'b', status: 'playing' });
      expect(await store.find('../../etc/passwd')).toBeNull();
    } finally { await rm(folder, { recursive: true, force: true }); }
  });
});
