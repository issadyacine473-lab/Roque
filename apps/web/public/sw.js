// Offline use: pages come from the network first and from the last copy when there is none.
const PAGES = 'roque-pages-1', FILES = 'roque-files-1', KEPT = [PAGES, FILES];
const SHELL = ['/home', '/play', '/play/computer', '/play/local', '/play/board', '/training', '/analysis', '/profile', '/settings'];
const usable = (response) => response.ok && !response.redirected && response.type === 'basic';

async function keep(name, request, response) {
  if (usable(response)) await (await caches.open(name)).put(request, response.clone());
  return response;
}

/** A server that stumbles is asked a second time. */
async function load(request) {
  const first = await fetch(request.clone()).catch(() => null);
  if (first && first.status < 500) return first;
  await new Promise((done) => setTimeout(done, 400));
  return fetch(request);
}

/** A page and every script, style and font it names. */
async function prepare(path) {
  const response = await fetch(path, { credentials: 'same-origin' });
  if (!usable(response)) return;
  await (await caches.open(PAGES)).put(path, response.clone());
  const files = await caches.open(FILES), found = new Set((await response.text()).match(/\/_next\/static\/[^"'\\\s)]+/g) ?? []);
  await Promise.all([...found].map(async (url) => { if (!(await files.match(url))) await files.add(url).catch(() => undefined); }));
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => { for (const path of SHELL) await prepare(path).catch(() => undefined); await self.skipWaiting(); })());
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (!KEPT.includes(name)) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const held = () => caches.match(url.pathname);
      try { const response = await fetch(request); return (response.status >= 500 && (await held())) || (await keep(PAGES, url.pathname, response)); } catch {
        return (await held()) ?? (await caches.match('/home')) ?? Response.error();
      }
    })());
    return;
  }
  // Names carry a hash or a version: one copy is good for ever.
  if (/^\/(_next\/static|engine|icons|brand)\//.test(url.pathname)) {
    event.respondWith((async () => (await caches.match(request)) ?? keep(FILES, request, await load(request)))());
    return;
  }
  if (url.pathname.startsWith('/data/')) {
    event.respondWith((async () => {
      const held = await caches.match(request), fresh = fetch(request).then((response) => keep(FILES, request, response));
      if (held) { event.waitUntil(fresh.catch(() => undefined)); return held; }
      return fresh;
    })());
  }
});
