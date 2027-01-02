import type { Locale } from '@/i18n/config';
import { openingBook, openingName } from '@/lib/openings';

export interface Entry { id: string; kind: 'openings' | 'lessons' | 'endgames' | 'history'; label: string; href: string; words: string }

/** What is taught and every named opening, fetched the first time someone searches. */
export async function library(locale: Locale): Promise<Entry[]> {
  const [{ LESSONS }, { ENDGAMES }, { CLASSICS }, book] = await Promise.all([
    import('@/features/training/content/lessons'), import('@/features/training/content/endgames'), import('@/features/training/content/history'), openingBook().catch(() => null),
  ]);
  const at = locale === 'fr' ? 0 : 1;
  return [
    ...LESSONS.map((l): Entry => ({ id: `lesson-${l.id}`, kind: 'lessons', label: l.title[at], href: `/training/learn?id=${l.id}`, words: '' })),
    ...ENDGAMES.map((e): Entry => ({ id: `endgame-${e.id}`, kind: 'endgames', label: e.title[at], href: `/training/endgames?id=${e.id}`, words: '' })),
    ...CLASSICS.map((c): Entry => ({ id: `classic-${c.id}`, kind: 'history', label: c.title[at], href: `/training/history?id=${c.id}`, words: `${c.white} ${c.black} ${c.year}` })),
    // Shortest lines first: the opening itself before its variations.
    ...[...(book?.list ?? [])].sort((a, b) => a.moves.length - b.moves.length).map((o): Entry => ({ id: `opening-${o.eco}-${o.moves.join('')}`, kind: 'openings', label: openingName(o.name, locale), href: `/openings?line=${encodeURIComponent(o.moves.join(' '))}&side=w`, words: `${o.eco} ${o.name}` })),
  ];
}
