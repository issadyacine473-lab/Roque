import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { DESKTOP, PHONE, visitor } from './helpers.ts';

const SCREENS = ['/start', '/home', '/play', '/play/computer', '/play/local', '/play/friend', '/compete', '/training', '/training/tactics', '/training/daily', '/training/rush', '/training/endgames', '/training/history', '/openings', '/analysis', '/analysis/editor', '/profile', '/profile/games', '/profile/dna', '/settings', '/licences', '/method'];

/** Large objects stand whole inside their stage, at the same distance from its edges. */
const cropped = (page: Page) => page.evaluate(() => [...document.querySelectorAll('.stage svg')].filter((svg) => svg.getBoundingClientRect().height > 90 && svg.checkVisibility()).flatMap((svg) => {
  const a = svg.getBoundingClientRect(), b = svg.closest('.stage')!.getBoundingClientRect();
  return a.left < b.left || a.right > b.right + 0.5 || a.top < b.top - 0.5 || a.bottom > b.bottom + 0.5 ? [`${Math.round(a.width)}x${Math.round(a.height)} ${svg.getAttribute('class')}`] : [];
}));

for (const palette of ['plum', 'ink', 'clay', 'mono']) test(`colours stay readable in ${palette}`, async ({ browser }) => {
  test.setTimeout(90_000);
  const { page } = await visitor(browser, PHONE), found: string[] = [];
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const appearance of palette === 'mono' ? ['mono'] : ['dark', 'light']) for (const path of ['/home', '/play', '/play/computer', '/compete', '/training', '/profile', '/settings']) {
    await page.goto(path);
    await page.evaluate((state) => localStorage.setItem('roque:settings', JSON.stringify({ state, version: 3 })), { appearance, ...(palette === 'mono' ? {} : { palette }) });
    await page.reload();
    await page.waitForTimeout(250);
    const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    for (const v of violations) found.push(`${appearance} ${path}: ${v.nodes.slice(0, 2).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`);
  }
  expect(found).toEqual([]);
});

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
      expect(await cropped(page), `${path} crops an object`).toEqual([]);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      for (const v of violations) found.push(`${path} ${v.id}: ${v.nodes.slice(0, 2).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`);
    }
    expect(found).toEqual([]);
    expect(errors).toEqual([]);
  });
}

// Netlify's free plan lays a badge over the bottom right corner. Nothing to press may end up under it.
for (const [name, size] of [['phone', PHONE], ['desktop', DESKTOP]] as const) test(`the host's badge covers no button on a ${name}`, async ({ browser }) => {
  const { page } = await visitor(browser, size);
  const covered = async (where: string) => {
    await page.evaluate(() => { const f = Object.assign(document.createElement('iframe'), { id: 'nl-badge-frame' }); f.style.cssText = 'position:fixed;right:13px;bottom:13px;width:175px;height:46px;border:0;z-index:2147483645'; document.getElementById(f.id)?.remove(); document.body.append(f); });
    await page.waitForTimeout(350);
    expect(await page.evaluate(() => {
      const b = document.getElementById('nl-badge-frame')!.getBoundingClientRect(), wide = innerWidth >= 900;
      // On a phone the analysis scrolls under the bar; only a game fills the screen.
      const fixed = (e: Element) => e.closest(wide ? '.game-board, .game-side, .welcome, aside' : '.tabbar, .game-full .game-board, .welcome');
      return [...document.querySelectorAll('button, a')].filter((e) => fixed(e) && e.checkVisibility()).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > b.left && r.bottom > b.top && r.top < b.bottom; }).map((e) => e.textContent || e.getAttribute('aria-label'));
    }), where).toEqual([]);
  };
  for (const path of ['/start', '/home', '/analysis']) { await page.goto(path); await covered(path); }
  await page.goto('/play/computer');
  await page.getByRole('button', { name: /^Défier/ }).click();
  await page.waitForURL(/play\/board/);
  await covered('game');
});

test('a note added to the page by the host does not upset it', async ({ browser }) => {
  const { page, errors } = await visitor(browser, PHONE);
  await page.route('**/home', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace(/(<head><meta[^>]*>)/, '$1\n<!-- hosted -->\n') });
  });
  await page.goto('/home');
  await expect(page.getByRole('button', { name: 'Jouer', exact: true })).toBeVisible();
  await page.waitForTimeout(500);
  expect(await page.content()).toContain('<!-- hosted -->');
  expect(errors).toEqual([]);
});
