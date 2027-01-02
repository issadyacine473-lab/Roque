import { expect, test, type Page } from '@playwright/test';
import { DESKTOP, PHONE, visitor } from './helpers.ts';

const MOVES = 'e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6'.split(' ');
async function keepGame(page: Page): Promise<void> {
  await page.goto('/home');
  await page.waitForTimeout(800);
  await page.evaluate(async (moves) => {
    const db = await new Promise<IDBDatabase>((ok, no) => { const open = indexedDB.open('roque'); open.onsuccess = () => ok(open.result); open.onerror = () => no(open.error); });
    await new Promise((ok) => { const tx = db.transaction('games', 'readwrite'); tx.objectStore('games').put({ id: 'kept', source: 'computer', playedAt: Date.now(), startFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', chess960: false, moves, clocks: [], timeControl: '5+0', category: 'blitz', rated: false, white: { name: 'Toi' }, black: { name: 'Elena' }, you: 'w', result: '1-0', reason: 'resignation' }); tx.oncomplete = ok; });
  }, MOVES);
}

for (const [name, size] of [['phone', PHONE], ['desktop', DESKTOP]] as const) test(`opening a finished game reviews it on a ${name}`, async ({ browser }) => {
  test.setTimeout(90_000);
  const { page, errors } = await visitor(browser, size);
  await keepGame(page);
  await page.goto('/analysis/game?id=kept');
  await expect(page.getByText(/Analyse en cours|Analyse de la partie|sur 17/).filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByText('Précision').filter({ visible: true }).first()).toBeVisible({ timeout: 60_000 });
  expect(errors).toEqual([]);
});

test('an engine that does not load is asked again', async ({ browser }) => {
  test.setTimeout(90_000);
  const { page } = await visitor(browser);
  let refused = 0;
  await page.context().route('**/engine/*.js', (route) => (refused++ ? route.continue() : route.abort()));
  await page.goto('/analysis');
  await expect(page.getByText(/Profondeur \d+/).filter({ visible: true }).first()).toBeVisible({ timeout: 30_000 });
  expect(refused).toBeGreaterThan(1);
});

test('a script lost on the way does not leave an empty page', async ({ browser }) => {
  for (const lost of [0, 3, 8]) {
    const page = await (await browser.newContext({ viewport: PHONE, baseURL: 'http://localhost:3100', serviceWorkers: 'block' })).newPage();
    let asked = 0;
    await page.context().route('**/_next/static/chunks/*.js', (route) => (asked++ === lost ? route.fulfill({ status: 502, contentType: 'text/plain', body: 'Bad Gateway' }) : route.continue()));
    await page.goto('/analysis').catch(() => undefined);
    await expect(page.locator('.rb').first()).toBeVisible({ timeout: 10_000 });
    await page.context().close();
  }
});
