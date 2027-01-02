import { Game, opposite, Position, type Color } from '@roque/chess-core';
import { assignColors, pair, type Seek } from '@roque/matchmaking';
import { decay, DEFAULT_RATING, isProvisional, settle, type Rating } from '@roque/ratings';
import { categoryOf, isUsernameAllowed, parseTimeControl, type ActiveGame, type ChallengeView, type ClientMessage, type ErrorCode, type GameSetup, type PlayerView, type RatingCategory, type ServerMessage } from '@roque/shared';
import { guestView, random, sameBytes } from './guests.ts';
import { Room, type SavedGame } from './room.ts';

/** The functions of the database, by name. */
export type Call = <T = unknown>(name: string, args?: Record<string, unknown>) => Promise<T>;
/** The auth service, as far as it is needed here. */
export interface Accounts {
  create(name: string, password: string): Promise<string | null>;
  password(id: string, password: string): Promise<void>;
  remove(id: string): Promise<void>;
}
export interface Caller { user: PlayerView; account: string | null; address: string; /** When the request arrived: time spent here is nobody's. */ at: number }

type Ratings = Partial<Record<RatingCategory, Rating & { games: number; at: number }>>;
interface Member { inbox: string; name: string | null; avatar: string | null; ratings: Ratings; unread: number; games: (ActiveGame & { line: { fen: string; chess960: boolean; moves: string[] } | null })[]; challenges: ChallengeView[] }
interface Row { state: SavedGame; version: number; seen: Record<Color, number>; ratings: Record<Color, Ratings> | null }
interface Event { topic: string; payload: { id: string; m: ServerMessage } }

const SECOND = 1000, MINUTE = 60 * SECOND, DAY = 24 * 60 * MINUTE;
/** Without news for this long, a player is considered away. */
export const AWAY = 20 * SECOND;
const PATIENCE: Record<RatingCategory, number> = { bullet: 25, blitz: 45, rapid: 90, classical: 180, chess960: 90, correspondence: Infinity };
/** A move already on its way still counts. */
const GRACE = 500;
const ATTEMPTS = 6;
/** Plies that belong to everyone: before them, a running game hides nothing. */
const BOOK = 12;

const no = (code: ErrorCode): ServerMessage => ({ t: 'error', code });
const tell = (topic: string, m: ServerMessage): Event => ({ topic, payload: { id: random(9), m } });
const ratingIn = (ratings: Ratings, category: RatingCategory, now: number): Rating => {
  const held = ratings[category];
  return held ? decay(held, (now - held.at) / DAY) : DEFAULT_RATING;
};
const hash = async (text: string): Promise<string> => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Twenty characters that cannot be mistaken for one another: about a hundred bits. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTVWXYZ0123456789';
const newCode = (): string => [...crypto.getRandomValues(new Uint8Array(20))].map((b, i) => (i && i % 5 === 0 ? '-' : '') + ALPHABET[b % 32]).join('');
const tidyCode = (code: string): string => code.toUpperCase().replace(/[^A-Z0-9]/g, '').replaceAll('O', '0').replace(/[IL]/g, '1');

/** Every decision is taken here; clients only ask. Nothing is remembered between two requests. */
export class Service {
  constructor(private readonly call: Call, private readonly accounts: Accounts, private readonly now: () => number = Date.now) {}

