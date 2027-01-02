import type { PlayerView } from '@roque/shared';

const text = new TextEncoder();
const base64url = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
export const random = (bytes: number): string => base64url(crypto.getRandomValues(new Uint8Array(bytes)));

async function sign(secret: string, message: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', text.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, text.encode(message)));
}
export const sameBytes = (a: string, b: string): boolean => {
  let different = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) different |= a.charCodeAt(i) ^ (b.charCodeAt(i) || 0);
  return different === 0;
};

/** Guests carry a signed token: nobody can claim another guest's games. */
export async function newGuest(secret: string): Promise<{ user: PlayerView; token: string }> {
  const id = `g_${random(12)}`;
  return { user: await guestView(id), token: `${id}.${base64url(await sign(secret, id))}` };
}
export async function readGuest(secret: string, token: string): Promise<PlayerView | null> {
  const [id, signature, extra] = token.split('.');
  if (!id || !signature || extra !== undefined || !/^g_[A-Za-z0-9_-]{16}$/.test(id)) return null;
  return sameBytes(base64url(await sign(secret, id)), signature) ? guestView(id) : null;
}
/** A number rather than a chosen name: guests cannot pass for someone. Clients add the word "guest" in their language. */
export async function guestView(id: string): Promise<PlayerView> {
  const digest = await sign('roque-guest-number', id);
  return { id, name: String((new DataView(digest.buffer).getUint32(0) % 90_000) + 10_000), guest: true };
}
