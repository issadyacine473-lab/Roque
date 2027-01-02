import type { ClientMessageInput, GameView, ServerMessage } from '@roque/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { start, type Backend } from '../src/backend.ts';

let server: Backend;
beforeAll(async () => { server = await start(); });
afterAll(() => server.close());
beforeEach(() => server.db.exec('delete from private.hits; delete from private.seeks'));

const PASSWORD = 'correct horse';
const ask = async (message: ClientMessageInput | Record<string, unknown>, token?: string): Promise<ServerMessage> =>
  (await (await server.fetcher(`${server.url}/functions/v1/play`, { method: 'POST', body: JSON.stringify({ ...message, token }) })).json()) as ServerMessage;
const rpc = async <T = any>(name: string, args: Record<string, unknown> = {}, token = ''): Promise<T> => {
  const response = await server.fetcher(`${server.url}/rest/v1/rpc/${name}`, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(args) }), out = await response.json();
  if (!response.ok) throw new Error((out as { message: string }).message);
  return out as T;
};
const as = <K extends ServerMessage['t']>(message: ServerMessage, t: K): Extract<ServerMessage, { t: K }> => { expect(message).toMatchObject({ t }); return message as Extract<ServerMessage, { t: K }>; };

class Player {
  id = ''; inbox = '';
  constructor(readonly token: string) {}
  ask(message: ClientMessageInput) { return ask(message, this.token); }
  rpc<T = any>(name: string, args?: Record<string, unknown>) { return rpc<T>(name, args, this.token); }
  async hello() { const w = as(await this.ask({ t: 'hello' }), 'welcome'); this.id = w.you.id; this.inbox = w.inbox; return w; }
}
async function guest(): Promise<Player> { const { token } = as(await ask({ t: 'hello' }), 'welcome'), p = new Player(token!); await p.hello(); return p; }
const login = async (name: string, password = PASSWORD): Promise<Player | null> => {
  const r = await server.fetcher(`${server.url}/auth/v1/token?grant_type=password`, { method: 'POST', body: JSON.stringify({ email: `${name.toLowerCase()}@players.roque.invalid`, password }) });
  return r.ok ? new Player(((await r.json()) as { access_token: string }).access_token) : null;
};
async function account(name: string): Promise<Player & { code: string }> {
  await server.db.exec('delete from private.hits');
  const { recovery } = as(await ask({ t: 'signup', name, password: PASSWORD }), 'account'), p = (await login(name))!;
  await p.hello();
  return Object.assign(p, { code: recovery });
}
const setup = (timeControl = '5+0', extra = {}) => ({ timeControl, color: 'white' as const, ...extra });
/** White and black, and the game they started. */
async function game(white: Player, black: Player, s = setup()): Promise<string> {
  const { challenge } = as(await white.ask({ t: 'challenge', setup: s }), 'challenge');
  return as(await black.ask({ t: 'acceptChallenge', id: challenge.id }), 'matched').game;
}
const view = async (id: string, p: Player): Promise<GameView> => as(await p.ask({ t: 'join', game: id }), 'game').game;
async function line(id: string, white: Player, black: Player, moves: string): Promise<GameView> {
  let last!: GameView;
  for (const [ply, uci] of moves.split(' ').entries()) last = as(await (ply % 2 ? black : white).ask({ t: 'move', game: id, uci, ply }), 'game').game;
  return last;
}
const age = (id: string, ms: number) => server.db.query(`update private.games set due = due - $2 * interval '1 millisecond', state = jsonb_set(state, '{clock,at}', to_jsonb((state#>>'{clock,at}')::bigint - $2)) where id = $1`, [id, ms]);
const MATE = 'f2f3 e7e5 g2g4 d8h4';

describe('guests', () => {
  it('keep the same identity, and cannot be impersonated', async () => {
    const a = await guest();
    expect((await a.hello()).you).toMatchObject({ id: a.id, guest: true });
    expect(await ask({ t: 'hello' }, `${a.id}.forged`)).toMatchObject({ t: 'error', code: 'auth' });
    expect(await ask({ t: 'hello' }, 'not.a.token')).toMatchObject({ t: 'error', code: 'auth' });
  });
  it('play casual live games only', async () => {
    const a = await guest();
    for (const s of [setup('5+0', { rated: true }), setup('3d')]) expect(await a.ask({ t: 'challenge', setup: s })).toMatchObject({ code: 'ratedNeedsAccount' });
    expect(await a.ask({ t: 'challenge', setup: setup('5+0', { fen: '8/8/8/8/8/8/8/K6k w - - 0 1' }) })).toMatchObject({ code: 'badSetup' });
  });
});

