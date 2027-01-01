import { onShutdown, onStart, type Config } from '@netlify/server';
import { createRealtimeApp } from '../../src/createApp.ts';

export const config: Config = {
  path: '/*',
  region: 'fra',
  size: 'small',
  scale: { min: 0, max: 1 },
};

const app = createRealtimeApp();

onStart(async () => {
  await app.hub.restore();
});

onShutdown(async ({ drained }) => {
  app.stopHeartbeat();
  app.hub.close();
  for (const ws of app.sockets.clients) ws.close(1012, 'restart');
  await drained;
  await app.store.flush();
  if (app.db) await app.db.close();
});

export default app.http;