  async answer(caller: Caller, message: Exclude<ClientMessage, { t: 'sweep' }>, token?: string): Promise<ServerMessage> {
    const { user } = caller;
    switch (message.t) {
      case 'hello': {
        const me = await this.member(caller);
        if (!me) return no('auth');
        return { t: 'welcome', you: await this.seen(caller, me), now: this.now(), games: me.games.map(({ line, ...game }) => ({ ...game, board: line && line.moves.length >= BOOK ? Game.fromUci(line.moves, line).position.toFen().split(' ')[0]! : null })), challenges: me.challenges, inbox: me.inbox, unread: me.unread, ...(token && { token }) };
      }
      case 'signup': return this.signup(caller, message);
      case 'recover': return this.recover(caller, message);
      case 'recoveryCode': {
        if (!caller.account) return no('auth');
        const code = newCode();
        await this.call('srv_recovery_set', { u: caller.account, r: await hash(tidyCode(code)) });
        return { t: 'account', recovery: code };
      }
      case 'deleteAccount': return this.forget(caller, message.name);
      case 'seek': return this.seek(caller, message.setup);
      case 'unseek': await this.call('srv_unseek', { m: user.id }); return { t: 'done' };
      case 'challenge': return this.challenge(caller, message.setup, message.to);
      case 'acceptChallenge': return this.accept(caller, message.id);
      case 'watchChallenge': {
        const view = await this.invitation(message.id, user.id);
        return view ? { t: 'challenge', challenge: view } : no('notFound');
      }
      case 'declineChallenge': {
        const view = await this.invitation(message.id, user.id);
        // An open link can be ignored by one reader without closing it for the others.
        if (view?.to?.id === user.id) await this.call('srv_challenge_end', { c: view.id, events: [tell(`member:${view.from.id}`, { t: 'challengeEnded', id: view.id, reason: 'declined' })] });
        return { t: 'done' };
      }
      case 'cancelChallenge': {
        const view = await this.invitation(message.id, user.id);
        if (view?.from.id === user.id) await this.call('srv_challenge_end', { c: view.id, events: view.to ? [tell(`member:${view.to.id}`, { t: 'challengeEnded', id: view.id, reason: 'cancelled' })] : [] });
        return { t: 'done' };
      }
      case 'join': return this.play(message.game, null, () => null);
      case 'rematch': return this.rematch(caller, message.game, message.accept);
      default: return this.act(caller, message);
    }
  }

  /** Games whose time ran out with nobody left to say so. */
  async sweep(): Promise<void> {
    for (const id of await this.call<string[]>('srv_due')) await this.play(id, null, () => null).catch((error) => console.error('sweep', id, error));
  }

  // Games --------------------------------------------------------------------------------------------------------

  private act({ user, at }: Caller, message: Extract<ClientMessage, { t: 'move' | 'resign' | 'abort' | 'offerDraw' | 'answerDraw' | 'claimDraw' | 'claimAbandon' | 'flag' }>): Promise<ServerMessage> {
    return this.play(message.game, at, (room, row) => {
      const color = room.colorOf(user.id);
      if (message.t === 'flag') return null;
      if (!color) return 'notPlayer';
      // A move repeated after a lost answer, even one that ended the game.
      if (message.t === 'move' && room.saved.moves[message.ply] === message.uci) return null;
      if (room.over) return 'gameOver';
      switch (message.t) {
        case 'move': {
          const answer = room.move(color, message.uci, message.ply, message.lag ?? 0, at);
          if (answer === 'flag') { room.flag(color, at); return null; }
          // The other clock starts when the answer leaves, not when the question came.
          if (!answer && !room.over) room.saved.clock.at = this.now();
          return answer === 'known' ? null : answer;
        }
        case 'resign': if (room.saved.moves.length < 2) room.abort(at); else room.resign(color, at); return null;
        case 'abort': if (room.saved.moves.length >= 2) return 'notAllowed'; room.abort(at); return null;
        case 'offerDraw': return room.offerDraw(color, at) ? null : 'notAllowed';
        case 'answerDraw':
          if (room.saved.drawOffer !== opposite(color)) return 'notAllowed';
          if (message.accept) room.offerDraw(color, at); else room.saved.drawOffer = null;
          return null;
        case 'claimDraw': return room.claimDraw(color, message.uci, at) ? null : 'notAllowed';
        case 'claimAbandon': {
          const gone = at - row.seen[opposite(color)];
          if (!room.live || room.saved.moves.length < 2 || gone < PATIENCE[categoryOf(room.control, room.saved.variant)] * SECOND) return 'notAllowed';
          room.abandon(opposite(color), at);
          return null;
        }
      }
    });
  }

