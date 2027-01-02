const origin = (value: string | undefined) => {
  if (!value) return [];
  const url = new URL(value);
  const twin = url.protocol.startsWith('ws') ? url.protocol.replace('ws', 'http') : url.protocol.replace('http', 'ws');
  return [url.origin, `${twin}//${url.host}`];
};

export interface Rule { source: string; headers: { key: string; value: string }[] }
const forever = [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }];

/** What every answer carries, whoever hosts the site. */
export function rules(): Rule[] {
  const connect = ["'self'", ...origin(process.env.NEXT_PUBLIC_SUPABASE_URL)].join(' ');
  const development = process.env.NODE_ENV === 'development';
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
  return [
    {
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: csp },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        // Both addresses are temporary ones: search engines should not keep them.
        ...(process.env.NETLIFY || process.env.ROQUE_NOINDEX ? [{ key: 'X-Robots-Tag', value: 'noindex' }] : []),
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
        { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
      ],
    },
    { source: '/engine/:path*', headers: forever },
    { source: '/data/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
    { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
  ];
}
