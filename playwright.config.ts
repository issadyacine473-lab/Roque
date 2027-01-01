import { defineConfig } from '@playwright/test';

const WEB = 3100, REALTIME = 8790;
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
    { command: 'pnpm --filter @roque/realtime exec tsx src/server.ts', url: `http://localhost:${REALTIME}/health`, env: { PORT: String(REALTIME) }, reuseExistingServer: false },
    { command: `pnpm --filter @roque/web exec next start -p ${WEB}`, url: `${url}/home`, reuseExistingServer: false },
  ],
});
