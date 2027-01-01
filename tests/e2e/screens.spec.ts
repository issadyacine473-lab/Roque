import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { DESKTOP, PHONE, visitor } from './helpers.ts';

const SCREENS = ['/home', '/play', '/play/computer', '/play/local', '/play/friend', '/watch', '/account', '/compete', '/training', '/training/tactics', '/training/daily', '/training/rush', '/training/endgames', '/training/history', '/openings', '/analysis', '/analysis/editor', '/profile', '/profile/games', '/profile/dna', '/settings', '/licences', '/method'];

for (const [name, size] of [['phone', PHONE], ['desktop', DESKTOP]] as const) for (const theme of ['dark', 'light'] as const) {
  test(`every screen holds on a ${name}, ${theme}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { page, errors } = await visitor(browser, size);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript((appearance) => localStorage.setItem('roque:settings', JSON.stringify({ state: { appearance }, version: 2 })), theme);
    const found: string[] = [];
    for (const path of SCREENS) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await expect(page.locator('main h1').first(), path).toBeAttached();
      await page.waitForTimeout(250);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} overflows`).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      for (const v of violations) found.push(`${path} ${v.id}: ${v.nodes.slice(0, 2).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`);
    }
    expect(found).toEqual([]);
    expect(errors).toEqual([]);
  });
}
