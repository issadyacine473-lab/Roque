import { createHmac, timingSafeEqual } from 'node:crypto';

export interface AuthOptions {
  /** Legacy HS256 JWT secret used to verify Supabase access tokens locally. */
  jwtSecret?: string;
  /** Supabase project URL for remote verification via /auth/v1/user. */
  supabaseUrl?: string;
  /** Supabase publishable/anon key for /auth/v1/user calls. */
  supabaseKey?: string;
  /** Current time provider (ms), overridable in tests. */
  now?: () => number;
  /** Fetch implementation, overridable in tests. */
  fetchFn?: typeof fetch;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CACHE_TTL_MS = 60_000;
const remoteCache = new Map<string, { id: string; expiresAt: number }>();

function decodePart(part: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function verifyHs256(token: string, secret: string, nowMs: number): { id: string } | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, signaturePart] = parts;
  if (!headerPart || !payloadPart || !signaturePart) return null;
  const header = decodePart(headerPart);
  if (!header || header.alg !== 'HS256') return null;
  const expected = createHmac('sha256', secret).update(`${headerPart}.${payloadPart}`).digest();
  let given: Buffer;
  try {
    given = Buffer.from(signaturePart, 'base64url');
  } catch {
    return null;
  }
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const payload = decodePart(payloadPart);
  if (!payload || typeof payload.sub !== 'string' || !UUID_RE.test(payload.sub)) return null;
  if (typeof payload.exp !== 'number' || payload.exp * 1000 <= nowMs) return null;
  if (typeof payload.nbf === 'number' && payload.nbf * 1000 > nowMs) return null;
  return { id: payload.sub };
}

/**
 * Verifies a Supabase user access token either locally with HS256 JWT_SECRET
 * or remotely against `${supabaseUrl}/auth/v1/user` (briefly cached).
 */
export async function verifyAccessToken(token: string, options: AuthOptions): Promise<{ id: string } | null> {
  if (!token || token.startsWith('g_') || token.length > 4096) return null;
  const nowMs = (options.now ?? Date.now)();
  if (options.jwtSecret) {
    const local = verifyHs256(token, options.jwtSecret, nowMs);
    if (local) return local;
  }
  if (options.supabaseUrl && options.supabaseKey) {
    const cached = remoteCache.get(token);
    if (cached && cached.expiresAt > nowMs) return { id: cached.id };
    try {
      const url = `${options.supabaseUrl.replace(/\/$/, '')}/auth/v1/user`;
      const res = await (options.fetchFn ?? fetch)(url, {
        headers: { Authorization: `Bearer ${token}`, apikey: options.supabaseKey },
      });
      if (!res.ok) return null;
      const body = (await res.json()) as { id?: unknown };
      if (typeof body.id !== 'string' || !UUID_RE.test(body.id)) return null;
      remoteCache.set(token, { id: body.id, expiresAt: nowMs + CACHE_TTL_MS });
      if (remoteCache.size > 1000) {
        for (const [k, v] of remoteCache) if (v.expiresAt <= nowMs) remoteCache.delete(k);
      }
      return { id: body.id };
    } catch {
      return null;
    }
  }
  return null;
}

export function clearTokenCache(): void {
  remoteCache.clear();
}
