import { start } from './backend.ts';

const port = Number(process.env.PORT ?? 8787);
await start(port);
console.log(`local server on ${port}, everything in memory`);
