import { expect, test } from '@playwright/test';
import { DESKTOP, move, PHONE, visitor } from './helpers.ts';

for (const [name, size] of [['phone', PHONE], ['desktop', DESKTOP]] as const) {
  test(`a game against the computer on a ${name}`, async ({ browser }) => {
    const { page, errors } = await visitor(browser, size);
    await page.addInitScript(() => { if (!localStorage.getItem('roque:settings')) localStorage.setItem('roque:settings', JSON.stringify({ state: { color: 'white', opponent: 'arthur', control: '10+0' }, version: 2 })); });
    await page.goto('/play');
    await page.getByRole('button', { name: 'Jouer', exact: true }).click();
    await page.waitForURL(/play\/board/);
    await expect(page.locator('.versus')).toBeHidden({ timeout: 5000 });
    await move(page, 'e2e4', 'e4');
    // Resigning opens at the second ply: Arthur has answered.
    await expect(page.getByRole('button', { name: 'Abandonner' }).filter({ visible: true })).toBeEnabled({ timeout: 20_000 });
    await page.getByRole('button', { name: 'Abandonner' }).filter({ visible: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Abandonner' }).click();
    await expect(page.getByRole('dialog').getByText('Tu perds')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Revanche' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    expect(errors).toEqual([]);
  });
}

test('works offline once visited', async ({ browser }) => {
  const { page } = await visitor(browser);
  await page.goto('/home');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.goto('/play/computer');
  await page.waitForTimeout(1000);
  await page.context().setOffline(true);
  for (const path of ['/home', '/play', '/training', '/settings']) {
    await page.goto(path);
    await expect(page.locator('main h1').first(), path).toBeAttached();
  }
  await page.goto('/play/local');
  await page.getByRole('button', { name: 'Jouer', exact: true }).click();
  await page.waitForURL(/play\/board/);
  await move(page, 'd2d4', 'd4');
});
