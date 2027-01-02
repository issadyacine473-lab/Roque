'use client';

import { parseTimeControl, speedOf, type ActiveGame, type ChallengeView, type ClientMessageInput, type ErrorCode, type GameSetup, type GameView, type ServerMessage } from '@roque/shared';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { create } from 'zustand';
import { features } from '@/lib/env';
import { play } from '@/lib/sound';
import { ask, dropGuest, hasAccount, hasGuest, keepGuest, supabase } from '@/lib/supabase';
import { useIdentity } from './identity';

export interface OnlineGame {
  view: GameView;
  you: 'w' | 'b' | null;
  /** Move played here and not yet confirmed. Sent again until the server answers, which ignores duplicates. */
  pending: { uci: string; ply: number } | null;
  /** When each side was last heard of, in server time. */
  seen: { w: number; b: number } | null;
}

interface State {
  status: 'off' | 'connecting' | 'online' | 'offline';
  /** Server clock minus this device's clock, in ms. */
  offset: number;
  latency: number;
  seeking: { since: number; setup: GameSetup } | null;
  games: Record<string, OnlineGame>;
  missing: Record<string, true>;
  active: ActiveGame[];
  /** Invitations sent to this person. */
  incoming: ChallengeView[];
  /** The one this person is waiting on. */
  outgoing: ChallengeView | null;
  /** Set when a game is ready; the router effect consumes it. */
  goTo: string | null;
  /** Something went wrong, or is worth saying; shown once. */
  notice: { code: ErrorCode | 'slowSeek' | 'started' | 'declined' | 'network'; at: number } | null;
}

export const useOnline = create<State>(() => ({ status: 'off', offset: 0, latency: 0, seeking: null, games: {}, missing: {}, active: [], incoming: [], outgoing: null, goTo: null, notice: null }));
const { setState: set, getState: get } = useOnline;
const say = (code: NonNullable<State['notice']>['code']) => set({ notice: { code, at: Date.now() } });

/** Without news for this long, a player is considered away. Same number as on the server. */
const AWAY = 20_000;
const PATIENCE = { bullet: 25, blitz: 45, rapid: 90, classical: 180 } as const;
export const slow = (control: string): boolean => Boolean(parseTimeControl(control)?.days);
/** When an absent opponent's game can be claimed, in server time; null while they are here. */
export function claimAt({ view, you, seen }: OnlineGame, now: number): number | null {
  if (!you || !seen || view.status === 'ended' || view.moves.length < 2 || slow(view.timeControl)) return null;
  const last = seen[you === 'w' ? 'b' : 'w'], speed = view.variant === 'chess960' ? 'rapid' : speedOf(parseTimeControl(view.timeControl)!);
  return now - last < AWAY ? null : last + PATIENCE[speed as keyof typeof PATIENCE] * 1000 + 1000;
}

let inbox: string | null = null, channel: RealtimeChannel | null = null, attempts = 0, generation = 0;
let retry: ReturnType<typeof setTimeout> | undefined, beating: ReturnType<typeof setTimeout> | undefined, searching: ReturnType<typeof setTimeout> | undefined;
const joined = new Map<string, { channel: RealtimeChannel | null; alarm?: ReturnType<typeof setTimeout> }>();
const arrived = new Set<string>();
let accepting = false;

// Connection -------------------------------------------------------------------------------------------------------

export function connect(): void {
  if (!features.online || typeof window === 'undefined' || ['connecting', 'online'].includes(get().status)) return;
  void hello();
}

