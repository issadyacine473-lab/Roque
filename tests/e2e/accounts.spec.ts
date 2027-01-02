import { expect, test, type Page } from '@playwright/test';
import { DESKTOP, move, PHONE, visitor } from './helpers.ts';

const PASSWORD = 'un long mot de passe';
const unique = (stem: string) => `${stem}${Date.now().toString(36).slice(-5)}${Math.floor(Math.random() * 90 + 10)}`;

/** Creates an account and returns its recovery code. */
async function signUp(page: Page, name: string, next = '/profile'): Promise<string> {
  await page.goto(`/account?next=${next}`);
  await page.getByLabel('Pseudo').fill(name);
  await page.getByLabel('Mot de passe', { exact: true }).fill(PASSWORD);
  await page.locator('form').getByRole('button', { name: 'Créer un compte' }).click();
  await expect(page.getByRole('heading', { name: 'Garde ce code' })).toBeVisible();
  const code = (await page.getByRole('status', { name: 'Code de secours' }).textContent())!;
  await page.getByRole('button', { name: 'Je l’ai noté' }).click();
  await page.waitForURL(`**${next}`);
  return code;
}

test('two members follow each other, play a rated game and climb', async ({ browser }) => {
  test.setTimeout(120_000);
  const one = await visitor(browser, DESKTOP), two = await visitor(browser, PHONE), a = one.page, b = two.page;
  const anna = unique('Anna'), bilal = unique('Bilal');
  await signUp(a, anna);
  await signUp(b, bilal);

  // Found by name, followed, told.
  await a.goto('/community');
  await a.getByRole('searchbox').fill(bilal.slice(0, 7));
  await a.getByRole('link', { name: bilal }).click();
  await a.waitForURL(`**/player/${bilal}`);
  await a.getByRole('button', { name: 'Suivre' }).click();
  await expect(a.getByRole('button', { name: 'Suivi' })).toBeVisible();
  await b.goto('/home');
  await b.getByRole('link', { name: /Notifications/ }).first().click();
  await expect(b.getByText(`${anna} te suit`)).toBeVisible();

  // Invited from the page of a friend, accepted from the banner.
  await a.getByRole('button', { name: 'Défier' }).click();
  await a.getByRole('dialog').getByRole('radio', { name: 'Blancs' }).check({ force: true });
  await a.getByRole('dialog').getByRole('button', { name: 'Envoyer l’invitation' }).click();
  await b.getByRole('button', { name: 'Accepter' }).click();
  for (const page of [a, b]) await page.waitForURL(/play\/online\?id=/);

  // Somebody else can watch, without a say.
  const third = await visitor(browser, PHONE);
  await third.page.goto(a.url());
  await move(a, 'f2f3', 'f3');
  await move(b, 'e7e5', 'e5', 'b');
  await expect(third.page.locator('main').getByText('e5', { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await expect(third.page.getByRole('button', { name: 'Abandonner' })).toHaveCount(0);
  await move(a, 'g2g4', 'g4');
  await move(b, 'd8h4', 'Dh4#', 'b');
  await expect(b.getByRole('dialog').getByText('Tu gagnes')).toBeVisible();

  // The result counts, and friends can see it.
  await b.goto(`/player/${bilal}`);
  await expect(b.getByText('1 V, 0 N, 0 D')).toBeVisible();
  await expect(b.getByText('Victoire')).toBeVisible();
  await a.goto('/community');
  await expect(a.getByRole('link', { name: bilal })).toBeVisible();
  await a.getByRole('radio', { name: 'Fil' }).check({ force: true });
  await expect(a.getByText(`${bilal} bat ${anna}`)).toBeVisible();
  await a.goto('/rankings');
  await expect(a.getByRole('heading', { name: 'Pas encore de classement' })).toBeAttached();
  expect([...one.errors, ...two.errors, ...third.errors]).toEqual([]);
});

test('an account brings its games to another device, can be recovered and erased', async ({ browser }) => {
  test.setTimeout(120_000);
  const first = await visitor(browser, DESKTOP), second = await visitor(browser, PHONE), a = first.page, b = second.page;
  const name = unique('Chloe');
  const code = await signUp(a, name, '/play/local');
  await a.goto('/analysis?import=1');
  // Listening starts first: the exchange of this very page may already carry the game.
  const pushed = a.waitForResponse((r) => r.url().includes('/rpc/vault_push') && r.ok() && !!r.request().postData()?.includes('"kept"'));
  await a.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, no) => { const open = indexedDB.open('roque'); open.onsuccess = () => ok(open.result); open.onerror = () => no(open.error); });
    await new Promise((ok) => { const tx = db.transaction('games', 'readwrite'); tx.objectStore('games').put({ id: 'kept', source: 'computer', playedAt: Date.now(), startFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', chess960: false, moves: ['e2e4', 'e7e5'], clocks: [], timeControl: '5+0', category: 'blitz', rated: false, white: { name: 'Toi' }, black: { name: 'Elena' }, you: 'w', result: '1-0', reason: 'resignation' }); tx.oncomplete = ok; });
  });
  await Promise.all([pushed, a.goto('/home')]);

  // A game saved without a connection leaves as soon as it returns, with the page still open.
  await a.waitForLoadState('networkidle');
  await a.context().setOffline(true);
  await a.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, no) => { const open = indexedDB.open('roque'); open.onsuccess = () => ok(open.result); open.onerror = () => no(open.error); });
    await new Promise((ok) => { const store = db.transaction('games', 'readwrite').objectStore('games'), held = store.get('kept'); held.onsuccess = () => { store.put({ ...held.result, id: 'offline' }).onsuccess = ok; }; });
  });
  await Promise.all([a.waitForResponse((r) => r.url().includes('/rpc/vault_push') && r.ok() && !!r.request().postData()?.includes('"offline"'), { timeout: 4000 }), a.context().setOffline(false)]);

  // Password forgotten on the other device: the code opens the account, and replaces the password.
  await b.goto('/account?mode=in');
  await b.getByLabel('Pseudo').fill(name);
  await b.getByLabel('Mot de passe', { exact: true }).fill('pas le bon mot');
  await b.locator('form').getByRole('button', { name: 'Se connecter' }).click();
  await expect(b.getByRole('alert').filter({ hasText: 'incorrect' })).toBeVisible();
  await b.getByRole('button', { name: 'Mot de passe oublié' }).click();
  await b.getByLabel('Code de secours').fill(code);
  await b.getByLabel('Nouveau mot de passe').fill('un autre mot de passe');
  await b.getByRole('button', { name: 'Changer le mot de passe' }).click();
  await expect(b.getByRole('heading', { name: 'Garde ce code' })).toBeVisible();
  await b.getByRole('button', { name: 'Je l’ai noté' }).click();
  await b.goto('/profile/games');
  await expect(b.getByText('Elena')).toHaveCount(2);

  await b.goto('/settings');
  await b.getByRole('link', { name: 'Données' }).or(b.getByRole('radio', { name: 'Données' })).or(b.getByRole('tab', { name: 'Données' })).or(b.getByRole('button', { name: 'Données' })).first().click({ force: true });
  await b.getByRole('button', { name: 'Supprimer le compte' }).click();
  const dialog = b.getByRole('dialog', { name: 'Supprimer le compte' });
  await expect(dialog.getByRole('button', { name: 'Supprimer le compte' })).toBeDisabled();
  await dialog.getByLabel('Pseudo').fill(name);
  await dialog.getByRole('button', { name: 'Supprimer le compte' }).click();
  await expect(b.getByText('Compte supprimé')).toBeVisible();
  await b.goto(`/player/${name}`);
  await expect(b.getByText('Personne avec ce pseudo.')).toBeVisible();
});

test('a game over several days waits in the list', async ({ browser }) => {
  test.setTimeout(90_000);
  const a = (await visitor(browser, DESKTOP)).page, b = (await visitor(browser, PHONE)).page, one = unique('Dora'), two = unique('Emil');
  await signUp(a, one);
  await signUp(b, two, '/home');
  await a.goto(`/player/${two}`);
  await a.getByRole('button', { name: 'Défier' }).click();
  await a.getByRole('dialog').getByRole('button', { name: '3 jours par coup' }).click();
  await a.getByRole('dialog').getByRole('radio', { name: 'Blancs' }).check({ force: true });
  await a.getByRole('dialog').getByRole('button', { name: 'Envoyer l’invitation' }).click();
  await b.getByRole('button', { name: 'Accepter' }).click();
  await b.waitForURL(/play\/online/);
  await a.goto('/home');
  await expect(a.getByRole('heading', { name: 'Parties en cours' })).toBeVisible();
  await a.getByRole('link', { name: new RegExp(`${two}.*À toi de jouer`) }).click();
  await move(a, 'e2e4', 'e4');
  await b.goto('/home');
  await expect(b.getByRole('link', { name: new RegExp(`${one}.*À toi de jouer`) })).toBeVisible();
});
