// The site as plain files, in apps/web/out, with the headers its host must send (`_headers`, as Cloudflare reads it).
import { spawnSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), out = `${root}apps/web/out`;
rmSync(out, { recursive: true, force: true });
const built = spawnSync('pnpm', ['--filter', '@roque/web', 'build'], { cwd: root, stdio: 'inherit', env: { ...process.env, ROQUE_STATIC: '1', NEXT_PUBLIC_HOST: 'Cloudflare' } });
if (built.status !== 0) process.exit(built.status ?? 1);

const { rules } = await import('../apps/web/headers.ts');
const list = [...rules(), { source: '/_next/static/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] }];
writeFileSync(`${out}/_headers`, list.map(({ source, headers }) => `${source.replace(':path*', '*')}\n${headers.map(({ key, value }) => `  ${key}: ${value}`).join('\n')}\n`).join('\n'));
