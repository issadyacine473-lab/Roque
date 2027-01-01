import type { Locale } from '@/i18n/config';

const LETTERS: Partial<Record<Locale, Record<string, string>>> = { fr: { K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C' } };

/** SAN with the piece letters readers of each language expect. Storage and PGN stay in English. */
export function localSan(san: string, locale: Locale): string {
  const map = LETTERS[locale];
  return map ? san.replace(/[KQRBN]/g, (letter) => map[letter]!) : san;
}