describe('games', () => {
  it('follows the rules, whoever asks', async () => {
    const a = await guest(), b = await guest(), c = await guest(), id = await game(a, b);
    expect(await b.ask({ t: 'move', game: id, uci: 'e7e5', ply: 0 })).toMatchObject({ code: 'notYourTurn' });
    expect(await a.ask({ t: 'move', game: id, uci: 'e2e5', ply: 0 })).toMatchObject({ code: 'illegalMove', game: { moves: [] } });
    expect(await c.ask({ t: 'move', game: id, uci: 'e2e4', ply: 0 })).toMatchObject({ code: 'notPlayer' });
    as(await a.ask({ t: 'move', game: id, uci: 'e2e4', ply: 0 }), 'game');
    // Sent twice, played once.
    expect(as(await a.ask({ t: 'move', game: id, uci: 'e2e4', ply: 0 }), 'game').game.moves).toEqual(['e2e4']);
    expect((await a.hello()).games).toMatchObject([{ id, live: true, yours: false, foe: { id: b.id } }]);
    expect((await b.hello()).games).toMatchObject([{ id, yours: true }]);
    expect(await ask({ t: 'join', game: 'nothere' }, c.token)).toMatchObject({ code: 'notFound' });
    expect(await a.ask({ t: 'challenge', setup: setup() }).then((m) => c.ask({ t: 'acceptChallenge', id: as(m, 'challenge').challenge.id }))).toMatchObject({ t: 'matched' });
  });
  it('ends by mate and tells both players over their channel', async () => {
    const a = await guest(), b = await guest(), heard: string[] = [], id = await game(a, b);
    const ws = new WebSocket(`${server.url.replace('http', 'ws')}/realtime/v1/websocket`);
    await new Promise((done) => { ws.onopen = done; });
    ws.onmessage = (e) => { const [, , topic, event, body] = JSON.parse(String(e.data)); if (event === 'broadcast') heard.push(`${topic} ${body.payload.m.t} ${body.payload.m.game.moves?.length ?? ''}`); };
    ws.send(JSON.stringify(['1', '1', `realtime:game:${id}`, 'phx_join', {}]));
    await expect.poll(() => ws.readyState).toBe(1);
    await new Promise((done) => setTimeout(done, 50));
    expect(await line(id, a, b, MATE)).toMatchObject({ status: 'ended', outcome: { winner: 'b', reason: 'checkmate' }, ratingChange: null });
    await expect.poll(() => heard).toEqual([1, 2, 3, 4].map((n) => `realtime:game:${id} game ${n}`));
    expect(await a.ask({ t: 'resign', game: id })).toMatchObject({ code: 'gameOver' });
    ws.close();
  });
  it('lets one of two simultaneous moves through', async () => {
    const a = await guest(), b = await guest(), id = await game(a, b);
    const answers = await Promise.all(['e2e4', 'd2d4'].map((uci) => a.ask({ t: 'move', game: id, uci, ply: 0 })));
    expect(answers.map((x) => x.t).sort()).toEqual(['error', 'game']);
    expect((await view(id, a)).moves).toHaveLength(1);
  });
  it('aborts, resigns, offers and answers draws', async () => {
    const a = await guest(), b = await guest();
    let id = await game(a, b);
    expect(as(await b.ask({ t: 'abort', game: id }), 'game').game.outcome).toMatchObject({ result: '*' });
    id = await game(a, b);
    await line(id, a, b, 'e2e4 e7e5 g1f3');
    expect(await a.ask({ t: 'abort', game: id })).toMatchObject({ code: 'notAllowed' });
    expect(as(await a.ask({ t: 'offerDraw', game: id }), 'game').game.drawOffer).toBe('w');
    expect(await a.ask({ t: 'answerDraw', game: id, accept: true })).toMatchObject({ code: 'notAllowed' });
    expect(as(await b.ask({ t: 'answerDraw', game: id, accept: false }), 'game').game.drawOffer).toBeNull();
    expect(await a.ask({ t: 'offerDraw', game: id })).toMatchObject({ code: 'notAllowed' });
    as(await b.ask({ t: 'offerDraw', game: id }), 'game');
    expect(as(await a.ask({ t: 'answerDraw', game: id, accept: true }), 'game').game.outcome).toMatchObject({ reason: 'agreement' });
  });
  it('flags only when time is really up, and sweeps what nobody watches', async () => {
    const a = await guest(), b = await guest(), id = await game(a, b);
    await line(id, a, b, 'e2e4 e7e5');
    expect(as(await b.ask({ t: 'flag', game: id }), 'game').game.status).toBe('playing');
    await age(id, 301_000);
    expect(as(await a.ask({ t: 'move', game: id, uci: 'g1f3', ply: 2 }), 'game').game.outcome).toMatchObject({ winner: 'b', reason: 'timeout' });
    const second = await game(a, b);
    await line(second, a, b, 'e2e4 e7e5');
    await age(second, 303_000);
    const { rows: [secret] } = await server.db.query<{ value: string }>(`select value from private.config where key = 'sweep_secret'`);
    expect(await ask({ t: 'sweep', secret: 'guess' })).toMatchObject({ code: 'notAllowed' });
    await ask({ t: 'sweep', secret: secret!.value });
    const { rows } = await server.db.query('select over from private.games where id = $1', [second]);
    expect(rows).toEqual([{ over: true }]);
  });
  it('gives the game to whoever stayed', async () => {
    const a = await guest(), b = await guest(), id = await game(a, b);
    await line(id, a, b, 'e2e4 e7e5 g1f3');
    expect(await a.ask({ t: 'claimAbandon', game: id })).toMatchObject({ code: 'notAllowed' });
    await server.db.query(`update private.members set seen = now() - interval '50 seconds' where id = $1`, [b.id]);
    expect(await rpc('touch', { box: a.inbox, game: id })).toMatchObject({ known: true, game: { over: false } });
    expect(as(await a.ask({ t: 'claimAbandon', game: id }), 'game').game.outcome).toMatchObject({ winner: 'w', reason: 'abandonment' });
  });
  it('offers a rematch with colours reversed, once', async () => {
    const a = await guest(), b = await guest(), id = await game(a, b);
    await a.ask({ t: 'resign', game: id });
    expect(as(await a.ask({ t: 'rematch', game: id, accept: true }), 'game').game.rematchOffer).toBe('w');
    const next = as(await b.ask({ t: 'rematch', game: id, accept: true }), 'matched').game;
    expect(await view(next, a)).toMatchObject({ white: { id: b.id }, black: { id: a.id } });
    expect(as(await a.ask({ t: 'rematch', game: id, accept: true }), 'matched').game).toBe(next);
  });
});

