'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import { features, SUPABASE_KEY, SUPABASE_URL } from './env';

let client: Promise<SupabaseClient> | null = null;

/** Loaded only when accounts are configured and needed. */
export function supabase(): Promise<SupabaseClient> | null {
  if (!features.accounts) return null;
  return (client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(SUPABASE_URL!, SUPABASE_KEY!, { auth: { flowType: 'pkce', storageKey: 'roque:auth' } })));
}

/** Current access token, refreshed when needed; null for guests. */
export async function accountToken(): Promise<string | null> {
  const ready = supabase();
  if (!ready) return null;
  const { data } = await (await ready).auth.getSession();
  return data.session?.access_token ?? null;
}
