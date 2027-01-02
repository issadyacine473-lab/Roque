import type { ClientMessage, PlayerView, ServerMessage } from '@roque/shared';
import { clientMessage } from '@roque/shared/protocol';
import { newGuest, readGuest, sameBytes } from './guests.ts';
import { Service, type Accounts, type Call } from './service.ts';
import { accessTokens } from './tokens.ts';

export interface Options { url: string; /** The service key: it opens everything, and never leaves the server. */ key: string; /** Sites allowed to call; any when empty. */ origins?: string[]; fetcher?: typeof fetch }

/** Names are turned into addresses nobody can write to: the auth service wants one. */
export const addressOf = (name: string): string => `${name.toLowerCase()}@players.roque.invalid`;

export function serve({ url, key, origins = [], fetcher = fetch }: Options): (request: Request) => Promise<Response> {
  const headers = { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json' };
  const call: Call = async (name, args = {}) => {
    const response = await fetcher(`${url}/rest/v1/rpc/${name}`, { method: 'POST', headers, body: JSON.stringify(args) });
    const text = await response.text();
    if (!response.ok) throw new Error(`${name} ${response.status} ${text.slice(0, 300)}`);
    return (text ? JSON.parse(text) : null) as never;
  };
  const admin = async (method: string, path: string, body?: unknown) => fetcher(`${url}/auth/v1/admin/users${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const must = async (pending: Promise<Response>) => { const r = await pending; if (!r.ok) throw new Error(`auth ${r.status} ${(await r.text()).slice(0, 200)}`); return r; };
  const accounts: Accounts = {
    async create(name, password) {
      const email = addressOf(name);
      await call('srv_expect', { e: email });
      const response = await admin('POST', '', { email, password, email_confirm: true });
      if (response.status === 422 || response.status === 409) return null;
      return ((await (await must(Promise.resolve(response))).json()) as { id: string }).id;
    },
    async password(id, password) { await must(admin('PUT', `/${id}`, { password })); },
    async remove(id) { await must(admin('DELETE', `/${id}`)); },
  };
  const service = new Service(call, accounts), account = accessTokens(url, fetcher);
  let config: Promise<{ guest_secret: string; sweep_secret: string }> | null = null;
  const settings = () => (config ??= call<{ guest_secret: string; sweep_secret: string }>('srv_config').catch((error) => { config = null; throw error; }));

  return async (request) => {
    const at = Date.now(), origin = request.headers.get('origin') ?? '';
    const cors = { 'access-control-allow-origin': origins.length ? (origins.includes(origin) ? origin : origins[0]!) : '*', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info, x-region', 'access-control-max-age': '86400', vary: 'origin' };
    const reply = (message: ServerMessage, status = 200) => Response.json(message, { status, headers: { ...cors, 'cache-control': 'no-store' } });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return reply({ t: 'error', code: 'badMessage' }, 405);
    try {
      const text = await request.text();
      let json: { token?: unknown };
      try { json = JSON.parse(text.length > 8192 ? '' : text) as { token?: unknown }; } catch { return reply({ t: 'error', code: 'badMessage' }, 400); }
      const parsed = clientMessage.safeParse(json);
      if (!parsed.success) return reply({ t: 'error', code: 'badMessage' }, 400);
      const message: ClientMessage = parsed.data, secrets = await settings();
      if (message.t === 'sweep') {
        if (!sameBytes(message.secret, secrets.sweep_secret)) return reply({ t: 'error', code: 'notAllowed' }, 403);
        await service.sweep();
        return reply({ t: 'done' });
      }
      // The first address is the one the platform's own entry point saw.
      const address = (request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for') ?? '').split(',')[0]!.trim();
      const bearer = typeof json.token === 'string' ? json.token : '';
      let user: PlayerView | null, id: string | null = null, fresh: string | undefined;
      if (bearer.startsWith('g_')) user = await readGuest(secrets.guest_secret, bearer);
      else if (bearer) { id = await account(bearer); user = id ? { id, name: '', guest: false } : null; }
      else if (message.t === 'hello' || message.t === 'signup' || message.t === 'recover') {
        if (message.t === 'hello' && !(await call<boolean>('srv_hit', { k: `guest:${address}`, most: 60, seconds: 3600 }))) return reply({ t: 'error', code: 'rateLimited' }, 429);
        ({ user, token: fresh } = await newGuest(secrets.guest_secret));
      } else user = null;
      if (!user) return reply({ t: 'error', code: 'auth' }, 401);
      return reply(await service.answer({ user, account: id, address, at }, message, fresh));
    } catch (error) {
      console.error(error);
      return reply({ t: 'error', code: 'internal' }, 500);
    }
  };
}