describe('pairing', () => {
  it('brings two searches together, once', async () => {
    const [a, b, c] = [await guest(), await guest(), await guest()], s = { timeControl: '3+2' };
    as(await a.ask({ t: 'seek', setup: s }), 'seeking');
    as(await c.ask({ t: 'seek', setup: { timeControl: '10+0' } }), 'seeking');
    const { game: id } = as(await b.ask({ t: 'seek', setup: s }), 'matched');
    expect(as(await a.ask({ t: 'seek', setup: s }), 'matched').game).toBe(id);
    as(await c.ask({ t: 'unseek' }), 'done');
  });
  it('never pairs one search with two others', async () => {
    const people = await Promise.all(Array.from({ length: 6 }, guest)), s = { timeControl: '5+3' };
    for (let round = 0; round < 3; round++) await Promise.all(people.map((p) => p.ask({ t: 'seek', setup: s })));
    const games = (await Promise.all(people.map((p) => p.hello()))).map((w) => w.games.filter((g) => g.timeControl === '5+3'));
    expect(games.every((g) => g.length === 1)).toBe(true);
    expect(new Set(games.map((g) => g[0]!.id)).size).toBe(3);
  });
  it('forgets a silent search', async () => {
    const a = await guest(), b = await guest(), s = { timeControl: '15+10' };
    await a.ask({ t: 'seek', setup: s });
    await server.db.query(`update private.seeks set seen = now() - interval '16 seconds'`);
    as(await b.ask({ t: 'seek', setup: s }), 'seeking');
  });
});

