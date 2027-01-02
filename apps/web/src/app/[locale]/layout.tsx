import { mono, sans } from '@/lib/fonts';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { I18nProvider } from '@/i18n';
import { isLocale, LOCALES, messagesFor } from '@/i18n/config';
import { PALETTE_BOARDS, themeVars } from '@roque/ui/themes';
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
export const viewport: Viewport = { themeColor: '#090d1e', colorScheme: 'dark light', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default async function RootLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <html lang={locale} data-theme="dark" data-palette="night" className={`${sans.variable} ${mono.variable}`} style={themeVars(PALETTE_BOARDS.night)} suppressHydrationWarning>
      {/* First in the body, not in the head: hosts add their own notes to the head, and React then redraws the whole page. */}
      <body><script dangerouslySetInnerHTML={{ __html: PREPAINT }} /><I18nProvider locale={isLocale(locale) ? locale : 'fr'}>{children}</I18nProvider></body>
    </html>
  );
}
