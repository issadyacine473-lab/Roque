import { randomBytes } from 'node:crypto';
import { opposite, Position } from '@roque/chess-core';
import { assignColors, pair, type Seek } from '@roque/matchmaking';
import { categoryOf, parseTimeControl, PROTOCOL_VERSION, speedOf, type ChallengeView, type ClientMessage, type ErrorCode, type GameSetup, type LiveGameSummary, type MyGameSummary, type PlayerView, type RatingCategory, type RatingChange, type ServerMessage } from '@roque/shared';
import { clientMessage } from '@roque/shared/protocol';
import type { Guests } from './guests.ts';
import { Room } from './room.ts';
import type { SavedGame, Store } from './store.ts';

/** Optional account backend for Supabase/Postgres auth, ratings, blocks, and rated settlement. */
export interface AccountAdapter {
  verify(token: string): Promise<PlayerView | null>;
  ratingOf(userId: string, category: RatingCategory): Promise<{ rating: number; deviation: number } | null>;
  blocked(a: string, b: string): Promise<boolean>;
  settle(saved: SavedGame): Promise<{ w: RatingChange; b: RatingChange } | null>;
}

/** One open connection, as the hub sees it. */
export class Peer {
  user: PlayerView | null = null;
  /** Round trip measured by the server itself, in ms. */
  rtt = 0;
  readonly rooms = new Set<string>();
  chat: number[] = [];
  constructor(readonly send: (message: ServerMessage) => void) {}
}

interface Challenge { view: ChallengeView; watchers: Set<Peer>; timer: ReturnType<typeof setTimeout> }
interface Member { view: PlayerView; peers: Set<Peer>; recent: string[]; whites: number; gone?: ReturnType<typeof setTimeout> }

const SECOND = 1000, MINUTE = 60 * SECOND;
const SEEK_LIFE = 10 * MINUTE, CHALLENGE_LIFE = 60 * MINUTE, CHALLENGE_GRACE = 2 * MINUTE, ROOM_LIFE = 30 * MINUTE, MEMBER_LIFE = 10 * MINUTE;
/** Longest delay a timer can hold; longer ones are re-armed. */
const LONGEST = 2 ** 31 - 1;
const newId = () => randomBytes(9).toString('base64url');

