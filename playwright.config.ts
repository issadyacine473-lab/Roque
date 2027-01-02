import { defineConfig } from '@playwright/test';

const WEB = 3100, SERVER = 8790;
const url = `http://localhost:${WEB}`;

/** Runs against the production build: `pnpm build:e2e` first. With `E2E_STATIC=1`, against the plain files behind Cloudflare's own emulator: `pnpm build:e2e:static` first. */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45_000,
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: url, locale: 'fr-FR', ...(process.env.CHROMIUM_PATH && { launchOptions: { executablePath: process.env.CHROMIUM_PATH } }) },
  webServer: [
    { command: 'pnpm --filter @roque/local dev', url: `http://localhost:${SERVER}/health`, env: { PORT: String(SERVER) }, reuseExistingServer: false },
    { command: process.env.E2E_STATIC ? `npx -y wrangler@4 dev --port ${WEB} --config apps/web/cloudflare/wrangler.jsonc` : `pnpm --filter @roque/web exec next start -p ${WEB}`, url: `${url}/home`, reuseExistingServer: false },
  ],
});
