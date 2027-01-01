'use client';

import Link from 'next/link';
import { Section } from '@/components/ui/Page';
import { GameRows } from '@/features/home/GameRows';
import { useLocale, useT } from '@/i18n';
import { database, recentGames } from '@/lib/storage';
import { ago } from '@/lib/time';
import { useStored } from '@/lib/useStored';

/** Under the free board: what can be reopened. Empty sections stay out of the way. */
export function AnalysisLists() {
  const t = useT();
  const locale = useLocale();
  const games = useStored(() => recentGames(8));
  const studies = useStored(async () => (await (await database()).getAll('studies')).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 20));
  if (!games?.length && !studies?.length) return null;
  return (
    <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-10 px-4 pb-16 min-[900px]:grid-cols-2 min-[900px]:px-8">
      {games && games.length > 0 && <Section title={t.analysis.fromGames}><GameRows games={games} /></Section>}
      {studies && studies.length > 0 && (
        <Section title={t.analysis.saves}>
          <ul>{studies.map((s) => <li key={s.id} className="border-t border-line"><Link href={`/analysis?study=${s.id}`} className="-mx-2 flex items-center justify-between gap-4 rounded-md px-2 py-3 text-body transition-colors duration-100 hover:bg-surface"><span className="truncate">{s.title}</span><span className="shrink-0 text-small text-ink-3">{ago(t, locale, s.updatedAt)}</span></Link></li>)}</ul>
        </Section>
      )}
    </div>
  );
}