/** Everything that happens between connections. All decisions are taken here; clients only ask. */
export class Hub {
  private readonly members = new Map<string, Member>();
  private readonly rooms = new Map<string, Room>();
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly audience = new Map<string, Set<Peer>>();
  private readonly liveWatchers = new Set<Peer>();
  private readonly seeks = new Map<string, Seek & { peer: Peer }>();
  private readonly challenges = new Map<string, Challenge>();
  private pairing: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly store: Store,
    private readonly guests: Guests,
    private readonly now: () => number = Date.now,
    private readonly accounts?: AccountAdapter,
  ) {}

  /** Brings unfinished games back after a restart. */
  async restore(): Promise<number> {
    for (const saved of await this.store.unfinished()) {
      try { this.open(Room.restore(saved, this.now())); } catch (error) { console.error('unreadable game', saved.id, error); }
    }
    return this.rooms.size;
  }

  receive(peer: Peer, raw: string): void {
    let json: unknown;
    try { json = JSON.parse(raw); } catch { return fail(peer, 'badMessage'); }
    const parsed = clientMessage.safeParse(json);
    if (!parsed.success) return fail(peer, 'badMessage', typeof (json as { t?: unknown } | null)?.t === 'string' ? (json as { t: string }).t.slice(0, 40) : undefined);
    const message = parsed.data;
    if (message.t === 'ping') return peer.send({ t: 'pong', at: message.at, now: this.now() });
    if (message.t === 'hello') return this.hello(peer, message);
    if (!peer.user) return fail(peer, 'auth', message.t);
    this.handle(peer, peer.user, message).catch((error) => { console.error(message.t, error); fail(peer, 'internal', message.t); });
  }

  leave(peer: Peer): void {
    this.liveWatchers.delete(peer);
    for (const id of peer.rooms) {
      this.audience.get(id)?.delete(peer);
      const room = this.rooms.get(id);
      if (room && (!peer.user || !room.colorOf(peer.user.id))) this.emitSpectators(room);
    }
    for (const challenge of this.challenges.values()) challenge.watchers.delete(peer);
    const { user } = peer, member = user && this.members.get(user.id);
    if (!user || !member) return;
    member.peers.delete(peer);
    if (this.seeks.get(user.id)?.peer === peer) this.seeks.delete(user.id);
    if (member.peers.size) return;
    this.presence(user.id, this.now());
    clearTimeout(member.gone);
    member.gone = setTimeout(() => {
      for (const c of [...this.challenges.values()]) if (c.view.from.id === user.id) this.endChallenge(c, 'cancelled');
      member.gone = setTimeout(() => this.members.delete(user.id), MEMBER_LIFE);
    }, CHALLENGE_GRACE);
  }

  /** Stops every timer; games stay in the store. */
  close(): void {
    clearTimeout(this.pairing);
    for (const timer of this.timers.values()) clearTimeout(timer);
    for (const challenge of this.challenges.values()) clearTimeout(challenge.timer);
    for (const member of this.members.values()) clearTimeout(member.gone);
  }

  private hello(peer: Peer, message: Extract<ClientMessage, { t: 'hello' }>): void {
    if (message.v !== PROTOCOL_VERSION) return fail(peer, 'upgrade');
    if (peer.user) return fail(peer, 'badMessage', 'hello');
    if (this.accounts && message.token && !message.token.startsWith('g_')) {
      void this.helloAccount(peer, message.token);
      return;
    }
    const known = message.token ? this.guests.verify(message.token) : null;
    const { user, token } = known ? { user: known, token: undefined } : this.guests.create();
    this.finishHello(peer, user, token);
  }

  private async helloAccount(peer: Peer, token: string): Promise<void> {
    try {
      const account = await this.accounts!.verify(token);
      if (peer.user) return;
      if (!account) return fail(peer, 'auth', 'hello');
      this.finishHello(peer, account);
    } catch (error) {
      console.error('helloAccount', error);
      fail(peer, 'auth', 'hello');
    }
  }

  private finishHello(peer: Peer, user: PlayerView, token?: string): void {
    peer.user = user;
    let member = this.members.get(user.id);
    if (!member) this.members.set(user.id, (member = { view: user, peers: new Set(), recent: [], whites: 0 }));
    else member.view = user;
    clearTimeout(member.gone);
    member.peers.add(peer);
    peer.send({ t: 'welcome', v: PROTOCOL_VERSION, you: user, now: this.now(), activeGames: this.playing(user.id).map((r) => r.id), ...(token && { token }) });
    for (const { view } of this.challenges.values()) if (view.from.id === user.id) peer.send({ t: 'challengeCreated', challenge: view });
    if (member.peers.size === 1) this.presence(user.id, null);
  }

  private async handle(peer: Peer, user: PlayerView, message: Exclude<ClientMessage, { t: 'ping' | 'hello' }>): Promise<void> {
    switch (message.t) {
      case 'seek': {
        const refused = this.refuse(user, message.setup) ?? (message.setup.fen ? 'badSetup' : null);
        if (refused) return fail(peer, refused, 'seek');
        const category = categoryOf(parseTimeControl(message.setup.timeControl)!, message.setup.variant);
        const rated = this.accounts && !user.guest ? await this.accounts.ratingOf(user.id, category) : null;
        const since = this.now();
        this.seeks.set(user.id, {
          id: newId(), userId: user.id, setup: message.setup,
          rating: rated?.rating ?? 1500, deviation: rated?.deviation ?? 350,
          since, avoid: new Set(), recent: this.members.get(user.id)!.recent, peer,
        });
        peer.send({ t: 'seeking', since, setup: message.setup });
        return this.match();
      }
      case 'unseek':
        if (this.seeks.delete(user.id)) peer.send({ t: 'seekEnded', reason: 'cancelled' });
        return;
      case 'challenge': {
        const refused = this.refuse(user, message.setup);
        if (refused) return fail(peer, refused, 'challenge');
        const to = message.to ? this.members.get(message.to) : undefined;
        if (message.to && (!to?.peers.size || message.to === user.id)) return fail(peer, 'notFound', 'challenge');
        if (this.accounts && !user.guest && to && !to.view.guest && await this.accounts.blocked(user.id, to.view.id)) {
          return fail(peer, 'blocked', 'challenge');
        }
        for (const c of [...this.challenges.values()]) if (c.view.from.id === user.id) this.endChallenge(c, 'cancelled');
        const view: ChallengeView = { id: newId(), from: user, to: to?.view ?? null, setup: message.setup, createdAt: this.now() };
        const challenge: Challenge = { view, watchers: new Set([peer]), timer: setTimeout(() => this.endChallenge(challenge, 'expired'), CHALLENGE_LIFE) };
        this.challenges.set(view.id, challenge);
        this.tell(user.id, { t: 'challengeCreated', challenge: view });
        if (to) this.tell(to.view.id, { t: 'challenge', challenge: view });
        return;
      }
      case 'watchChallenge': {
        const challenge = this.challenges.get(message.id);
        if (!challenge || (challenge.view.to && ![challenge.view.to.id, challenge.view.from.id].includes(user.id))) return fail(peer, 'notFound', message.id);
        challenge.watchers.add(peer);
        return peer.send({ t: 'challenge', challenge: challenge.view });
      }
      case 'acceptChallenge': {
        const challenge = this.challenges.get(message.id);
        if (!challenge || (challenge.view.to && challenge.view.to.id !== user.id)) return fail(peer, 'notFound', message.id);
        const { from, setup } = challenge.view;
        if (from.id === user.id) return fail(peer, 'ownChallenge', message.id);
        if (this.accounts && !user.guest && !from.guest && await this.accounts.blocked(user.id, from.id)) {
          return fail(peer, 'blocked', message.id);
        }
        const refused = this.refuse(user, setup) ?? this.refuse(from, setup);
        if (refused) return fail(peer, refused, message.id);
        const white = setup.color === 'white' || (setup.color === 'random' && Math.random() < 0.5) ? from : user;
        const room = this.start(white, white === from ? user : from, setup);
        return this.endChallenge(challenge, 'accepted', room.id);
      }
      case 'declineChallenge': {
        const challenge = this.challenges.get(message.id);
        // An open link can be ignored by one reader without closing it for the others.
        if (challenge?.view.to?.id === user.id) this.endChallenge(challenge, 'declined');
        return;
      }
      case 'cancelChallenge': {
        const challenge = this.challenges.get(message.id);
        if (challenge?.view.from.id === user.id) this.endChallenge(challenge, 'cancelled');
        return;
      }
      case 'watchLive':
        this.liveWatchers.add(peer);
        return peer.send({ t: 'liveGames', games: this.liveSummaries() });
      case 'unwatchLive':
        this.liveWatchers.delete(peer);
        return;
      case 'listMyGames':
        return peer.send({ t: 'myGames', games: this.mySummaries(user.id) });
      case 'leave': {
        peer.rooms.delete(message.game);
        this.audience.get(message.game)?.delete(peer);
        const room = this.rooms.get(message.game);
        if (room && !room.colorOf(user.id)) this.emitSpectators(room);
        return;
      }
      case 'join': {
        const room = await this.find(message.game);
        if (!room) return fail(peer, 'notFound', message.game);
        peer.rooms.add(room.id);
        this.audience.get(room.id)!.add(peer);
        peer.send({ t: 'game', game: this.view(room, user.id) });
        if (!room.colorOf(user.id)) this.emitSpectators(room);
        const claim = this.claimIn(room);
        if (claim !== null) peer.send({ t: 'presence', game: room.id, ...this.present(room), claimIn: claim });
        return;
      }
    }
    // What is left belongs to the players of one game.
    const room = await this.find(message.game);
    if (!room) return fail(peer, 'notFound', message.game);
    const color = room.colorOf(user.id);
    if (!color) return fail(peer, 'notPlayer', message.game);
    const now = this.now();
    if (message.t === 'move') {
      const answer = room.move(color, message.uci, message.ply, Math.min(message.lag ?? 0, peer.rtt), now);
      if (answer === 'known') return peer.send({ t: 'game', game: this.view(room, user.id) });
      if (answer === 'flag') { room.flag(color, now); return this.finish(room); }
      if (answer) return peer.send({ t: 'moveRejected', game: room.id, ply: message.ply, code: answer });
      const clock = room.clockAt(now);
      const len = room.saved.moves.length;
      if (room.saved.rated && !room.over) {
        const delayedPly = len - 3;
        for (const watcher of this.audience.get(room.id) ?? []) {
          if (watcher.user && room.colorOf(watcher.user.id)) {
            watcher.send({ t: 'move', game: room.id, ply: len - 1, uci: room.saved.moves[len - 1]!, clock, drawOffer: room.drawOffer });
          } else if (delayedPly >= 0) {
            watcher.send({ t: 'move', game: room.id, ply: delayedPly, uci: room.saved.moves[delayedPly]!, clock, drawOffer: null });
          }
        }
      } else {
        this.cast(room, { t: 'move', game: room.id, ply: len - 1, uci: room.saved.moves[len - 1]!, clock, drawOffer: room.drawOffer });
      }
      if (room.over) return this.finish(room);
      this.store.save(room.saved);
      this.pushLive();
      return this.arm(room);
    }
    if (message.t === 'chat') {
      peer.chat = peer.chat.filter((at) => now - at < 10 * SECOND);
      if (peer.chat.length >= 5) return fail(peer, 'rateLimited', 'chat');
      peer.chat.push(now);
      for (const id of [room.saved.white.id, room.saved.black.id]) this.tell(id, { t: 'chat', game: room.id, from: user.id, text: message.text, at: now });
      return;
    }
    if (message.t === 'rematch') {
      if (!room.over || room.saved.rematchId) return fail(peer, 'notAllowed', 'rematch');
      if (!message.accept) { room.rematchOffer = null; return this.offers(room); }
      if (room.rematchOffer !== opposite(color)) { room.rematchOffer = color; return this.offers(room); }
      const setup: GameSetup = { timeControl: room.saved.timeControl, variant: room.saved.variant, rated: room.saved.rated, color: 'random', ...(room.saved.variant === 'standard' && { fen: room.saved.startFen }) };
      const refused = this.refuse(room.saved.white, setup) ?? this.refuse(room.saved.black, setup);
      if (refused) return fail(peer, refused, 'rematch');
      const next = this.start(room.saved.black, room.saved.white, setup);
      room.saved.rematchId = next.id;
      room.rematchOffer = null;
      this.store.save(room.saved);
      return this.offers(room);
    }
    if (room.over) return fail(peer, 'gameOver', message.game);
    switch (message.t) {
      case 'resign':
        if (room.saved.moves.length < 2) room.abort(now); else room.resign(color, now);
        return this.finish(room);
      case 'abort':
        if (room.saved.moves.length >= 2) return fail(peer, 'notAllowed', 'abort');
        room.abort(now);
        return this.finish(room);
      case 'offerDraw':
        if (!room.offerDraw(color, now)) return fail(peer, 'notAllowed', 'offerDraw');
        return room.over ? this.finish(room) : this.offers(room);
      case 'answerDraw':
        if (room.drawOffer !== opposite(color)) return fail(peer, 'notAllowed', 'answerDraw');
        if (message.accept) { room.offerDraw(color, now); return this.finish(room); }
        room.drawOffer = null;
        return this.offers(room);
      case 'claimDraw':
        return room.claimDraw(color, message.uci, now) ? this.finish(room) : fail(peer, 'notAllowed', 'claimDraw');
      case 'claimAbandon': {
        const claim = this.claimIn(room);
        if (claim === null || claim > 0 || room.away[opposite(color)] === null) return fail(peer, 'notAllowed', 'claimAbandon');
        room.abandon(opposite(color), now);
        return this.finish(room);
      }
    }
  }

  /** Why this player may not start such a game now. */
  private refuse(user: PlayerView, setup: GameSetup): ErrorCode | null {
    if (setup.rated && user.guest) return 'ratedNeedsAccount';
    if (setup.fen) {
      if (setup.rated || setup.variant === 'chess960') return 'badSetup';
      try { const start = Position.fromFen(setup.fen); if (!start.hasLegalMove() || start.isDead()) return 'badSetup'; } catch { return 'badSetup'; }
    }
    return !parseTimeControl(setup.timeControl)!.days && this.playing(user.id).some((room) => room.live) ? 'alreadyPlaying' : null;
  }
  private playing(userId: string): Room[] {
    return [...this.rooms.values()].filter((room) => !room.over && room.colorOf(userId));
  }

  private match(): void {
    clearTimeout(this.pairing);
    const now = this.now();
    for (const seek of [...this.seeks.values()]) if (now - seek.since > SEEK_LIFE) { this.seeks.delete(seek.userId); seek.peer.send({ t: 'seekEnded', reason: 'expired' }); }
    for (const [a, b] of pair([...this.seeks.values()], now)) {
      const { white, black } = assignColors(a, b, (id) => this.members.get(id)?.whites ?? 0);
      this.start(this.members.get(white.userId)!.view, this.members.get(black.userId)!.view, a.setup);
    }
    if (this.seeks.size) this.pairing = setTimeout(() => this.match(), SECOND);
  }

  private start(white: PlayerView, black: PlayerView, setup: GameSetup): Room {
    const room = Room.create({ id: newId(), white, black, variant: setup.variant, timeControl: setup.timeControl, rated: setup.rated, fen: setup.fen, now: this.now() });
    this.open(room);
    this.store.save(room.saved);
    for (const [user, other] of [[white, black], [black, white]] as const) {
      const seek = this.seeks.get(user.id), member = this.members.get(user.id);
      if (seek && this.seeks.delete(user.id)) seek.peer.send({ t: 'seekEnded', reason: 'matched' });
      if (member) { member.recent = [other.id, ...member.recent].slice(0, 5); member.whites += user === white ? 1 : -1; }
      if (!member?.peers.size) room.away[room.colorOf(user.id)!] = this.now();
      this.tell(user.id, { t: 'matched', game: room.id });
    }
    this.pushLive();
    return room;
  }

  private open(room: Room): void {
    this.rooms.set(room.id, room);
    if (!this.audience.has(room.id)) this.audience.set(room.id, new Set());
    for (const color of ['w', 'b'] as const) if (!this.members.get(room.player(color).id)?.peers.size) room.away[color] ??= this.now();
    this.arm(room);
  }

  /** In memory, or brought back from the store for someone who opens an old link. */
  private async find(id: string): Promise<Room | null> {
    const room = this.rooms.get(id);
    if (room) return room;
    const saved = await this.store.find(id);
    if (!saved) return null;
    // Another request may have opened it meanwhile.
    if (!this.rooms.has(id)) this.open(Room.restore(saved, this.now()));
    return this.rooms.get(id)!;
  }

  /** The one timer of a game: flag, unplayed first move, or removal from memory once over. */
  private arm(room: Room): void {
    clearTimeout(this.timers.get(room.id));
    const now = this.now(), { running } = room.saved.clock;
    let due: number, act: () => void;
    if (room.over) {
      due = ROOM_LIFE;
      act = () => {
        if (this.audience.get(room.id)?.size) return this.arm(room);
        for (const map of [this.rooms, this.timers, this.audience]) map.delete(room.id);
      };
    } else if (running) {
      const peers = this.members.get(room.player(running).id)?.peers;
      // A move already on its way still counts, within the lag given back.
      const grace = room.live ? Math.min(300, Math.max(0, ...[...(peers ?? [])].map((p) => p.rtt))) : 0;
      due = room.left(running, now) + grace;
      act = () => { if (room.left(running, this.now()) + grace > 0) return this.arm(room); room.flag(running, this.now()); this.finish(room); };
    } else if (!room.live) {
      return;
    } else {
      due = (speedOf(room.control) === 'bullet' ? 20 : 40) * SECOND;
      act = () => { room.abort(this.now()); this.finish(room); };
    }
    this.timers.set(room.id, setTimeout(due > LONGEST ? () => this.arm(room) : act, Math.min(LONGEST, Math.max(0, due))));
  }

  private finish(room: Room): void {
    this.arm(room);
    const shouldSettle = Boolean(
      room.saved.rated && this.accounts && !room.saved.white.guest && !room.saved.black.guest
      && room.saved.outcome && room.saved.outcome.result !== '*' && room.saved.moves.length >= 2,
    );
    const broadcast = () => {
      this.store.save(room.saved);
      const seen = new Set<Peer>(this.audience.get(room.id));
      for (const color of ['w', 'b'] as const) for (const peer of this.members.get(room.player(color).id)?.peers ?? []) seen.add(peer);
      for (const peer of seen) peer.send({ t: 'ended', game: this.view(room, peer.user!.id) });
      this.pushLive();
    };
    if (!shouldSettle) {
      broadcast();
      return;
    }
    this.accounts!.settle(room.saved)
      .then((change) => { if (change) room.saved.ratingChange = change; })
      .catch((error) => console.error('settle failed', room.id, error))
      .finally(broadcast);
  }

  private endChallenge(challenge: Challenge, reason: 'accepted' | 'declined' | 'cancelled' | 'expired', game?: string): void {
    const { view, watchers, timer } = challenge;
    clearTimeout(timer);
    this.challenges.delete(view.id);
    const seen = new Set(watchers);
    for (const id of [view.from.id, view.to?.id]) for (const peer of (id && this.members.get(id)?.peers) || []) seen.add(peer);
    // Only the two players are led to the board.
    const room = game ? this.rooms.get(game) : undefined;
    for (const peer of seen) peer.send({ t: 'challengeEnded', id: view.id, reason, ...(room && peer.user && room.colorOf(peer.user.id) && { game }) });
  }

  private spectatorCount(room: Room): number {
    let count = 0;
    for (const peer of this.audience.get(room.id) ?? []) {
      if (!peer.user || !room.colorOf(peer.user.id)) count++;
    }
    return count;
  }
  private emitSpectators(room: Room): void {
    this.cast(room, { t: 'spectators', game: room.id, count: this.spectatorCount(room) });
    this.pushLive();
  }
  private liveSummaries(): LiveGameSummary[] {
    return [...this.rooms.values()]
      .filter((r) => !r.over && r.live)
      .sort((a, b) => Number(b.saved.rated) - Number(a.saved.rated) || this.spectatorCount(b) - this.spectatorCount(a) || b.saved.createdAt - a.saved.createdAt)
      .slice(0, 50)
      .map((r) => ({
        id: r.id, white: r.saved.white, black: r.saved.black, variant: r.saved.variant,
        category: categoryOf(r.control, r.saved.variant), timeControl: r.saved.timeControl,
        rated: r.saved.rated, plies: r.saved.moves.length, spectators: this.spectatorCount(r), createdAt: r.saved.createdAt,
      }));
  }
  private mySummaries(userId: string): MyGameSummary[] {
    const now = this.now();
    return this.playing(userId)
      .sort((a, b) => Number(a.game.turn === a.colorOf(userId)) === Number(b.game.turn === b.colorOf(userId)) ? a.left(a.game.turn, now) - b.left(b.game.turn, now) : a.game.turn === a.colorOf(userId) ? -1 : 1)
      .map((r) => ({
        id: r.id, white: r.saved.white, black: r.saved.black, you: r.colorOf(userId)!, turn: r.game.turn,
        variant: r.saved.variant, category: categoryOf(r.control, r.saved.variant), timeControl: r.saved.timeControl,
        rated: r.saved.rated, plies: r.saved.moves.length, clock: r.clockAt(now), createdAt: r.saved.createdAt,
      }));
  }
  private pushLive(): void {
    if (!this.liveWatchers.size) return;
    const message: ServerMessage = { t: 'liveGames', games: this.liveSummaries() };
    for (const peer of this.liveWatchers) peer.send(message);
  }

  private isPresent(userId: string): boolean { return Boolean(this.members.get(userId)?.peers.size); }
  private present(room: Room): { w: boolean; b: boolean } { return { w: this.isPresent(room.saved.white.id), b: this.isPresent(room.saved.black.id) }; }
  private view(room: Room, userId: string) { return room.view(userId, this.now(), (color) => this.isPresent(room.player(color).id), this.spectatorCount(room)); }

  /** ms before an absent player's game can be claimed; null when nobody is missing, or when the clock alone decides. */
  private claimIn(room: Room): number | null {
    if (room.over || !room.live || room.saved.moves.length < 2) return null;
    const since = room.away.w ?? room.away.b;
    if (since === null || (room.away.w !== null && room.away.b !== null)) return null;
    const patience = { bullet: 20, blitz: 40, rapid: 90, classical: 180, correspondence: 0 }[speedOf(room.control)] * SECOND;
    return Math.max(0, since + patience - this.now());
  }
  private presence(userId: string, awaySince: number | null): void {
    for (const room of this.rooms.values()) {
      const color = room.colorOf(userId);
      if (!color) continue;
      room.away[color] = awaySince;
      this.cast(room, { t: 'presence', game: room.id, ...this.present(room), claimIn: this.claimIn(room) });
    }
  }

  private offers(room: Room): void { this.cast(room, { t: 'offers', game: room.id, drawOffer: room.drawOffer, rematchOffer: room.rematchOffer, rematchId: room.saved.rematchId }); }
  private cast(room: Room, message: ServerMessage): void { for (const peer of this.audience.get(room.id) ?? []) peer.send(message); }
  private tell(userId: string, message: ServerMessage): void { for (const peer of this.members.get(userId)?.peers ?? []) peer.send(message); }
}

const fail = (peer: Peer, code: ErrorCode, re?: string): void => peer.send({ t: 'error', code, ...(re && { re }) });
