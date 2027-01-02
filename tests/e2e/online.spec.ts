import { expect, test } from '@playwright/test';
import { DESKTOP, move, PHONE, visitor } from './helpers.ts';

test('a friend joins by link, drops out, comes back, resigns and takes a rematch', async ({ browser }) => {
  test.setTimeout(90_000);
  const host = await visitor(browser, DESKTOP), guest = await visitor(browser, PHONE), a = host.page, b = guest.page;
  await a.goto('/play/friend');
  await a.getByRole('radio', { name: 'Blancs' }).check({ force: true });
  await a.getByRole('button', { name: 'Créer le lien' }).click();
  await expect(a.locator('input[readonly]')).toHaveValue(/friend\?id=/);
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
  // Nobody is called absent before twenty seconds without news.
  await expect(a.getByText(/réclamable/)).toBeVisible({ timeout: 40_000 });
  // The engine stays off while the game runs.
  const other = await a.context().newPage();
  await other.goto('/analysis?board=1');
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
