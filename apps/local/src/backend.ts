import { createHash, randomUUID } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { serve } from '@roque/server';
import { WebSocketServer, type WebSocket } from 'ws';

/**
 * Just enough of Supabase to run ROQUE without an account there: the real migrations in an embedded Postgres, the real
 * game function, and small stand-ins for sign-in and channels. For development and tests only: everything is in memory.
 */
const SERVICE = 'local-service-key', MIGRATIONS = new URL('../../../supabase/migrations/', import.meta.url);
const STUBS = `
  create role anon; create role authenticated; create role service_role;
  create schema extensions; create schema auth; create schema realtime;
  grant usage on schema auth, realtime to anon, authenticated, service_role;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text unique not null, password text not null);
  create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'sub')::uuid $$;
  create table realtime.messages (topic text, extension text, payload jsonb, event text);
  alter table realtime.messages enable row level security;
  create table realtime.outbox (n bigint generated always as identity, topic text, event text, payload jsonb);
  create function realtime.topic() returns text language sql stable as $$ select current_setting('realtime.topic', true) $$;
  create function realtime.send(payload jsonb, event text, topic text, private boolean) returns void language sql as $$ insert into realtime.outbox (topic, event, payload) values (topic, event, payload) $$;
`;

export interface Backend { url: string; db: PGlite; fetcher: typeof fetch; close(): Promise<void> }

