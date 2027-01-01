'use client';

import type { RatingCategory } from '@roque/shared';
import { features } from './env';
import { supabase } from './supabase';

export interface AccountProfile {
  id: string;
  handle: string;
  displayName: string;
  avatar: string;
  banner: string;
  country: string | null;
  createdAt: string;
}

export interface OfficialRating {
  category: RatingCategory;
  rating: number;
  deviation: number;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  peak: number;
}

export interface PublicPlayer {
  profile: AccountProfile;
  ratings: OfficialRating[];
}

export const HANDLE_RE = /^[A-Za-z0-9_]{3,20}$/;

const mapProfile = (row: Record<string, unknown>): AccountProfile => ({
  id: String(row.id),
  handle: String(row.handle),
  displayName: String(row.display_name ?? ''),
  avatar: String(row.avatar ?? 'n.w.emerald'),
  banner: String(row.banner ?? 'cut'),
  country: row.country ? String(row.country) : null,
  createdAt: String(row.created_at ?? ''),
});

const mapRating = (row: Record<string, unknown>): OfficialRating => ({
  category: row.category as RatingCategory,
  rating: Number(row.rating),
  deviation: Number(row.deviation),
  games: Number(row.games),
  wins: Number(row.wins),
  draws: Number(row.draws),
  losses: Number(row.losses),
  peak: Number(row.peak),
});

export async function signInWithEmail(email: string, password: string): Promise<{ error: string | null }> {
  const ready = supabase();
  if (!ready) return { error: 'disabled' };
  const client = await ready;
  const { error } = await client.auth.signInWithPassword({ email, password });
  return { error: error ? error.message : null };
}

export async function signUpWithEmail(email: string, password: string, handle: string): Promise<{ error: string | null; needsConfirmation: boolean }> {
  if (!HANDLE_RE.test(handle)) return { error: 'invalidHandle', needsConfirmation: false };
  const ready = supabase();
  if (!ready) return { error: 'disabled', needsConfirmation: false };
  const client = await ready;
  const { data, error } = await client.auth.signUp({ email, password, options: { data: { handle } } });
  if (error) return { error: error.message, needsConfirmation: false };
  if (data.user && data.session) {
    await client.from('profiles').upsert({ id: data.user.id, handle, display_name: handle });
    return { error: null, needsConfirmation: false };
  }
  return { error: null, needsConfirmation: true };
}

export async function signInWithOAuth(provider: 'google' | 'github'): Promise<{ error: string | null }> {
  const ready = supabase();
  if (!ready) return { error: 'disabled' };
  const client = await ready;
  const { error } = await client.auth.signInWithOAuth({ provider, options: { redirectTo: `${location.origin}/account` } });
  return { error: error ? error.message : null };
}

export async function signOutAccount(): Promise<void> {
  const ready = supabase();
  if (!ready) return;
  const client = await ready;
  await client.auth.signOut();
}

export async function loadMyAccount(): Promise<PublicPlayer | null> {
  const ready = supabase();
  if (!ready) return null;
  const client = await ready;
  const { data: auth } = await client.auth.getUser();
  if (!auth.user) return null;
  const [{ data: profile }, { data: ratings }] = await Promise.all([
    client.from('profiles').select('*').eq('id', auth.user.id).maybeSingle(),
    client.from('ratings').select('*').eq('user_id', auth.user.id),
  ]);
  if (!profile) {
    const fallbackHandle = String(auth.user.user_metadata?.handle ?? `player_${auth.user.id.slice(0, 6)}`);
    const handle = HANDLE_RE.test(fallbackHandle) ? fallbackHandle : `player_${auth.user.id.replace(/-/g, '').slice(0, 8)}`;
    const { data: created } = await client.from('profiles').upsert({ id: auth.user.id, handle, display_name: handle }).select('*').single();
    return created ? { profile: mapProfile(created), ratings: [] } : null;
  }
  return { profile: mapProfile(profile), ratings: (ratings ?? []).map(mapRating) };
}

export async function syncProfile(patch: { displayName?: string; avatar?: string; banner?: string }): Promise<void> {
  if (!features.accounts) return;
  const ready = supabase();
  if (!ready) return;
  const client = await ready;
  const { data: auth } = await client.auth.getUser();
  if (!auth.user) return;
  await client.from('profiles').update({
    ...(patch.displayName !== undefined && { display_name: patch.displayName.slice(0, 40) }),
    ...(patch.avatar !== undefined && { avatar: patch.avatar }),
    ...(patch.banner !== undefined && { banner: patch.banner }),
  }).eq('id', auth.user.id);
}

export async function loadPublicPlayer(handle: string): Promise<PublicPlayer | null> {
  if (!HANDLE_RE.test(handle)) return null;
  const ready = supabase();
  if (!ready) return null;
  const client = await ready;
  const { data: profile } = await client.from('profiles').select('*').ilike('handle', handle).maybeSingle();
  if (!profile) return null;
  const { data: ratings } = await client.from('ratings').select('*').eq('user_id', String(profile.id));
  return { profile: mapProfile(profile), ratings: (ratings ?? []).map(mapRating) };
}
