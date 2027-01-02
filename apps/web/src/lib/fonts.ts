import localFont from 'next/font/local';

export const sans = localFont({ src: '../../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2', variable: '--font-geist-sans', weight: '100 900' });
/** Clocks and notation only: fetched when a page shows some. */
export const mono = localFont({ src: '../../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2', variable: '--font-geist-mono', weight: '100 900', preload: false, adjustFontFallback: false, fallback: ['ui-monospace', 'monospace'] });