describe('accounts', () => {
  it('sign up, sign in, recover', async () => {
    const p = await account('Judit');
    expect((await p.hello()).you).toMatchObject({ name: 'Judit', guest: false });
    expect(await ask({ t: 'signup', name: 'judit', password: PASSWORD })).toMatchObject({ code: 'nameTaken' });
    expect(await ask({ t: 'signup', name: 'admin', password: PASSWORD })).toMatchObject({ code: 'badName' });
    expect(await ask({ t: 'signup', name: 'Capablanca', password: 'capablanca1' })).toMatchObject({ code: 'weakPassword' });
    expect(await ask({ t: 'recover', name: 'Judit', code: 'AAAAA-AAAAA-AAAAA-AAAAA', password: 'another one' })).toMatchObject({ code: 'badCode' });
    const { recovery } = as(await ask({ t: 'recover', name: 'Judit', code: p.code.toLowerCase().replaceAll('-', ' '), password: 'another one' }), 'account');
    expect(recovery).not.toBe(p.code);
    expect(await login('Judit')).toBeNull();
    expect(await login('Judit', 'another one')).not.toBeNull();
    expect(await ask({ t: 'recover', name: 'Judit', code: p.code, password: 'a third one' })).toMatchObject({ code: 'badCode' });
  });
  it('cannot be created behind the back of the server', async () => {
    await expect(server.db.query(`insert into auth.users (email, password) values ('x@example.com', 'x')`)).rejects.toThrow(/closed/);
  });
  it('limits sign-ups from one address', async () => {
    const answers = [];
    for (let i = 0; i < 8; i++) answers.push((await ask({ t: 'signup', name: `Many${i}`, password: PASSWORD })).t);
    expect(answers.filter((t) => t === 'account')).toHaveLength(6);
  });
  it('rates games, ranks settled players only, and keeps the board in order', async () => {
    const a = await account('Mikhail'), b = await account('Tigran'), id = await game(a, b, setup('5+0', { rated: true }));
    const end = await line(id, a, b, MATE);
    expect(end.ratingChange!.b.after).toBeGreaterThan(1500);
    expect(end.ratingChange!.w.after).toBeLessThan(1500);
    const shown = await rpc('player', { n: 'tigran' });
    expect(shown.ratings.blitz).toMatchObject({ games: 1, wins: 1, losses: 0 });
    expect(Math.round(shown.ratings.blitz.rating)).toBe(end.ratingChange!.b.after);
    expect(await rpc('ranking', { cat: 'blitz' })).toEqual([]);
    await server.db.exec(`update private.ratings set deviation = 90`);
    expect((await rpc('ranking', { cat: 'blitz' })).map((r: { name: string }) => r.name)).toEqual(['Tigran', 'Mikhail']);
    expect(await rpc('player_games', { n: 'Mikhail' })).toMatchObject([{ id, rated: true, plies: 4, kudos: 0 }]);
  });
  it('plays over several days', async () => {
    const a = await account('Bobby'), b = await account('Boris'), id = await game(a, b, setup('3d'));
    await line(id, a, b, 'e2e4 c7c5');
    // A slow game does not stand in the way of a live one.
    await game(a, b);
    expect((await a.hello()).games).toHaveLength(2);
    expect(await b.rpc('notices')).toMatchObject([{ kind: 'game', name: 'Bobby', ref: id }]);
  });
  it('follow, applaud, read the feed', async () => {
    const a = await account('Vera'), b = await account('Nona'), c = await account('Maia');
    await a.rpc('follow', { n: 'nona', yes: true });
    await a.rpc('follow', { n: 'nona', yes: true });
    expect(await a.rpc('friends')).toMatchObject([{ name: 'Nona', online: true }]);
    expect((await b.hello()).unread).toBe(1);
    const id = await game(b, c);
    await line(id, b, c, MATE);
    expect(await a.rpc('feed')).toMatchObject([{ id, kudos: 0, liked: false }]);
    expect(await c.rpc('feed')).toEqual([]);
    await a.rpc('applaud', { g: id, yes: true });
    expect(await a.rpc('feed')).toMatchObject([{ kudos: 1, liked: true }]);
    expect(await b.rpc('notices')).toMatchObject([{ kind: 'kudos', name: 'Vera' }, { kind: 'follow', name: 'Vera' }]);
    expect((await b.hello()).unread).toBe(0);
    expect(await rpc('find_players', { q: 'non' })).toMatchObject([{ name: 'Nona' }]);
    expect(await rpc('find_players', { q: '%_' })).toEqual([]);
  });
  it('block: no pairing, no invitation, no following', async () => {
    const a = await account('Anna'), b = await account('Maria');
    await a.rpc('follow', { n: 'Maria', yes: true });
    await b.rpc('block', { n: 'Anna', yes: true });
    expect(await a.rpc('friends')).toEqual([]);
    expect(await a.ask({ t: 'challenge', setup: setup(), to: b.id })).toMatchObject({ code: 'blocked' });
    await expect(a.rpc('follow', { n: 'Maria', yes: true })).rejects.toThrow('refused');
    await a.ask({ t: 'seek', setup: { timeControl: '1+0' } });
    as(await b.ask({ t: 'seek', setup: { timeControl: '1+0' } }), 'seeking');
    await a.rpc('report', { n: 'Maria', why: 'behaviour', more: 'x' });
  });
  it('invite each other by name, and may refuse', async () => {
    const a = await account('Garry'), b = await account('Anatoly');
    const { challenge } = as(await a.ask({ t: 'challenge', setup: setup(), to: b.id }), 'challenge');
    expect((await b.hello()).challenges).toMatchObject([{ id: challenge.id, from: { name: 'Garry' } }]);
    expect(await (await guest()).ask({ t: 'acceptChallenge', id: challenge.id })).toMatchObject({ code: 'notFound' });
    await b.ask({ t: 'declineChallenge', id: challenge.id });
    expect((await a.hello()).challenges).toEqual([]);
  });
  it('keep their things from one device to the next', async () => {
    const a = await account('Paul');
    await a.rpc('vault_push', { items: [{ kind: 'game', id: 'one', data: { x: 1 } }, { kind: 'card', id: 'two', data: { y: 2 } }] });
    const all = await a.rpc<{ id: string; data: unknown }[]>('vault_pull', { since: 0 });
    expect(Object.fromEntries(all.map(({ id, data }) => [id, data]))).toEqual({ one: { x: 1 }, two: { y: 2 } });
    await a.rpc('vault_drop', { k: 'game', i: 'one' });
    expect(await a.rpc('vault_pull', { since: 0 })).toHaveLength(1);
    await expect(rpc('vault_push', { items: [] })).rejects.toThrow(/permission denied/);
  });
  it('leave for good: the opponent keeps the game, without the name', async () => {
    const a = await account('Alexander'), b = await account('Emanuel'), id = await game(a, b, setup('5+0', { rated: true }));
    await line(id, a, b, 'e2e4 e7e5');
    expect(await a.ask({ t: 'deleteAccount', name: 'Emanuel' })).toMatchObject({ code: 'badName' });
    as(await a.ask({ t: 'deleteAccount', name: 'alexander' }), 'done');
    expect(await view(id, b)).toMatchObject({ white: { id: 'gone', name: '' }, outcome: { winner: 'b' } });
    expect(await rpc('player', { n: 'Alexander' })).toBeNull();
    expect(await login('Alexander')).toBeNull();
    expect(await a.ask({ t: 'seek', setup: setup() })).toMatchObject({ t: 'error' });
  });
});

describe('the database', () => {
  it('opens nothing but its functions', async () => {
    const a = await account('Sonja');
    for (const [name, args] of [['srv_config', {}], ['srv_game', { g: 'x' }], ['srv_commit', {}], ['srv_forget', { u: a.id }]] as const) for (const token of ['', a.token]) await expect(rpc(name, args, token)).rejects.toThrow(/permission denied|does not exist/);
    const { rows } = await server.db.query<{ name: string }>(`select p.proname as name from pg_proc p where p.pronamespace = 'public'::regnamespace and has_function_privilege('anon', p.oid, 'execute') order by 1`);
    expect(rows.map((r) => r.name)).toEqual(['find_players', 'live_games', 'player', 'player_games', 'ranking', 'touch']);
    const open = await server.db.query(`select tablename from pg_tables where schemaname = 'private' and not rowsecurity`);
    expect(open.rows).toEqual([]);
  });
});
