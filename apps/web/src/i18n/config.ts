import type { Messages } from './messages/index';

/** To add a language: a folder in messages/, a line here, a line in `messagesFor` and in `Provider`. */
export const LOCALES = ['fr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'fr';
export const LOCALE_COOKIE = 'roque_locale';
export const isLocale = (value: string | undefined): value is Locale => LOCALES.includes(value as Locale);

/** Server-side access, for metadata. */
export async function messagesFor(locale: string): Promise<Messages> {
  return locale === 'en' ? (await import('./messages/en/index')).en : (await import('./messages/index')).fr;
}
