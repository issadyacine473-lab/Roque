'use client';

import type { ErrorCode } from '@roque/shared';
import { eraseEverything } from '@/lib/storage';
import { addressOf, ask, dropGuest, hasAccount, rpc, supabase } from '@/lib/supabase';
import { sync } from '@/lib/sync';
import { reconnect } from '@/stores/online';
import { useSettings } from '@/stores/settings';

export type Failure = ErrorCode | 'wrong' | 'network';
export interface Profile { id: string; name: string; avatar: string; bio: string; since: number }
type Done<T = object> = ({ ok: true } & T) | { ok: false; code: Failure };
const lost = { ok: false, code: 'network' } as const;

/** Takes the account's name and face on this device, then brings its games. */
async function settleIn(): Promise<void> {
  const profile = await rpc<Profile | null>('my_profile');
  if (profile) useSettings.getState().set({ name: profile.name, rated: true, ...(profile.avatar && { avatar: profile.avatar }) });
  void reconnect();
  void sync();
}

export async function signIn(name: string, password: string): Promise<Done> {
  try {
    const { error } = await (await supabase()).auth.signInWithPassword({ email: addressOf(name), password });
    if (error) return { ok: false, code: error.status === 429 ? 'rateLimited' : error.status === 400 || error.status === 422 ? 'wrong' : 'network' };
    await settleIn();
    return { ok: true };
  } catch { return lost; }
}

export async function signUp(name: string, password: string): Promise<Done<{ recovery: string }>> {
  try {
    const answer = await ask({ t: 'signup', name: name.trim(), password, avatar: useSettings.getState().avatar }, true);
    if (answer.t !== 'account') return { ok: false, code: answer.t === 'error' ? answer.code : 'internal' };
    // The code is shown whatever happens next: it is never given twice.
    await signIn(name, password);
    return { ok: true, recovery: answer.recovery };
  } catch { return lost; }
}

export async function recover(name: string, code: string, password: string): Promise<Done<{ recovery: string }>> {
  try {
    const answer = await ask({ t: 'recover', name: name.trim(), code, password }, true);
    if (answer.t !== 'account') return { ok: false, code: answer.t === 'error' ? answer.code : 'internal' };
    await signIn(name, password);
    return { ok: true, recovery: answer.recovery };
  } catch { return lost; }
}

export async function changePassword(password: string): Promise<Done> {
  try {
    const client = await supabase(), { error } = await client.auth.updateUser({ password });
    if (error) return { ok: false, code: 'internal' };
    await client.auth.signOut({ scope: 'others' });
    return { ok: true };
  } catch { return lost; }
}
export async function newRecovery(): Promise<Done<{ recovery: string }>> {
  try { const answer = await ask({ t: 'recoveryCode' }); return answer.t === 'account' ? { ok: true, recovery: answer.recovery } : { ok: false, code: 'internal' }; } catch { return lost; }
}

export async function signOut(erase: boolean): Promise<void> {
  await sync();
  await (await supabase()).auth.signOut({ scope: 'local' }).catch(() => undefined);
  if (erase) { await eraseEverything(); location.assign('/home'); return; }
  dropGuest();
  void reconnect();
}
export async function deleteAccount(name: string): Promise<Done> {
  try {
    const answer = await ask({ t: 'deleteAccount', name });
    if (answer.t !== 'done') return { ok: false, code: answer.t === 'error' ? answer.code : 'internal' };
    await (await supabase()).auth.signOut({ scope: 'local' }).catch(() => undefined);
    void reconnect();
    return { ok: true };
  } catch { return lost; }
}
/** The name on screen and the one on the server are the same for people with an account. */
export async function saveProfile(avatar: string, bio: string): Promise<boolean> {
  if (!hasAccount()) return true;
  try { await rpc('save_profile', { a: avatar, b: bio }); return true; } catch { return false; }
}
