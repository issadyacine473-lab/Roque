'use client';

import { RATING_CATEGORIES, type RatingCategory } from '@roque/shared';
import { useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { Blank, PageHead } from '@/components/ui/Page';
import { Segmented } from '@/components/ui/Segmented';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { useRemote } from '@/lib/useRemote';
import { useIdentity } from '@/stores/identity';
import { Retry } from './Community';
import { PersonRow } from './parts';
import type { Ranked } from './types';

const SHOWN = RATING_CATEGORIES.filter((c) => c !== 'classical') as RatingCategory[];

export function Rankings() {
  const t = useT(), r = t.rankings, me = useIdentity((s) => s.me);
  const [category, pick] = useState<RatingCategory>('blitz');
  const { data, failed, reload } = useRemote<Ranked[]>('ranking', { cat: category });
  return (
    <div className="col pb-12 pt-5 desk:pt-10">
      <PageHead title={r.title} back="/community" root />
      <div className="no-scrollbar -mx-[var(--pad)] mb-6 overflow-x-auto px-[var(--pad)] desk:mb-8"><Segmented label={r.title} value={category} onChange={pick} options={SHOWN.map((value) => ({ value, label: t.time[value] }))} className="w-max min-w-full desk:min-w-[36rem]" /></div>
      {!data ? failed ? <Retry run={reload} /> : <div className="skeleton h-96 rounded-lg" aria-busy="true" /> : !data.length ? <Blank piece="q" title={r.none} action={<ButtonLink variant="primary" size="xl" href="/play?foe=online">{r.go}</ButtonLink>}>{r.noneText}</Blank> : (
        <div className="max-w-3xl">
          <ol className="sheet">{data.map((p, i) => (
            <div key={p.name} role="presentation" className="flex items-center gap-3"><span className={cx('figure w-9 shrink-0 text-right text-[1.25rem]', i > 2 && 'text-ink-3')}>{i + 1}</span><div role="presentation" className="min-w-0 flex-1"><PersonRow name={p.name} avatar={p.avatar} note={p.name === me?.name ? t.common.you : t.common.games(p.games)} aside={<span className={cx('figure text-[1.5rem]', i === 0 && 'text-accent')}>{p.rating}</span>} /></div></div>
          ))}</ol>
          <p className="mt-4 text-small text-ink-2">{r.note}</p>
        </div>
      )}
    </div>
  );
}
