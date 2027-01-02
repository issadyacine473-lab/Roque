/**
 * In front of the plain files of `pnpm build:static`. Addresses carry no language: this picks the folder, as
 * `src/proxy.node.ts` does elsewhere. Files that exist under their own name never come here, and cost nothing.
 */
const LOCALES = ['fr', 'en'], DEFAULT = 'fr';

export function localeOf(headers) {
  const stored = /(?:^|;\s*)roque_locale=([^;]*)/.exec(headers.get('cookie') ?? '')?.[1];
  if (LOCALES.includes(stored)) return stored;
  for (const part of (headers.get('accept-language') ?? '').split(',')) {
    const language = part.trim().slice(0, 2).toLowerCase();
    if (LOCALES.includes(language)) return language;
  }
  return DEFAULT;
}

/** The file that answers an address: a page, or the data Next asks for when moving between two (`.txt`). */
export function fileFor(pathname, locale) {
  let path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  // All players share one page, which reads the name in the address.
  path = path.replace(/^\/player\/[^/]+?(?=\/|\.txt$|$)/, '/player/_');
  if (path === '/' || path === '' || path === '/index.txt') return `/${locale}${path === '/index.txt' ? '.txt' : '.html'}`;
  return `/${locale}${path}${path.endsWith('.txt') ? '' : '.html'}`;
}

export default {
  async fetch(request, env) {
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    const url = new URL(request.url), locale = localeOf(request.headers);
    const get = (path, headers = request.headers) => env.ASSETS.fetch(new Request(new URL(path, url.origin), { method: request.method, headers }));
    const answer = (response, status = response.status) => {
      const headers = new Headers(response.headers);
      headers.append('Vary', 'Cookie, Accept-Language');
      return new Response(response.body, { status, headers });
    };
    const found = await get(fileFor(url.pathname, locale));
    if (found.status !== 404) return answer(found);
    if (/\.[a-z0-9]+$/i.test(url.pathname)) return new Response('Not found', { status: 404 });
    return answer(await get(`/${locale}/lost.html`, {}), 404);
  },
};
