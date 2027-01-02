interface Key extends JsonWebKey { kid?: string }
const decode = (part: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(part.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const json = <T>(part: string): T => JSON.parse(new TextDecoder().decode(decode(part))) as T;

/** Checks the access tokens of the auth service against its published keys. */
export function accessTokens(url: string, fetcher: typeof fetch) {
  const keys = new Map<string, CryptoKey>();
  let fetched = 0;
  const find = async (kid: string): Promise<CryptoKey | undefined> => {
    if (!keys.has(kid) && Date.now() - fetched > 30_000) {
      fetched = Date.now();
      const { keys: list } = (await (await fetcher(`${url}/auth/v1/.well-known/jwks.json`)).json()) as { keys: Key[] };
      for (const key of list) if (key.kid && key.crv === 'P-256') keys.set(key.kid, await crypto.subtle.importKey('jwk', key, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']));
    }
    return keys.get(kid);
  };
  /** The account the token belongs to, null when it proves nothing. */
  return async (token: string): Promise<string | null> => {
    try {
      const [head, body, signature] = token.split('.') as [string, string, string];
      const { alg, kid } = json<{ alg: string; kid: string }>(head), claims = json<{ sub: string; exp: number; role: string; iss: string }>(body);
      const key = alg === 'ES256' ? await find(kid) : undefined;
      if (!key || claims.role !== 'authenticated' || claims.exp * 1000 < Date.now() || claims.iss !== `${url}/auth/v1`) return null;
      return (await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, decode(signature), new TextEncoder().encode(`${head}.${body}`))) ? claims.sub : null;
    } catch { return null; }
  };
}
