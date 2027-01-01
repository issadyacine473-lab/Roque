import '@fontsource/instrument-serif/400.css';
import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { I18nProvider } from '@/i18n';
import { isLocale, LOCALES, messagesFor } from '@/i18n/config';
import { THEMES, themeVars } from '@roque/ui/themes';
import { PREPAINT } from '@/lib/prepaint';
import '../globals.css';

export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }));
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await messagesFor((await params).locale);
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
    title: { default: t.landing.title, template: '%s · ROQUE' },
    description: t.landing.text,
    applicationName: 'ROQUE',
    manifest: '/manifest.webmanifest',
    appleWebApp: { capable: true, title: 'ROQUE', statusBarStyle: 'black-translucent' },
    formatDetection: { telephone: false },
  };
}
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ededed' }, { media: '(prefers-color-scheme: dark)', color: '#0e1110' }], colorScheme: 'light dark', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default async function RootLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <html lang={locale} className={`${GeistSans.variable} ${GeistMono.variable}`} style={themeVars(THEMES.original)} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: PREPAINT }} /></head>
      <body><I18nProvider locale={isLocale(locale) ? locale : 'fr'}>{children}</I18nProvider></body>
    </html>
  );
}
