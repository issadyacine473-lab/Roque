import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JavaScript, sent to the host as it is
import worker, { fileFor, localeOf } from '../cloudflare/worker.mjs';

describe('the worker in front of the plain files', () => {
  it.each([
    ['/', '/fr.html'], ['/index.txt', '/fr.txt'], ['/home', '/fr/home.html'], ['/home/', '/fr/home.html'], ['/home.txt', '/fr/home.txt'],
    ['/play/computer/__next._tree.txt', '/fr/play/computer/__next._tree.txt'], ['/__next._tree.txt', '/fr/__next._tree.txt'],
    ['/player/Bilal', '/fr/player/_.html'], ['/player/Bilal.txt', '/fr/player/_.txt'], ['/player/Bilal/__next._tree.txt', '/fr/player/_/__next._tree.txt'],
  ])('%s is %s', (address, file) => expect(fileFor(address, 'fr')).toBe(file));
  it('takes the language chosen, then the one of the device', () => {
    expect(localeOf(new Headers({ cookie: 'a=1; roque_locale=en', 'accept-language': 'fr' }))).toBe('en');
    expect(localeOf(new Headers({ 'accept-language': 'de-DE, en;q=0.8' }))).toBe('en');
    expect(localeOf(new Headers({ cookie: 'roque_locale=xx' }))).toBe('fr');
  });
  it('answers an unknown page with the lost page, and an unknown file with nothing', async () => {
    const env = { ASSETS: { fetch: async (r: Request) => (new URL(r.url).pathname === '/fr/lost.html' ? new Response('lost') : new Response(null, { status: 404 })) } };
    const page = await worker.fetch(new Request('https://x.test/nope'), env);
    expect([page.status, await page.text()]).toEqual([404, 'lost']);
    expect((await worker.fetch(new Request('https://x.test/nope.js'), env)).status).toBe(404);
    expect((await worker.fetch(new Request('https://x.test/', { method: 'POST' }), env)).status).toBe(405);
  });
});