/** Says who we are, and learns what is waiting. */
async function hello(): Promise<void> {
  const mine = ++generation;
  clearTimeout(retry);
  if (get().status !== 'online') set({ status: get().status === 'offline' ? 'offline' : 'connecting' });
  try {
    let answer = await ask({ t: 'hello' });
    if (answer.t === 'error' && answer.code === 'auth') {
      // The account is gone, or the guest was forgotten: start again as somebody new.
      if (hasAccount()) { await (await supabase()).auth.signOut({ scope: 'local' }); useIdentity.setState({ signedIn: false }); }
      dropGuest();
      answer = await ask({ t: 'hello' });
    }
    if (mine !== generation) return;
    if (answer.t !== 'welcome') throw new Error('refused');
    attempts = 0;
    if (answer.token) keepGuest(answer.token);
    const { you, unread, now, games, challenges } = answer;
    useIdentity.setState({ me: you, unread, signedIn: !you.guest });
    set((s) => ({ status: 'online', offset: s.latency ? s.offset : now - Date.now(), active: games, incoming: challenges.filter((c) => c.to?.id === you.id), outgoing: challenges.find((c) => c.from.id === you.id) ?? null }));
    await listen(answer.inbox);
    for (const id of joined.keys()) void enter(id);
    beat();
  } catch {
    if (mine !== generation) return;
    set({ status: 'offline' });
    retry = setTimeout(() => void hello(), Math.min(20_000, 800 * 2 ** attempts++) * (0.7 + Math.random() * 0.6));
  }
}

async function listen(name: string): Promise<void> {
  if (inbox === name) return;
  const client = await supabase();
  if (channel) void client.removeChannel(channel);
  inbox = name;
  channel = client.channel(`inbox:${name}`, { config: { private: true } }).on('broadcast', { event: 'm' }, ({ payload }) => hear((payload as { m: ServerMessage }).m)).subscribe();
}

/** Forgets the connection and comes back with the current credentials. */
export async function reconnect(): Promise<void> {
  generation++;
  attempts = 0;
  for (const timer of [retry, beating, searching]) clearTimeout(timer);
  const former = [channel, ...[...joined.values()].map((j) => j.channel)];
  channel = inbox = null;
  for (const j of joined.values()) { j.channel = null; clearTimeout(j.alarm); }
  set({ status: 'off', games: {}, active: [], seeking: null, incoming: [], outgoing: null, missing: {} });
  useIdentity.setState({ me: null, unread: 0, signedIn: hasAccount() });
  if (former.some(Boolean)) { const client = await supabase(); for (const c of former) if (c) void client.removeChannel(c); }
  connect();
}

/** The game on screen that is being played live, if any. */
const running = () => [...joined.keys()].find((id) => get().games[id]?.view.status === 'playing');
/** "Still here": presence, the server's time, and whether a message got lost. */
function beat(): void {
  clearTimeout(beating);
  const live = running();
  beating = setTimeout(async () => {
    // A hidden page with nothing at stake keeps quiet.
    if (document.visibilityState === 'hidden' && !live && !get().seeking && !get().outgoing) return beat();
    const sent = performance.now(), game = live ?? [...joined.keys()][0] ?? null;
    try {
      const { data, error } = await (await supabase()).rpc('touch', { box: inbox, game });
      if (error) throw error;
      const trip = performance.now() - sent, { now, known, game: state } = data as { now: number; known: boolean; game: { version: number; over: boolean; w: number; b: number } | null };
      set((s) => ({ status: 'online', latency: s.latency ? s.latency * 0.7 + trip * 0.3 : trip, offset: trip < 500 || !s.latency ? now + trip / 2 - Date.now() : s.offset }));
      if (!known) { void hello(); return; }
      const held = game ? get().games[game] : undefined;
      if (game && state) {
        if (held) patch(game, (g) => ({ ...g, seen: { w: state.w, b: state.b } }));
        if (!held || held.view.version < state.version) void enter(game);
      }
      beat();
    } catch { set({ status: 'offline' }); retry = setTimeout(() => void hello(), 1500); }
  }, live ? 3000 : 10_000);
}

if (typeof window !== 'undefined') {
  const wake = () => { if (['off', 'connecting'].includes(get().status)) return; attempts = 0; void hello(); };
  addEventListener('online', wake);
  addEventListener('offline', () => { if (get().status === 'online') set({ status: 'offline' }); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });
}

// What the server says ---------------------------------------------------------------------------------------------

const patch = (id: string, change: (game: OnlineGame) => OnlineGame) => set((s) => (s.games[id] ? { games: { ...s.games, [id]: change(s.games[id]) } } : s));

