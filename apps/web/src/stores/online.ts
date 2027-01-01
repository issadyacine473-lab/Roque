'use client';

import { PROTOCOL_VERSION, type ChallengeView, type ClientMessageInput, type GameSetup, type GameView, type LiveGameSummary, type MyGameSummary, type ServerMessage } from '@roque/shared';
import { create } from 'zustand';
import { features, REALTIME_URL } from '@/lib/env';
import { accountToken } from '@/lib/supabase';
import { play } from '@/lib/sound';
import { useIdentity } from './identity';

export interface ChatLine { from: string; text: string; at: number }
export interface OnlineGame {
  view: GameView;
  /** Move played here and not yet confirmed. Sent again after a reconnection; the server ignores duplicates. */
  pending: { uci: string; ply: number } | null;
  chat: ChatLine[];
  claimAt: number | null;
}

interface State {
  status: 'off' | 'connecting' | 'online' | 'offline';
  /** Server clock minus this device's clock, in ms. */
  offset: number;
  latency: number;
  seeking: { since: number; setup: GameSetup } | null;
  games: Record<string, OnlineGame>;
  missing: Record<string, true>;
  activeGames: string[];
  liveGames: LiveGameSummary[];
  myGames: MyGameSummary[];
  /** Invitations received while online. */
  incoming: ChallengeView[];
  /** The invitation this browser created and is waiting on. */
  outgoing: ChallengeView | null;
  /** Invitation opened from a link. */
  viewed: Record<string, ChallengeView | 'gone'>;
  /** Set when a game is ready; the router effect consumes it. */
  goTo: string | null;
  lastError: { code: string; re?: string; at: number } | null;
}

export const useOnline = create<State>(() => ({
  status: 'off', offset: 0, latency: 0, seeking: null, games: {}, missing: {}, activeGames: [], liveGames: [], myGames: [], incoming: [], outgoing: null, viewed: {}, goTo: null, lastError: null,
}));

const GUEST_KEY = 'roque:guest';
/** True once this browser has played online. */
export const hasGuest = (): boolean => features.online && localStorage.getItem(GUEST_KEY) !== null;
let socket: WebSocket | null = null;
let attempts = 0;
let retry: ReturnType<typeof setTimeout> | undefined;
let heartbeat: ReturnType<typeof setInterval> | undefined;
let wanted = false;
const joined = new Set<string>();
const outbox: ClientMessageInput[] = [];
const { setState: set, getState: get } = useOnline;

function raw(message: ClientMessageInput): boolean {
  if (socket?.readyState !== WebSocket.OPEN) return false;
  socket.send(JSON.stringify(message));
  return true;
}

/** Sends now, or right after the next successful connection. */
export function send(message: ClientMessageInput): void {
  if (get().status === 'online' && raw(message)) return;
  outbox.push(message);
  connect();
}

export function connect(): void {
  if (!features.online || typeof window === 'undefined') return;
  wanted = true;
  if (socket && socket.readyState <= WebSocket.OPEN) return;
  clearTimeout(retry);
  set({ status: get().status === 'offline' ? 'offline' : 'connecting' });
  const ws = new WebSocket(REALTIME_URL!);
  socket = ws;
  ws.onopen = async () => {
    const token = (await accountToken()) ?? localStorage.getItem(GUEST_KEY) ?? undefined;
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: 'hello', v: PROTOCOL_VERSION, token } satisfies ClientMessageInput));
  };
  ws.onmessage = (event) => receive(JSON.parse(event.data as string) as ServerMessage);
  ws.onclose = () => {
    if (socket !== ws) return;
    socket = null;
    clearInterval(heartbeat);
    set({ status: 'offline', seeking: null });
    if (!wanted) return;
    const delay = Math.min(15_000, 400 * 2 ** attempts++) * (0.7 + Math.random() * 0.6);
    retry = setTimeout(connect, delay);
  };
}

/** Signs out of the socket and comes back with the current credentials. */
export function reconnect(): void {
  attempts = 0;
  const ws = socket;
  socket = null;
  clearInterval(heartbeat);
  ws?.close();
  set({ status: 'connecting', games: {}, activeGames: [], liveGames: [], myGames: [], seeking: null, incoming: [], outgoing: null });
  useIdentity.setState({ me: null, unread: 0 });
  connect();
}

if (typeof window !== 'undefined') {
  addEventListener('online', () => { attempts = 0; if (wanted) connect(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && wanted && get().status !== 'online') { attempts = 0; connect(); } });
}

const patchGame = (id: string, patch: (game: OnlineGame) => OnlineGame) =>
  set((s) => (s.games[id] ? { games: { ...s.games, [id]: patch(s.games[id]) } } : s));

let watchingLive = false;

