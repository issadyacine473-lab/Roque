'use client';

import { database, notifyStorage, onStorageChange, type Attempt, type Card, type GameRecord } from './storage';
import { hasAccount, rpc, supabase } from './supabase';
import { KNOWN_KEY } from './known';

/** What was last agreed with the account: everything else is news, in one direction or the other. */
interface Ledger { user: string; cursor: number; sent: Record<string, string> }
interface Item { kind: 'game' | 'attempt' | 'card' | 'kv'; id: string; data: unknown }
const KEY = 'sync', SHARED = ['tactics', 'rush'] as const, BATCH = 100;

const print = (data: unknown): string => {
  const text = JSON.stringify(data);
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return `${text.length}.${h >>> 0}`;
};
const nameOf = (item: Pick<Item, 'kind' | 'id'>) => `${item.kind}:${item.id}`;
const attemptId = (a: Pick<Attempt, 'at' | 'ref'>) => `${a.at}.${a.ref}`.slice(0, 120);

async function local(): Promise<Item[]> {
  const db = await database();
  const [games, attempts, cards, kv] = await Promise.all([db.getAll('games'), db.getAll('attempts'), db.getAll('cards'), Promise.all(SHARED.map((k) => db.get('kv', k)))]);
  return [
    ...games.map((g): Item => ({ kind: 'game', id: g.id, data: g })),
    ...attempts.map(({ id: _, ...a }): Item => ({ kind: 'attempt', id: attemptId(a), data: a })),
    ...cards.map((c): Item => ({ kind: 'card', id: c.id, data: c })),
    ...SHARED.flatMap((id, i): Item[] => (kv[i] === undefined ? [] : [{ kind: 'kv', id, data: kv[i] }])),
  ];
}

/** Brings in what other devices did. Something changed here and not yet sent is kept. */
async function pull(ledger: Ledger): Promise<boolean> {
  const db = await database();
  let changed = false;
  for (;;) {
    const page = await rpc<(Item & { at: number })[]>('vault_pull', { since: ledger.cursor });
    if (!page.length) return changed;
    const here = new Map((await local()).map((item) => [nameOf(item), print(item.data)]));
    for (const item of page) {
      const name = nameOf(item), mark = print(item.data), mine = here.get(name);
      if (mine === mark) { ledger.sent[name] = mark; continue; }
      if (item.kind === 'kv' && item.id === 'rush') {
        const own = ((await db.get('kv', 'rush')) as Record<string, number> | undefined) ?? {}, theirs = item.data as Record<string, number>;
        await db.put('kv', Object.fromEntries([...new Set([...Object.keys(own), ...Object.keys(theirs)])].map((m) => [m, Math.max(own[m] ?? 0, theirs[m] ?? 0)])), 'rush');
      } else if (mine !== undefined && ledger.sent[name] !== mine && item.kind !== 'game') continue;
      else if (item.kind === 'game') await db.put('games', item.data as GameRecord);
      else if (item.kind === 'card') await db.put('cards', item.data as Card);
      else if (item.kind === 'attempt') { if (mine === undefined) await db.add('attempts', item.data as Attempt); } else if ((SHARED as readonly string[]).includes(item.id)) await db.put('kv', item.data, item.id);
      ledger.sent[name] = mark;
      changed = true;
    }
    const last = Math.max(...page.map((i) => i.at));
    if (last <= ledger.cursor) return changed;
    ledger.cursor = last;
  }
}

async function push(ledger: Ledger): Promise<void> {
  const items = await local(), names = new Set(items.map(nameOf));
  const fresh = items.filter((item) => ledger.sent[nameOf(item)] !== print(item.data));
  for (let i = 0; i < fresh.length; i += BATCH) {
    const batch = fresh.slice(i, i + BATCH);
    await rpc('vault_push', { items: batch });
    for (const item of batch) ledger.sent[nameOf(item)] = print(item.data);
    await (await database()).put('kv', ledger, KEY);
  }
  for (const name of Object.keys(ledger.sent)) if (/^(game|card):/.test(name) && !names.has(name)) {
    const at = name.indexOf(':');
    await rpc('vault_drop', { k: name.slice(0, at), i: name.slice(at + 1) });
    delete ledger.sent[name];
  }
}

let running = false, again = false, quiet = false, retry: ReturnType<typeof setTimeout> | undefined;
/** One exchange with the account. Safe to call at any time; does nothing for people without one. */
export async function sync(): Promise<void> {
  if (!hasAccount() || !navigator.onLine) return;
  if (running) { again = true; return; }
  running = true;
  clearTimeout(retry);
  try {
    const user = (await (await supabase()).auth.getSession()).data.session?.user.id;
    if (!user) return;
    const held = (await (await database()).get('kv', KEY)) as Ledger | undefined, ledger = held?.user === user ? held : { user, cursor: 0, sent: {} };
    const changed = await pull(ledger);
    await push(ledger);
    await (await database()).put('kv', ledger, KEY);
    if (changed) { localStorage.setItem(KNOWN_KEY, '1'); quiet = true; notifyStorage(); quiet = false; }
  } catch { retry = setTimeout(() => void sync(), 30_000); } finally {
    running = false;
    if (again) { again = false; void sync(); }
  }
}

/** Follows every write, a few seconds later, and looks for news when the page comes back. */
export function keepInSync(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined, last = Date.now();
  const soon = () => { if (quiet) return; clearTimeout(timer); timer = setTimeout(() => void sync(), 5000); };
  const back = () => { if (document.visibilityState === 'hidden') { if (timer) { clearTimeout(timer); void sync(); } } else if (Date.now() - last > 60_000) { last = Date.now(); void sync(); } };
  const stop = onStorageChange(soon), online = () => void sync();
  window.addEventListener('online', online);
  document.addEventListener('visibilitychange', back);
  void sync();
  return () => { clearTimeout(timer); clearTimeout(retry); stop(); window.removeEventListener('online', online); document.removeEventListener('visibilitychange', back); };
}
