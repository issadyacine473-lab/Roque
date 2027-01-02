import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';
import { rules } from './headers.ts';

/** Plain files for a host that runs no Node, with `cloudflare/worker.mjs` in front. `page.export.tsx` then replaces `page.node.tsx`. */
const files = process.env.ROQUE_STATIC === '1';

const config: NextConfig = {
  reactStrictMode: true,
  ...(files && { output: 'export' as const, distDir: 'out' }),
  pageExtensions: [files ? 'export.tsx' : 'node.tsx', ...(files ? [] : ['node.ts']), 'tsx', 'ts'],
  poweredByHeader: false,
  // This repository keeps its own agent notes at the root.
  agentRules: false,
  devIndicators: false,
  transpilePackages: ['@roque/analysis', '@roque/chess-core', '@roque/chess-engine', '@roque/coaching', '@roque/ratings', '@roque/shared', '@roque/ui'],
  turbopack: { root: fileURLToPath(new URL('../../', import.meta.url)) },
  // Types are checked by `pnpm typecheck`, in CI and before every build.
  typescript: { ignoreBuildErrors: true },
  // For plain files, `scripts/static.mjs` hands them to the host.
  ...(!files && { headers: async () => rules() }),
};

export default config;
