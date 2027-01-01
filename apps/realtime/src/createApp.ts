import { randomBytes } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import { PostgresDatabase, verifyAccessToken } from '@roque/database';
import { isProvisional } from '@roque/ratings';
import { WebSocketServer, type WebSocket } from 'ws';
import { Guests } from './guests.ts';
import { Hub, Peer, type AccountAdapter } from './hub.ts';
import { DatabaseStore, FileStore, MemoryStore, type Store } from './store.ts';

export interface RealtimeApp {
  http: Server;
  sockets: WebSocketServer;
  hub: Hub;
  store: Store;
  db: PostgresDatabase | null;
  accounts: AccountAdapter | undefined;
  where: string;
  stopHeartbeat: () => void;
}

const MAX_PER_ADDRESS = 20;
/** Messages per second a connection may sustain, and how many it may send at once. */
const RATE = 12, BURST = 40;

export function createRealtimeApp(env: NodeJS.ProcessEnv = process.env): RealtimeApp {
  const { DATA_DIR, GUEST_SECRET, ALLOWED_ORIGINS = '', NODE_ENV, TRUST_PROXY, DATABASE_URL, SUPABASE_JWT_SECRET, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = env;
  const production = NODE_ENV === 'production';
  const origins = ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean);
  if (production && (!GUEST_SECRET || GUEST_SECRET.length < 32)) throw new Error('GUEST_SECRET must hold at least 32 characters in production');
  if (production && !origins.length) throw new Error('ALLOWED_ORIGINS must list the site in production');

  const db = DATABASE_URL ? new PostgresDatabase(DATABASE_URL) : null;
  const store: Store = db ? new DatabaseStore(db) : DATA_DIR ? new FileStore(DATA_DIR) : new MemoryStore();
  const accounts: AccountAdapter | undefined = db && (SUPABASE_JWT_SECRET || (SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY))
    ? {
        async verify(token) {
          const verified = await verifyAccessToken(token, {
            jwtSecret: SUPABASE_JWT_SECRET,
            supabaseUrl: SUPABASE_URL,
            supabaseKey: SUPABASE_PUBLISHABLE_KEY,
          });
          if (!verified) return null;
          const profile = await db.getProfile(verified.id);
          const blitz = await db.getRating(verified.id, 'blitz');
          return {
            id: verified.id,
            name: profile?.handle ?? `player_${verified.id.slice(0, 6)}`,
            guest: false,
            ...(blitz && { rating: Math.round(blitz.rating), provisional: isProvisional(blitz) }),
            ...(profile?.country && { country: profile.country }),
          };
        },
        async ratingOf(userId, category) {
          const row = await db.getRating(userId, category);
          return row ? { rating: row.rating, deviation: row.deviation } : null;
        },
        blocked: (a, b) => db.isBlocked(a, b),
        async settle(saved) {
          const settled = await db.settleRatedGame(saved);
          return settled ? settled.change : null;
        },
      }
    : undefined;
  const hub = new Hub(store, new Guests(GUEST_SECRET ?? randomBytes(32).toString('hex')), Date.now, accounts);

  const addresses = new Map<string, number>();
  const alive = new WeakMap<WebSocket, { peer: Peer; sentAt: number; answered: boolean }>();
  let beat: ReturnType<typeof setInterval> | null = null;

  const stopHeartbeat = () => {
    if (beat !== null) {
      clearInterval(beat);
      beat = null;
    }
  };
  const ensureHeartbeat = () => {
    if (beat !== null) return;
    // Also measures the round trip, and drops connections that stopped answering.
    beat = setInterval(() => {
      if (sockets.clients.size === 0) {
        stopHeartbeat();
        return;
      }
      for (const ws of sockets.clients) {
        const state = alive.get(ws)!;
        if (!state.answered) { ws.terminate(); continue; }
        state.answered = false;
        state.sentAt = Date.now();
        ws.ping();
      }
    }, 8000);
  };

  const http = createServer((request, response) => {
    const ok = request.url === '/health';
    response.writeHead(ok ? 200 : 404, { 'content-type': 'text/plain', 'cache-control': 'no-store' }).end(ok ? 'ok' : 'not found');
  });
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 8 * 1024 });

  http.on('upgrade', (request, socket, head) => {
    const refuse = (status: string) => { socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`); };
    // The last address is the one our own proxy saw; earlier ones are whatever the client wrote.
    const address = (TRUST_PROXY && String(request.headers['x-forwarded-for'] ?? '').split(',').at(-1)?.trim()) || request.socket.remoteAddress || '';
    if (origins.length && !origins.includes(request.headers.origin ?? '')) return refuse('403 Forbidden');
    if ((addresses.get(address) ?? 0) >= MAX_PER_ADDRESS) return refuse('429 Too Many Requests');
    sockets.handleUpgrade(request, socket, head, (ws) => {
      addresses.set(address, (addresses.get(address) ?? 0) + 1);
      const peer = new Peer((message) => { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(message)); });
      const state = { peer, sentAt: Date.now(), answered: true };
      alive.set(ws, state);
      ws.ping();
      ensureHeartbeat();
      let tokens = BURST, refilled = Date.now();
      ws.on('pong', () => { state.answered = true; peer.rtt = Date.now() - state.sentAt; });
      ws.on('message', (data, binary) => {
        const now = Date.now();
        tokens = Math.min(BURST, tokens + ((now - refilled) / 1000) * RATE);
        refilled = now;
        if (binary || tokens < 1) { ws.close(1008, 'rate'); return; }
        tokens--;
        hub.receive(peer, data.toString());
      });
      ws.on('error', () => ws.terminate());
      ws.on('close', () => {
        const left = (addresses.get(address) ?? 1) - 1;
        if (left) addresses.set(address, left); else addresses.delete(address);
        hub.leave(peer);
        if (sockets.clients.size === 0) stopHeartbeat();
      });
    });
  });

  const where = db ? 'games in Postgres' : DATA_DIR ? `games in ${DATA_DIR}` : 'games in memory only';
  return { http, sockets, hub, store, db, accounts, where, stopHeartbeat };
}
