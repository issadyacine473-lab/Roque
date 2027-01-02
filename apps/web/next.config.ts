import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const origin = (value: string | undefined) => {
  if (!value) return [];
  const url = new URL(value);
  const twin = url.protocol.startsWith('ws') ? url.protocol.replace('ws', 'http') : url.protocol.replace('http', 'ws');
  return [url.origin, `${twin}//${url.host}`];
};
const connect = ["'self'", ...origin(process.env.NEXT_PUBLIC_REALTIME_URL), ...origin(process.env.NEXT_PUBLIC_SUPABASE_URL)].join(' ');
const development = process.env.NODE_ENV !== 'production';

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${development ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src ${connect}${development ? ' ws: http:' : ''}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // This repository keeps its own agent notes at the root.
  agentRules: false,
  devIndicators: false,
  transpilePackages: ['@roque/analysis', '@roque/chess-core', '@roque/chess-engine', '@roque/coaching', '@roque/ratings', '@roque/shared', '@roque/ui'],
  turbopack: { root: fileURLToPath(new URL('../../', import.meta.url)) },
  // Types are checked by `pnpm typecheck`, in CI and before every build.
  typescript: { ignoreBuildErrors: true },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // The address on Netlify is a temporary one: search engines should not keep it.
          ...(process.env.NETLIFY ? [{ key: 'X-Robots-Tag', value: 'noindex' }] : []),
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
        ],
      },
      { source: '/engine/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/data/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ];
  },
};

export default config;
