import { expect, test } from '@playwright/test';
import { DESKTOP, move, PHONE, visitor } from './helpers.ts';

test('a friend joins by link, drops out, comes back, resigns and takes a rematch', async ({ browser }) => {
  const host = await visitor(browser, DESKTOP), guest = await visitor(browser, PHONE), a = host.page, b = guest.page;
  await a.goto('/play/friend');
  await a.getByRole('radio', { name: 'Blancs' }).check({ force: true });
  await a.getByRole('button', { name: 'Créer le lien' }).click();
  await b.goto(await a.locator('input[readonly]').inputValue());
  await b.getByRole('button', { name: 'Jouer', exact: true }).click();
  for (const page of [a, b]) await page.waitForURL(/play\/online\?id=/);
  expect(a.url()).toBe(b.url());
  await move(a, 'e2e4', 'e4');
  await move(b, 'e7e5', 'e5', 'b');
  await move(a, 'g1f3', 'Cf3');

  await a.getByRole('button', { name: 'Proposer la nulle' }).filter({ visible: true }).click();
  await b.getByRole('button', { name: 'Refuser' }).filter({ visible: true }).click();
  await b.goto('about:blank');
  await expect(a.getByText(/réclamable/)).toBeVisible();
  // The engine stays off while the game runs.
  const other = await a.context().newPage();
  await other.goto('/analysis');
  await expect(other.getByRole('switch').first()).toBeDisabled();
  await other.close();

  await b.goto('/home');
  await b.getByRole('button', { name: /Partie en cours/ }).click();
  await move(b, 'b8c6', 'Cc6', 'b');
  await b.getByRole('button', { name: 'Abandonner' }).filter({ visible: true }).click();
  await b.getByRole('dialog').getByRole('button', { name: 'Abandonner' }).click();
  await expect(a.getByRole('dialog').getByText('Tu gagnes')).toBeVisible();

  const first = a.url();
  await a.getByRole('dialog').getByRole('button', { name: 'Revanche' }).click();
  await b.getByRole('dialog').getByRole('button', { name: /revanche/i }).click();
  for (const page of [a, b]) await page.waitForURL((url) => url.href !== first && url.pathname === '/play/online');
  await a.goto('/profile/games');
  await expect(a.getByText(/Invité \d+/)).toBeVisible();
  expect([...host.errors, ...guest.errors]).toEqual([]);
});

test('two people looking for the same game meet', async ({ browser }) => {
  const pages = [(await visitor(browser)).page, (await visitor(browser, PHONE)).page];
  for (const page of pages) {
    await page.goto('/play');
    await page.getByRole('radio', { name: 'En ligne' }).check({ force: true });
    await page.getByRole('button', { name: 'Trouver un adversaire' }).click();
  }
  for (const page of pages) await page.waitForURL(/play\/online\?id=/, { timeout: 30_000 });
  expect(pages[0]!.url()).toBe(pages[1]!.url());
});

test('a dead invitation says so', async ({ browser }) => {
  const { page } = await visitor(browser);
  await page.goto('/play/friend?id=doesnotexist');
  await expect(page.getByRole('heading', { name: /n’est plus valable/ })).toBeVisible();
});

test('a spectator watches a live game from /watch and receives moves in real time', async ({ browser }) => {
  const host = await visitor(browser, DESKTOP), guest = await visitor(browser, PHONE), watcher = await visitor(browser, DESKTOP);
  const a = host.page, b = guest.page, w = watcher.page;
  await a.goto('/play/friend');
  await a.getByRole('radio', { name: 'Blancs' }).check({ force: true });
  await a.getByRole('button', { name: 'Créer le lien' }).click();
  await b.goto(await a.locator('input[readonly]').inputValue());
  await b.getByRole('button', { name: 'Jouer', exact: true }).click();
  for (const page of [a, b]) await page.waitForURL(/play\/online\?id=/);
  await move(a, 'e2e4', 'e4');

  await w.goto('/watch');
  await expect(w.getByRole('link', { name: /Regarder/ }).first()).toBeVisible();
  await w.getByRole('link', { name: /Regarder/ }).first().click();
  await w.waitForURL(/play\/online\?id=/);
  await expect(w.getByText('Spectateur').filter({ visible: true }).first()).toBeVisible();
  await expect(w.getByText('1 spectateur').filter({ visible: true }).first()).toBeVisible();
  await move(b, 'e7e5', 'e5', 'b');
  await expect(w.getByText('e5').filter({ visible: true }).first()).toBeVisible();
  expect([...host.errors, ...guest.errors, ...watcher.errors]).toEqual([]);
});

test('a correspondence game is created via link and listed under active online games', async ({ browser }) => {
  const host = await visitor(browser, DESKTOP), guest = await visitor(browser, PHONE);
  const a = host.page, b = guest.page;
  await a.goto('/play/friend');
  await a.getByRole('radio', { name: 'Correspondance' }).check({ force: true });
  await a.getByRole('button', { name: '3 j' }).click();
  await a.getByRole('radio', { name: 'Blancs' }).check({ force: true });
  await a.getByRole('button', { name: 'Créer le lien' }).click();
  await b.goto(await a.locator('input[readonly]').inputValue());
  await b.getByRole('button', { name: 'Jouer', exact: true }).click();
  for (const page of [a, b]) await page.waitForURL(/play\/online\?id=/);
  await move(a, 'e2e4', 'e4');
  await a.goto('/play');
  await expect(a.getByRole('heading', { name: 'Tes parties en ligne' })).toBeVisible();
  await expect(a.getByText('3d').filter({ visible: true }).first()).toBeVisible();
  expect([...host.errors, ...guest.errors]).toEqual([]);
});