/** An older view never replaces a newer one, whatever the road it took. */
function show(view: GameView): void {
  const me = useIdentity.getState().me?.id, held = get().games[view.id];
  if (held && held.view.version > view.version) return;
  const you = view.white.id === me ? 'w' : view.black.id === me ? 'b' : null, ended = view.status === 'ended';
  const pending = held?.pending && !ended && held.pending.ply === view.moves.length ? held.pending : null;
  const { [view.id]: _, ...missing } = get().missing;
  set((s) => ({ missing, games: { ...s.games, [view.id]: { view, you, pending, seen: held?.seen ?? null } }, active: ended ? s.active.filter((g) => g.id !== view.id) : s.active }));
  if (you && view.rematchId && held && !held.view.rematchId) arrive(view.rematchId);
  alarm(view, you !== null);
}
/** Asks the server to look at the clock once it should have run out. */
function alarm(view: GameView, player: boolean): void {
  const entry = joined.get(view.id);
  if (!entry) return;
  clearTimeout(entry.alarm);
  if (view.status === 'ended') return;
  const { clock } = view, due = clock.running ? clock.at + clock[clock.running] : clock.at + (speedOf(parseTimeControl(view.timeControl)!) === 'bullet' ? 20_000 : 40_000);
  const wait = due - (Date.now() + get().offset) + 700 + (player ? 0 : 3000);
  if (wait < 2 ** 31) entry.alarm = setTimeout(() => void request({ t: 'flag', game: view.id }), Math.max(300, wait));
}
/** A game to go to, once. */
function arrive(id: string): void {
  if (arrived.has(id)) return;
  arrived.add(id);
  clearTimeout(searching);
  set({ goTo: id, seeking: null, outgoing: null });
}

/** News from the channels. */
function hear(message: ServerMessage): void {
  const { me } = useIdentity.getState();
  switch (message.t) {
    case 'game': return show(message.game);
    case 'matched': {
      const waiting = get().seeking ?? get().outgoing, here = [...joined.keys()].some((id) => get().games[id]?.view.rematchOffer);
      // A game over several days may start while its player is doing something else.
      if (here || (waiting && !slow(waiting.setup.timeControl))) arrive(message.game);
      else if (!accepting && !arrived.has(message.game)) say('started');
      void hello();
      return;
    }
    case 'challenge':
      if (message.challenge.to?.id !== me?.id) return;
      set((s) => ({ incoming: [...s.incoming.filter((c) => c.id !== message.challenge.id && c.from.id !== message.challenge.from.id), message.challenge] }));
      play('notify');
      return;
    case 'challengeEnded':
      if (message.reason === 'declined' && get().outgoing?.id === message.id) say('declined');
      return set((s) => ({ incoming: s.incoming.filter((c) => c.id !== message.id), outgoing: s.outgoing?.id === message.id ? null : s.outgoing }));
    case 'turn': if (!joined.has(message.game)) { play('notify'); void hello(); } return;
    case 'notify': return useIdentity.setState((s) => ({ unread: s.unread + 1 }));
  }
}

/** Asks, and takes the answer in. */
async function request(message: ClientMessageInput): Promise<ServerMessage | null> {
  let answer: ServerMessage;
  try { answer = await ask(message); } catch { say('network'); return null; }
  if (answer.t === 'game') show(answer.game);
  else if (answer.t === 'matched') arrive(answer.game);
  else if (answer.t === 'error') { if (answer.game) show(answer.game); else if (answer.code === 'auth') void hello(); }
  return answer;
}
const refused = (answer: ServerMessage | null): boolean => { if (answer?.t === 'error') say(answer.code); return !answer || answer.t === 'error'; };

