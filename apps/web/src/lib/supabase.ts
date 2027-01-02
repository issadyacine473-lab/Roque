'use client';

import type { ClientMessageInput, ServerMessage } from '@roque/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import { features, SUPABASE_KEY, SUPABASE_REGION, SUPABASE_URL } from './env';

const SESSION_KEY = 'roque:auth', GUEST_KEY = 'roque:guest';
let client: Promise<SupabaseClient> | null = null;

/** Loaded only when someone plays online or signs in. */
export function supabase(): Promise<SupabaseClient> {
  if (!features.online) return Promise.reject(new Error('offline build'));
  return (client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(SUPABASE_URL!, SUPABASE_KEY!, { auth: { storageKey: SESSION_KEY, detectSessionInUrl: false } })).catch((error: unknown) => { client = null; throw error; }));
}

/** Read without loading anything: is someone signed in on this browser, and has anyone played online here? */
export const hasAccount = (): boolean => features.online && typeof window !== 'undefined' && localStorage.getItem(SESSION_KEY) !== null;
export const hasGuest = (): boolean => features.online && typeof window !== 'undefined' && localStorage.getItem(GUEST_KEY) !== null;
export const keepGuest = (token: string) => localStorage.setItem(GUEST_KEY, token);
export const dropGuest = () => localStorage.removeItem(GUEST_KEY);

/** Access token of the account, refreshed when needed; otherwise the guest's. */
async function credential(): Promise<string | undefined> {
  if (hasAccount()) {
    const { data, error } = await (await supabase()).auth.getSession();
    if (data.session) return data.session.access_token;
    // Offline is not signed out.
    if (error && hasAccount()) throw error;
  }
  return localStorage.getItem(GUEST_KEY) ?? undefined;
}

/** One question to the game server. Throws only when it cannot be reached. */
export async function ask(message: ClientMessageInput, guest = false): Promise<ServerMessage> {
  const token = guest ? undefined : await credential();
  const response = await fetch(`${SUPABASE_URL}/functions/v1/play`, {
    method: 'POST', headers: { 'content-type': 'application/json', apikey: SUPABASE_KEY!, ...(SUPABASE_REGION && { 'x-region': SUPABASE_REGION }) },
    body: JSON.stringify({ ...message, token }), signal: AbortSignal.timeout(12_000),
  });
  const answer = (await response.json()) as ServerMessage;
  if (!answer?.t) throw new Error(`server ${response.status}`);
  return answer;
}

/** Calls one function of the database. */
export async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await (await supabase()).rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}
/** The auth service wants an address; nobody can write to this one. Same rule as in packages/server. */
export const addressOf = (name: string): string => `${name.trim().toLowerCase()}@players.roque.invalid`;
