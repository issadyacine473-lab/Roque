import { createRealtimeApp } from './createApp.ts';

const { PORT = '8787' } = process.env;
const app = createRealtimeApp();

const restored = await app.hub.restore();
app.http.listen(Number(PORT), () => console.log(`realtime on ${PORT}, ${app.where}${app.accounts ? ', accounts enabled' : ''}, ${restored} restored`));

let stopping = false;
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => {
  if (stopping) return;
  stopping = true;
  app.stopHeartbeat();
  app.hub.close();
  for (const ws of app.sockets.clients) ws.close(1012, 'restart');
  app.http.close();
  void app.store.flush().finally(() => (app.db ? app.db.close() : Promise.resolve())).finally(() => process.exit(0));
});
