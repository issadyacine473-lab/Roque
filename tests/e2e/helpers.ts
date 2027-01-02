import { expect, type Browser, type Page } from '@playwright/test';

export const PHONE = { width: 390, height: 844 }, DESKTOP = { width: 1440, height: 900 };

/** A browser of its own. Any error in the page fails the test that reads `errors`. */
export async function visitor(browser: Browser, viewport = DESKTOP, baseURL = 'http://localhost:3100'): Promise<{ page: Page; errors: string[] }> {
  const context = await browser.newContext({ viewport, baseURL, locale: 'fr-FR', hasTouch: viewport.width < 900 });
  const page = await context.newPage(), errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  return { page, errors };
}

async function press(page: Page, square: string, side: 'w' | 'b'): Promise<void> {
  // A click on the element waits for the board to be still and uncovered, which a bare mouse click does not.
  const board = page.locator('.rb').first(), size = (await board.boundingBox())!.width / 8;
  const file = square.charCodeAt(0) - 97, rank = Number(square[1]) - 1;
  await board.click({ position: { x: size * ((side === 'w' ? file : 7 - file) + 0.5), y: size * ((side === 'w' ? 7 - rank : rank) + 0.5) } });
}
/** Plays a move on the board, seen from `side`, and waits for it in the move list. */
export async function move(page: Page, uci: string, san: string, side: 'w' | 'b' = 'w'): Promise<void> {
  await press(page, uci.slice(0, 2), side);
  await press(page, uci.slice(2, 4), side);
  await expect(page.locator('main').getByText(san, { exact: true }).filter({ visible: true }).first()).toBeVisible();
}