  /** Reads a game, lets the clock speak first, applies the change and writes it, again if someone else wrote meanwhile. */
  private async play(id: string, at: number | null, change: (room: Room, row: Row) => ErrorCode | null): Promise<ServerMessage> {
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const row = await this.call<Row | null>('srv_game', { g: id });
      if (!row) return no('notFound');
      const before = JSON.stringify(row.state), room = Room.restore(row.state), now = at ?? this.now(), { running } = room.saved.clock;
      const over = room.over;
      if (!over && now > room.due() + GRACE) { if (running) room.flag(running, now); else room.abort(now); }
      const refused = over || !room.over ? change(room, row) : null;
      if (refused) return { t: 'error', code: refused, game: room.view(row.version, this.now()) };
      if (JSON.stringify(room.saved) === before) return { t: 'game', game: room.view(row.version, this.now()) };
      const settled = !over && room.over ? this.settle(room, row, now) : [];
      const view = room.view(row.version + 1, this.now()), turn = room.live || room.saved.moves.length === JSON.parse(before).moves.length ? null : room.player(room.game.turn).id;
      const events = [tell(`game:${id}`, { t: 'game', game: view }), ...(turn ? [tell(`member:${turn}`, { t: 'turn', game: id })] : [])];
      if (await this.call<boolean>('srv_commit', { g: id, v: row.version, s: room.saved, o: room.over, d: room.over ? null : Math.round(room.due()), events, settled })) return { t: 'game', game: view };
    }
    return no('internal');
  }

  /** Both ratings move as soon as a rated game ends. */
  private settle(room: Room, row: Row, now: number) {
    const { saved } = room, result = saved.outcome?.result;
    if (!saved.rated || !row.ratings || !result || result === '*') return [];
    const category = categoryOf(room.control, saved.variant), score = result === '1-0' ? 1 : result === '0-1' ? 0 : 0.5;
    const w = ratingIn(row.ratings.w, category, now), b = ratingIn(row.ratings.b, category, now), [nextW, nextB] = settle(w, b, score);
    saved.ratingChange = { w: { before: Math.round(w.rating), after: Math.round(nextW.rating) }, b: { before: Math.round(b.rating), after: Math.round(nextB.rating) } };
    return ([['w', nextW, score], ['b', nextB, 1 - score]] as const).map(([color, next, points]) => ({ user: room.player(color).id, ...next, score: points, played: row.ratings![color][category]?.games ?? 0 }));
  }

  private async rematch(caller: Caller, id: string, accept: boolean): Promise<ServerMessage> {
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const row = await this.call<Row | null>('srv_game', { g: id });
      if (!row) return no('notFound');
      const room = Room.restore(row.state), { saved } = room, color = room.colorOf(caller.user.id);
      if (!color) return no('notPlayer');
      if (saved.rematchId) return { t: 'matched', game: saved.rematchId };
      if (!room.over) return no('notAllowed');
      if (accept && saved.rematchOffer === opposite(color)) {
        const setup: GameSetup = { timeControl: saved.timeControl, variant: saved.variant, rated: saved.rated, color: 'random', ...(saved.variant === 'standard' && { fen: saved.startFen }) };
        const [white, black] = await Promise.all([this.current(saved.black.id, setup), this.current(saved.white.id, setup)]);
        if (!white || !black) return no('notAllowed');
        if (room.live && (await this.busy(caller))) return no('alreadyPlaying');
        const next = this.open(white, black, setup);
        saved.rematchId = next.id;
        saved.rematchOffer = null;
        const events = [tell(`game:${id}`, { t: 'game', game: room.view(row.version + 1, this.now()) })];
        if (await this.begin(next, { parent: { id, version: row.version, state: saved }, events })) return { t: 'matched', game: next.id };
        continue;
      }
      saved.rematchOffer = accept ? color : null;
      const game = room.view(row.version + 1, this.now());
      if (await this.call<boolean>('srv_commit', { g: id, v: row.version, s: saved, o: true, d: null, events: [tell(`game:${id}`, { t: 'game', game })], settled: [] })) return { t: 'game', game };
    }
    return no('internal');
  }

  private open(white: PlayerView, black: PlayerView, setup: GameSetup): Room {
    return Room.create({ id: random(9), white, black, variant: setup.variant, timeControl: setup.timeControl, rated: setup.rated, fen: setup.fen, now: this.now() });
  }
  private begin(room: Room, from: { take?: string[]; challenge?: string; parent?: { id: string; version: number; state: SavedGame }; events?: Event[] }): Promise<boolean> {
    const matched = [room.saved.white.id, room.saved.black.id].map((id) => tell(`member:${id}`, { t: 'matched', game: room.id }));
    return this.call<boolean>('srv_start', {
      s: room.saved, cat: categoryOf(room.control, room.saved.variant), is_live: room.live, d: Math.round(room.due()),
      take: from.take ?? null, challenge: from.challenge ?? null, parent: from.parent ?? null, events: [...(from.events ?? []), ...matched],
    });
  }

  // Finding someone ----------------------------------------------------------------------------------------------

  private async seek(caller: Caller, setup: GameSetup): Promise<ServerMessage> {
    const { user } = caller;
    const refused = this.refuse(user, setup) ?? (setup.fen ? 'badSetup' : null);
    if (refused) return no(refused);
    const me = await this.member(caller);
    if (!me) return no('auth');
    const live = !parseTimeControl(setup.timeControl)!.days;
    const held = live && me.games.find((g) => g.live);
    // Paired by someone else a moment ago, and the news got lost.
    if (held) return { t: 'matched', game: held.id };
    const category = categoryOf(parseTimeControl(setup.timeControl)!, setup.variant), mine = ratingIn(me.ratings, category, this.now());
    interface Waiting { member: string; setup: GameSetup; rating: number; deviation: number; since: number; whites: number; recent: string[] }
    const pool = await this.call<Waiting[]>('srv_seek', { m: user.id, p: [setup.timeControl, setup.variant, setup.rated].join(' '), s: setup, r: mine.rating, dev: mine.deviation });
    const seeks = pool.map((w): Seek => ({ id: w.member, userId: w.member, setup: w.setup, rating: w.rating, deviation: w.deviation, since: w.since, avoid: new Set(), recent: w.recent }));
    const now = this.now(), found = pair(seeks, now).find((two) => two.some((s) => s.userId === user.id));
    if (!found) return { t: 'seeking' };
    const { white, black } = assignColors(found[0], found[1], (id) => pool.find((w) => w.member === id)?.whites ?? 0);
    const [w, b] = await Promise.all([this.current(white.userId, setup), this.current(black.userId, setup)]);
    if (!w || !b) return { t: 'seeking' };
    const room = this.open(w, b, setup);
    return (await this.begin(room, { take: [w.id, b.id] })) ? { t: 'matched', game: room.id } : { t: 'seeking' };
  }

  private async challenge(caller: Caller, setup: GameSetup, to?: string): Promise<ServerMessage> {
    const { user } = caller;
    const refused = this.refuse(user, setup);
    if (refused) return no(refused);
    if (to === user.id) return no('ownChallenge');
    if (!(await this.call<boolean>('srv_hit', { k: `challenge:${user.id}`, most: 30, seconds: 3600 }))) return no('rateLimited');
    if (!(await this.member(caller))) return no('auth');
    const [from, target] = await Promise.all([this.current(user.id, setup), to ? this.current(to, setup) : null]);
    if (!from || (to && !target)) return no('notFound');
    const view: ChallengeView = { id: random(12), from, to: target, setup, createdAt: this.now() };
    const slow = Boolean(parseTimeControl(setup.timeControl)!.days);
    const put = await this.call<boolean>('srv_challenge_put', { c: view, until: this.now() + (slow ? 3 * DAY : 60 * MINUTE), events: to ? [tell(`member:${to}`, { t: 'challenge', challenge: view })] : [] });
    return put ? { t: 'challenge', challenge: view } : no('blocked');
  }

  private async accept(caller: Caller, id: string): Promise<ServerMessage> {
    const { user } = caller, view = await this.invitation(id, user.id);
    if (!view) return no('notFound');
    const { setup } = view;
    if (view.from.id === user.id) return no('ownChallenge');
    const refused = this.refuse(user, setup);
    if (refused) return no(refused);
    if (!parseTimeControl(setup.timeControl)!.days && (await this.busy(caller))) return no('alreadyPlaying');
    if (!(await this.member(caller))) return no('auth');
    const [host, guest] = await Promise.all([this.current(view.from.id, setup), this.current(user.id, setup)]);
    if (!host || !guest) return no('notFound');
    const hostWhite = setup.color === 'white' || (setup.color === 'random' && Math.random() < 0.5);
    const room = this.open(hostWhite ? host : guest, hostWhite ? guest : host, setup);
    return (await this.begin(room, { challenge: id })) ? { t: 'matched', game: room.id } : no('notFound');
  }

  private async invitation(id: string, reader: string): Promise<ChallengeView | null> {
    const view = await this.call<ChallengeView | null>('srv_challenge', { c: id });
    return view && (!view.to || [view.to.id, view.from.id].includes(reader)) ? view : null;
  }

  private refuse(user: PlayerView, setup: GameSetup): ErrorCode | null {
    if (user.guest && (setup.rated || parseTimeControl(setup.timeControl)!.days)) return 'ratedNeedsAccount';
    if (!setup.fen) return null;
    if (setup.rated || setup.variant === 'chess960') return 'badSetup';
    try { const start = Position.fromFen(setup.fen); return !start.hasLegalMove() || start.isDead() ? 'badSetup' : null; } catch { return 'badSetup'; }
  }

  // People -------------------------------------------------------------------------------------------------------

  private member({ user, account }: Caller): Promise<Member | null> { return this.call<Member | null>('srv_member', { m: user.id, u: account }); }
  private async busy(caller: Caller): Promise<boolean> { return Boolean((await this.member(caller))?.games.some((g) => g.live)); }
  private async seen({ user, account }: Caller, me: Member): Promise<PlayerView> { return account ? { ...user, name: me.name!, avatar: me.avatar ?? '' } : user; }

  /** A player as shown beside the board, with the rating of the game about to start. */
  private async current(id: string, setup: GameSetup): Promise<PlayerView | null> {
    if (id.startsWith('g_')) return guestView(id);
    const held = await this.call<{ name: string; avatar: string; ratings: Ratings } | null>('srv_profile', { u: id });
    if (!held) return null;
    const rating = ratingIn(held.ratings, categoryOf(parseTimeControl(setup.timeControl)!, setup.variant), this.now());
    return { id, name: held.name, guest: false, avatar: held.avatar, rating: Math.round(rating.rating), provisional: isProvisional(rating) };
  }

  private async signup({ user, address }: Caller, { name, password, avatar }: Extract<ClientMessage, { t: 'signup' }>): Promise<ServerMessage> {
    if (!user.guest) return no('notAllowed');
    if (!isUsernameAllowed(name)) return no('badName');
    if (password.toLowerCase().includes(name.toLowerCase())) return no('weakPassword');
    if (await this.call<boolean>('srv_name_taken', { n: name })) return no('nameTaken');
    if (!(await this.call<boolean>('srv_hit', { k: `signup:${address}`, most: 6, seconds: 86400 }))) return no('rateLimited');
    const id = await this.accounts.create(name, password);
    if (!id) return no('nameTaken');
    const code = newCode();
    try { await this.call('srv_signup', { u: id, n: name, a: avatar ?? '', r: await hash(tidyCode(code)) }); } catch (error) { await this.accounts.remove(id); throw error; }
    return { t: 'account', recovery: code };
  }

  private async recover({ address }: Caller, { name, code, password }: Extract<ClientMessage, { t: 'recover' }>): Promise<ServerMessage> {
    for (const [key, most] of [[`recover:${address}`, 10], [`recover:${name.toLowerCase()}`, 10]] as const) if (!(await this.call<boolean>('srv_hit', { k: key, most, seconds: 3600 }))) return no('rateLimited');
    const held = await this.call<{ id: string; hash: string } | null>('srv_recovery', { n: name });
    const given = await hash(tidyCode(code));
    if (!held || !sameBytes(held.hash, given)) return no('badCode');
    if (password.toLowerCase().includes(name.toLowerCase())) return no('weakPassword');
    await this.accounts.password(held.id, password);
    const next = newCode();
    await this.call('srv_recovery_set', { u: held.id, r: await hash(tidyCode(next)) });
    return { t: 'account', recovery: next };
  }

  /** Running games are resigned, finished ones lose the name, everything else goes. */
  private async forget(caller: Caller, name: string): Promise<ServerMessage> {
    const me = caller.account && (await this.member(caller));
    if (!caller.account || !me) return no('auth');
    if (me.name?.toLowerCase() !== name.trim().toLowerCase()) return no('badName');
    for (const { id } of me.games) await this.act(caller, { t: 'resign', game: id });
    await this.call('srv_forget', { u: caller.account });
    await this.accounts.remove(caller.account);
    return { t: 'done' };
  }
}
