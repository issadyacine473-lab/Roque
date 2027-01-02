import { defineConfig } from '@playwright/test';

const WEB = 3100, SERVER = 8790;
const url = `http://localhost:${WEB}`;

/** Runs against the production build: `pnpm build:e2e` first. */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45_000,
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: url, locale: 'fr-FR', ...(process.env.CHROMIUM_PATH && { launchOptions: { executablePath: process.env.CHROMIUM_PATH } }) },
  webServer: [
    { command: 'pnpm --filter @roque/local dev', url: `http://localhost:${SERVER}/health`, env: { PORT: String(SERVER) }, reuseExistingServer: false },
    { command: `pnpm --filter @roque/web exec next start -p ${WEB}`, url: `${url}/home`, reuseExistingServer: false },
  ],
});