function receive(message: ServerMessage): void {
  switch (message.t) {
    case 'welcome': {
      attempts = 0;
      if (message.token) localStorage.setItem(GUEST_KEY, message.token);
      useIdentity.setState({ me: message.you });
      set({ status: 'online', offset: message.now - Date.now(), activeGames: message.activeGames });
      for (const game of joined) raw({ t: 'join', game });
      for (const [id, { pending }] of Object.entries(get().games)) if (pending) raw({ t: 'move', game: id, ...pending });
      if (watchingLive) raw({ t: 'watchLive' });
      if (message.activeGames.length > 0) raw({ t: 'listMyGames' });
      for (const queued of outbox.splice(0)) raw(queued);
      const beat = () => raw({ t: 'ping', at: performance.now() });
      beat();
      clearInterval(heartbeat);
      heartbeat = setInterval(beat, 8000);
      return;
    }
    case 'pong': {
      const trip = performance.now() - message.at;
      set((s) => ({ latency: s.latency ? s.latency * 0.7 + trip * 0.3 : trip, offset: trip < 400 || !s.latency ? message.now + trip / 2 - Date.now() : s.offset }));
      return;
    }
    case 'seeking': return set({ seeking: { since: Date.now() - Math.max(0, Date.now() + get().offset - message.since), setup: message.setup } });
    case 'seekEnded': return set({ seeking: null });
    case 'matched':
      raw({ t: 'listMyGames' });
      return set((s) => ({ seeking: null, goTo: message.game, activeGames: [...new Set([...s.activeGames, message.game])] }));
    case 'challengeCreated': return set({ outgoing: message.challenge });
    case 'challenge': {
      const mine = message.challenge.from.id === useIdentity.getState().me?.id;
      set((s) => ({
        viewed: { ...s.viewed, [message.challenge.id]: message.challenge },
        incoming: !mine && message.challenge.to && !s.incoming.some((c) => c.id === message.challenge.id) ? [...s.incoming, message.challenge] : s.incoming,
      }));
      if (!mine && message.challenge.to) play('notify');
      return;
    }
    case 'challengeEnded':
      if (message.game) raw({ t: 'listMyGames' });
      return set((s) => ({
        incoming: s.incoming.filter((c) => c.id !== message.id),
        outgoing: s.outgoing?.id === message.id ? null : s.outgoing,
        viewed: { ...s.viewed, [message.id]: 'gone' },
        goTo: message.game ?? s.goTo,
      }));
    case 'game': {
      const { game } = message;
      set((s) => {
        const held = s.games[game.id];
        const pending = held?.pending && held.pending.ply === game.moves.length ? held.pending : null;
        const { [game.id]: _, ...missing } = s.missing;
        return { missing, games: { ...s.games, [game.id]: { view: game, pending, chat: held?.chat ?? [], claimAt: held?.claimAt ?? null } } };
      });
      return;
    }
    case 'move':
      return patchGame(message.game, (game) => {
        if (message.ply < game.view.moves.length) return { ...game, view: { ...game.view, clock: message.clock } };
        if (message.ply > game.view.moves.length) { raw({ t: 'join', game: message.game }); return game; }
        const mover = message.ply % 2 === (game.view.startFen.split(' ')[1] === 'b' ? 1 : 0) ? 'w' : 'b';
        return {
          ...game, pending: game.pending?.ply === message.ply ? null : game.pending,
          view: { ...game.view, moves: [...game.view.moves, message.uci], clocks: [...game.view.clocks, message.clock[mover] / 1000], clock: message.clock, drawOffer: message.drawOffer },
        };
      });
    case 'moveRejected':
      patchGame(message.game, (game) => ({ ...game, pending: null }));
      raw({ t: 'join', game: message.game });
      return;
    case 'ended':
      set((s) => ({ activeGames: s.activeGames.filter((id) => id !== message.game.id), myGames: s.myGames.filter((g) => g.id !== message.game.id) }));
      return patchGame(message.game.id, (game) => ({ ...game, view: message.game, pending: null, claimAt: null }));
    case 'offers': {
      const { game: id, drawOffer, rematchOffer, rematchId } = message;
      if (rematchId && get().games[id]?.view.you) set((s) => ({ goTo: rematchId, activeGames: [...new Set([...s.activeGames, rematchId])] }));
      return patchGame(id, (game) => ({ ...game, view: { ...game.view, drawOffer, rematchOffer, rematchId } }));
    }
    case 'presence':
      return patchGame(message.game, (game) => ({ ...game, view: { ...game.view, presence: { w: message.w, b: message.b } }, claimAt: message.claimIn === null ? null : Date.now() + message.claimIn }));
    case 'spectators':
      return patchGame(message.game, (game) => ({ ...game, view: { ...game.view, spectators: message.count } }));
    case 'liveGames':
      return set({ liveGames: message.games });
    case 'myGames':
      return set({ myGames: message.games, activeGames: message.games.map((g) => g.id) });
    case 'chat':
      return patchGame(message.game, (game) => ({ ...game, chat: [...game.chat.slice(-99), { from: message.from, text: message.text, at: message.at }] }));
    case 'notify':
      useIdentity.setState((s) => ({ unread: s.unread + 1 }));
      return;
    case 'error':
      if (message.code === 'notFound' && message.re) set((s) => ({ missing: { ...s.missing, [message.re!]: true } }));
      if (message.code === 'auth') localStorage.removeItem(GUEST_KEY);
      return set({ lastError: { code: message.code, re: message.re, at: Date.now() }, seeking: message.re === 'seek' ? null : get().seeking });
  }
}

export const online = {
  seek: (setup: GameSetup) => send({ t: 'seek', setup }),
  unseek: () => { send({ t: 'unseek' }); set({ seeking: null }); },
  join(game: string) { joined.add(game); if (get().status === 'online') raw({ t: 'join', game }); else connect(); },
  leave(game: string) { joined.delete(game); raw({ t: 'leave', game }); },
  watchLive() { watchingLive = true; if (get().status === 'online') raw({ t: 'watchLive' }); else connect(); },
  unwatchLive() { watchingLive = false; raw({ t: 'unwatchLive' }); },
  listMyGames() { if (get().status === 'online') raw({ t: 'listMyGames' }); else connect(); },
  move(game: string, uci: string) {
    const held = get().games[game];
    if (!held || held.pending) return;
    const pending = { uci, ply: held.view.moves.length };
    patchGame(game, (g) => ({ ...g, pending }));
    raw({ t: 'move', game, ...pending, lag: Math.round(get().latency) });
  },
  arrive: () => set({ goTo: null }),
};