export async function start(port = 0): Promise<Backend> {
  const db = await PGlite.create({ extensions: { pg_trgm } });
  await db.exec(STUBS);
  for (const name of (await readdir(MIGRATIONS)).filter((n) => n.endsWith('.sql') && !n.includes('schedule')).sort()) await db.exec(await readFile(new URL(name, MIGRATIONS), 'utf8'));

  // Access tokens, signed like the real ones.
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'local', alg: 'ES256', use: 'sig' };
  const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
  let url = '';
  const sign = async (sub: string, email: string) => {
    const now = Math.floor(Date.now() / 1000), body = `${part({ alg: 'ES256', kid: 'local', typ: 'JWT' })}.${part({ sub, email, role: 'authenticated', aud: 'authenticated', iss: `${url}/auth/v1`, iat: now, exp: now + 3600 })}`;
    return `${body}.${Buffer.from(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, Buffer.from(body))).toString('base64url')}`;
  };
  const subject = async (token: string): Promise<string | null> => {
    const [head, body, signature] = token.split('.');
    if (!head || !body || !signature) return null;
    return (await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, Buffer.from(signature, 'base64url'), Buffer.from(`${head}.${body}`))) ? (JSON.parse(Buffer.from(body, 'base64url').toString()) as { sub: string }).sub : null;
  };
  const scramble = (password: string) => createHash('sha256').update(password).digest('hex');
  const refresh = new Map<string, string>();
  const session = async (user: { id: string; email: string }) => {
    const token = randomUUID();
    refresh.set(token, user.id);
    return { access_token: await sign(user.id, user.email), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: token, user: { id: user.id, email: user.email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() } };
  };

  /** Calls one function of the database as the role the key or the token stands for. */
  const rpc = (name: string, args: Record<string, unknown>, role: string, sub: string | null): Promise<unknown> => db.transaction(async (tx) => {
    const { rows: [fn] } = await tx.query<{ names: string[]; types: string[] }>(`select coalesce(proargnames, '{}') as names, array(select format_type(t, null) from unnest(proargtypes) t) as types from pg_proc where pronamespace = 'public'::regnamespace and proname = $1`, [name]);
    if (!fn) throw new Error(`no function ${name}`);
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ role, sub })]);
    await tx.exec(`set local role ${role}`);
    const given = fn.names.map((n, i) => [n, fn.types[i]!] as const).filter(([n]) => n in args);
    const values = given.map(([n, type]) => (args[n] === null ? null : type === 'jsonb' ? JSON.stringify(args[n]) : args[n]));
    const { rows } = await tx.query<{ out: unknown }>(`select public.${name}(${given.map(([n, type], i) => `${n} => $${i + 1}::${type}`).join(', ')}) as out`, values);
    return rows[0]?.out ?? null;
  });

  // Channels ----------------------------------------------------------------------------------------------------
  const listeners = new Map<string, Set<WebSocket>>();
  let pumping: Promise<void> = Promise.resolve();
  const pump = () => (pumping = pumping.then(async () => {
    const { rows } = await db.query<{ topic: string; event: string; payload: unknown }>('with gone as (delete from realtime.outbox returning *) select topic, event, payload from gone order by n');
    for (const { topic, event, payload } of rows) for (const ws of listeners.get(topic) ?? []) ws.send(JSON.stringify([null, null, `realtime:${topic}`, 'broadcast', { type: 'broadcast', event, payload }]));
  }));
  const channels = (ws: WebSocket) => {
    const mine = new Set<string>();
    ws.on('message', (data) => {
      const raw = JSON.parse(String(data)) as [string | null, string | null, string, string, unknown] | { join_ref: string; ref: string; topic: string; event: string; payload: unknown };
      const [join, ref, topic, event] = Array.isArray(raw) ? raw : [raw.join_ref, raw.ref, raw.topic, raw.event, raw.payload];
      const name = topic.replace(/^realtime:/, '');
      if (event === 'phx_join') { if (!listeners.has(name)) listeners.set(name, new Set()); listeners.get(name)!.add(ws); mine.add(name); }
      if (event === 'phx_leave') { listeners.get(name)?.delete(ws); mine.delete(name); }
      if (['phx_join', 'phx_leave', 'heartbeat'].includes(event)) ws.send(JSON.stringify([join, ref, topic, 'phx_reply', { status: 'ok', response: { postgres_changes: [] } }]));
    });
    ws.on('close', () => { for (const name of mine) listeners.get(name)?.delete(ws); });
  };

  // HTTP --------------------------------------------------------------------------------------------------------
  const route = async (request: Request): Promise<Response> => {
    const { pathname, searchParams } = new URL(request.url), bearer = (request.headers.get('authorization') ?? '').replace(/^Bearer /, '');
    const service = bearer === SERVICE, sub = service ? null : await subject(bearer);
    const body = async () => JSON.parse((await request.text()) || '{}') as Record<string, unknown>;
    if (pathname === '/health') return new Response('ok');
    if (pathname === '/functions/v1/play') return play(request);
    if (pathname.startsWith('/rest/v1/rpc/')) {
      try {
        const out = await rpc(pathname.slice(13).replace(/\W/g, ''), await body(), service ? 'service_role' : sub ? 'authenticated' : 'anon', sub);
        await pump();
        return Response.json(out);
      } catch (error) { return Response.json({ message: (error as Error).message, code: (error as { code?: string }).code ?? 'XX000' }, { status: 400 }); }
    }
    if (pathname === '/auth/v1/.well-known/jwks.json') return Response.json({ keys: [jwk] });
    const wrong = (status = 400) => Response.json({ error_code: 'invalid_credentials', msg: 'Invalid login credentials' }, { status });
    if (pathname === '/auth/v1/token') {
      const { email, password, refresh_token } = (await body()) as Record<string, string>, byToken = refresh.get(refresh_token ?? '');
      const { rows: [user] } = searchParams.get('grant_type') === 'password' ? await db.query<{ id: string; email: string }>('select id, email from auth.users where email = $1 and password = $2', [email, scramble(password!)]) : await db.query<{ id: string; email: string }>('select id, email from auth.users where id = $1', [byToken ?? null]);
      return user ? Response.json(await session(user)) : wrong();
    }
    if (pathname === '/auth/v1/logout') return new Response(null, { status: 204 });
    if (pathname === '/auth/v1/user' && sub) {
      if (request.method === 'PUT') await db.query('update auth.users set password = $2 where id = $1', [sub, scramble(String((await body()).password))]);
      const { rows: [user] } = await db.query<{ id: string; email: string }>('select id, email from auth.users where id = $1', [sub]);
      return user ? Response.json({ ...user, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {} }) : wrong(403);
    }
    if (pathname.startsWith('/auth/v1/admin/users') && service) {
      const id = pathname.split('/')[5];
      if (request.method === 'DELETE') { await db.query('delete from auth.users where id = $1', [id]); return Response.json({}); }
      const { email, password } = (await body()) as Record<string, string>;
      if (id) { await db.query('update auth.users set password = $2 where id = $1', [id, scramble(password!)]); return Response.json({ id }); }
      try { return Response.json((await db.query('insert into auth.users (email, password) values ($1, $2) returning id', [email, scramble(password!)])).rows[0]); } catch { return Response.json({}, { status: 422 }); }
    }
    return new Response('not found', { status: 404 });
  };
  const fetcher: typeof fetch = (input, init) => route(new Request(input as string, init));
  let play: ReturnType<typeof serve>;

  const read = (request: IncomingMessage) => new Promise<Buffer>((done) => { const parts: Buffer[] = []; request.on('data', (p: Buffer) => parts.push(p)); request.on('end', () => done(Buffer.concat(parts))); });
  const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, apikey, content-type, x-client-info, x-supabase-api-version, x-region, content-profile', 'access-control-allow-methods': 'GET, POST, PUT, DELETE' };
  const http = createServer((request, response) => void (async () => {
    if (request.method === 'OPTIONS') { response.writeHead(204, CORS).end(); return; }
    const payload = await read(request);
    const answer = await route(new Request(`${url}${request.url}`, { method: request.method, headers: request.headers as Record<string, string>, body: payload.length ? new Uint8Array(payload) : undefined }));
    response.writeHead(answer.status, { ...Object.fromEntries(answer.headers), ...CORS }).end(Buffer.from(await answer.arrayBuffer()));
  })().catch((error) => { console.error(error); response.writeHead(500, CORS).end(); }));
  const sockets = new WebSocketServer({ server: http, path: '/realtime/v1/websocket' });
  sockets.on('connection', channels);
  await new Promise<void>((done) => http.listen(port, done));
  url = `http://localhost:${(http.address() as AddressInfo).port}`;
  play = serve({ url, key: SERVICE, fetcher });
  const timer = setInterval(() => void db.query<{ secret: string }>(`select value as secret from private.config where key = 'sweep_secret'`).then(({ rows }) => play(new Request(`${url}/functions/v1/play`, { method: 'POST', body: JSON.stringify({ t: 'sweep', secret: rows[0]!.secret }) }))).catch(() => undefined), 10_000);
  return { url, db, fetcher, async close() { clearInterval(timer); for (const ws of sockets.clients) ws.terminate(); http.closeAllConnections(); http.close(); await db.close(); } };
}