async function enter(id: string): Promise<void> {
  const entry = joined.get(id);
  if (!entry) return;
  if (!entry.channel) {
    const client = await supabase();
    if (!joined.has(id)) return;
    entry.channel ??= client.channel(`game:${id}`, { config: { private: true } }).on('broadcast', { event: 'm' }, ({ payload }) => hear((payload as { m: ServerMessage }).m)).subscribe();
  }
  try {
    const answer = await ask({ t: 'join', game: id });
    if (answer.t === 'game') show(answer.game);
    else if (answer.t === 'error' && answer.code === 'notFound') set((s) => ({ missing: { ...s.missing, [id]: true } }));
  } catch { /* The next beat tries again. */ }
}

// What this person asks --------------------------------------------------------------------------------------------

async function search(setup: GameSetup): Promise<void> {
  const answer = await request({ t: 'seek', setup });
  const seeking = get().seeking;
  if (!seeking || seeking.setup !== setup) return;
  if (answer?.t === 'error') { say(answer.code); return set({ seeking: null }); }
  if (slow(setup.timeControl)) { if (answer?.t === 'seeking') { set({ seeking: null }); say('slowSeek'); } return; }
  searching = setTimeout(() => void search(setup), Date.now() - seeking.since < 20_000 ? 2500 : 5000);
}

async function insist(id: string): Promise<void> {
  const held = get().games[id], pending = held?.pending;
  if (!pending) return;
  let answer: ServerMessage;
  try { answer = await ask({ t: 'move', game: id, ...pending, lag: Math.min(5000, Math.round(get().latency)) }); } catch {
    setTimeout(() => { if (get().games[id]?.pending === pending) void insist(id); }, 1200);
    return;
  }
  if (answer.t === 'game') return show(answer.game);
  patch(id, (g) => ({ ...g, pending: null }));
  if (answer.t === 'error' && answer.game) show(answer.game); else void enter(id);
}

export const online = {
  seek(setup: GameSetup) { clearTimeout(searching); set({ seeking: { since: Date.now(), setup } }); void search(setup); beat(); },
  unseek() { clearTimeout(searching); set({ seeking: null }); void ask({ t: 'unseek' }).catch(() => undefined); },
  join(id: string) { if (!joined.has(id)) joined.set(id, { channel: null }); arrived.add(id); if (get().status === 'online') { void enter(id); beat(); } else connect(); },
  leave(id: string) {
    const entry = joined.get(id);
    joined.delete(id);
    clearTimeout(entry?.alarm);
    if (entry?.channel) void supabase().then((client) => client.removeChannel(entry.channel!));
    // The list of running games may have changed since.
    if (get().status === 'online') void hello();
  },
  move(id: string, uci: string) {
    const held = get().games[id];
    if (!held || held.pending) return;
    patch(id, (g) => ({ ...g, pending: { uci, ply: held.view.moves.length } }));
    void insist(id);
  },
  /** Resign, draw, rematch: whatever needs one answer. True when it was accepted. */
  async act(message: Extract<ClientMessageInput, { game: string }>): Promise<boolean> { return !refused(await request(message)); },
  async invite(setup: GameSetup, to?: string): Promise<ChallengeView | null> {
    const answer = await request({ t: 'challenge', setup, to });
    if (refused(answer) || answer?.t !== 'challenge') return null;
    set({ outgoing: answer.challenge });
    return answer.challenge;
  },
  async accept(id: string): Promise<boolean> { accepting = true; const ok = !refused(await request({ t: 'acceptChallenge', id })); accepting = false; set((s) => ({ incoming: s.incoming.filter((c) => c.id !== id) })); return ok; },
  decline(id: string) { set((s) => ({ incoming: s.incoming.filter((c) => c.id !== id) })); void request({ t: 'declineChallenge', id }); },
  cancel(id: string) { set({ outgoing: null }); void request({ t: 'cancelChallenge', id }); },
  /** An invitation opened from a link; null when it no longer stands. Throws when the server cannot be reached. */
  async look(id: string): Promise<ChallengeView | null> { const answer = await ask({ t: 'watchChallenge', id }); return answer.t === 'challenge' ? answer.challenge : null; },
  refresh: () => void hello(),
  arrive: () => set({ goTo: null }),
};
/** True when this browser has something online worth connecting for. */
export const worthConnecting = (): boolean => hasAccount() || hasGuest();
