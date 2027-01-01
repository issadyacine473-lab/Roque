'use client';

import { recommend } from '@roque/coaching';
import { ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import { Empty, RowLink, Section } from '@/components/ui/Page';
import { useT } from '@/i18n';
import type { Insight } from '@/lib/insights';

/** Recurring weaknesses found in your own games, each leading to the matching exercises. */
export function CoachList({ insights, limit = 3, empty }: { insights: readonly Insight[]; limit?: number; empty?: boolean }) {
  const t = useT();
  const found = useMemo(() => recommend(insights.slice(0, 30).map(({ record, review }) => ({ id: record.id, you: record.you, review })), limit), [insights, limit]);
  if (!found.length && !empty) return null;
  return (
    <Section title={t.coach.title}>
      {found.length ? found.map((r) => (
        <RowLink key={r.weakness} href={r.href}>
          <span className="min-w-0 flex-1"><span className="block font-semibold">{t.coach.weakness[r.weakness]}</span><span className="block text-small text-ink-2">{t.coach.seen(r.count, r.games)}</span></span>
          <ChevronRight size={18} strokeWidth={1.8} className="text-ink-3" />
        </RowLink>
      )) : <Empty title={t.home.coachEmpty} />}
    </Section>
  );
}
