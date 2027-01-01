'use client';

import { DIMENSIONS, DNA_MINIMUM, type Dimension } from '@roque/analysis';
import { FOR_DIMENSION, OPENINGS_FOR } from '@roque/coaching';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { cardClass } from '@/components/ui/Card';
import { Page, RowLink, Section } from '@/components/ui/Page';
import { Segmented } from '@/components/ui/Segmented';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { accuracyOf, dnaFrom, insights } from '@/lib/insights';
import { openingBook, openingName } from '@/lib/openings';
import { useStored } from '@/lib/useStored';
import { Radar } from './Radar';
import { TrendChart } from './TrendChart';
import { useBatchReview } from './useBatchReview';
import { CoachList } from './CoachList';

type Period = 'all' | '90' | '30';

export function DnaView() {
  const t = useT();
  const locale = useLocale();
  const data = useStored(insights);
  const book = useStored(openingBook);
  const batch = useBatchReview();
  const [period, setPeriod] = useState<Period>('all');
  const [category, setCategory] = useState('all');
  const [active, setActive] = useState<number | null>(null);

  const categories = useMemo(() => [...new Set((data?.analysed ?? []).map((i) => i.record.category).filter((c) => c !== null))], [data]);
  const list = useMemo(() => {
    const since = period === 'all' ? 0 : Date.now() - Number(period) * 86_400_000;
    return (data?.analysed ?? []).filter((i) => i.record.playedAt >= since && (category === 'all' || i.record.category === category));
  }, [data, period, category]);
  const dna = useMemo(() => dnaFrom(list), [list]);
  if (!data) return <Page title={t.dna.title} lead={t.dna.lead} width="lg"><div className="h-96" /></Page>;

  const ranked = DIMENSIONS.filter((d) => dna.scores[d].value !== null).sort((a, b) => dna.scores[b].value! - dna.scores[a].value!);
  const strong = new Set<Dimension>(ranked.length >= 4 ? ranked.slice(0, 2) : []);
  const weak = new Set<Dimension>(ranked.length >= 4 ? ranked.slice(-2) : []);
  const openings = dna.profile ? OPENINGS_FOR[dna.profile] : null;
  const lineOf = (name: string) => book?.list.find((o) => o.name === name)?.moves.join(' ') ?? book?.list.find((o) => o.name.startsWith(name))?.moves.join(' ');
  const trend = [...list].reverse().flatMap((i) => { const v = accuracyOf(i); return v === null ? [] : [{ at: i.record.playedAt, value: v, label: new Date(i.record.playedAt).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) }]; });

  return (
    <Page title={t.dna.title} lead={t.dna.lead} width="lg">
      {(data.pending.length > 0 || batch.running) && (
        <div className={cx(cardClass, 'mb-6 flex flex-wrap items-center justify-between gap-3 py-3 pl-5 pr-3')}>
          <p className="text-body text-ink-2" role="status">{batch.running ? t.dna.analysing(batch.running.done, batch.running.total) : t.dna.pending(data.pending.length)}</p>
          {batch.running ? <Button size="sm" variant="quiet" onClick={batch.stop}>{t.analysis.stop}</Button> : <Button size="sm" variant={data.analysed.length < DNA_MINIMUM ? 'primary' : 'secondary'} onClick={() => void batch.start()}>{t.dna.analyse}</Button>}
        </div>
      )}
      {data.analysed.length < DNA_MINIMUM ? (
        <div className={cx(cardClass, 'mb-6 grid gap-1 p-5')}><p className="text-section font-semibold">{t.dna.need(DNA_MINIMUM - data.analysed.length)}</p><p className="max-w-prose text-body text-ink-3">{t.dna.needHint}</p></div>
      ) : (
        <div className="mb-8 flex flex-wrap gap-3">
          <Segmented size="sm" label={t.dna.evolution} value={period} onChange={setPeriod} options={(['all', '90', '30'] as const).map((value) => ({ value, label: t.dna.periods[value] }))} />
          {categories.length > 1 && <Segmented size="sm" label={t.dna.categories} value={category} onChange={setCategory} options={[{ value: 'all', label: t.common.all }, ...categories.map((c) => ({ value: c as string, label: t.time[c as 'blitz'] }))]} />}
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className={cx(cardClass, 'self-start p-5')}>
          <Radar dna={dna} active={active} onActive={setActive} />
          {dna.profile && <div className="mt-4 text-center"><p className="text-page font-bold">{t.dna.profiles[dna.profile]}</p><p className="mx-auto mt-1 max-w-sm text-body text-ink-2">{t.dna.profileText[dna.profile]}</p></div>}
          <p className="mt-4 text-center text-small text-ink-3">{t.dna.games(dna.games)}{dna.games > 0 && `, ${t.dna.confidence[dna.confidence].toLowerCase()}`}. <Link href="/method" className="underline decoration-line-strong underline-offset-4 hover:text-ink">{t.analysis.method}</Link></p>
        </div>
        <dl className={cx(cardClass, 'px-5 py-2')}>
          {DIMENSIONS.map((d, i) => {
            const { value, evidence } = dna.scores[d];
            return (
              <div key={d} onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)} className="grid grid-cols-[1fr_2.5rem] items-baseline gap-x-4 py-3">
                <dt className={cx('font-semibold', value === null && 'text-ink-3')}>{t.dna.dimensions[d]}{strong.has(d) && <span className="ml-3 text-small text-emerald">{t.dna.strengths}</span>}{weak.has(d) && <span className="ml-3 text-small text-warn">{t.dna.weaknesses}</span>}</dt>
                <dd className="tabular text-right text-section font-bold">{value ?? '–'}</dd>
                <dd className="col-span-2 text-small text-ink-3">{value === null ? t.dna.missing : t.dna.evidence[d]!(evidence)}</dd>
              </div>
            );
          })}
        </dl>
      </div>
      {trend.length >= 3 && <Section title={t.dna.evolution} className="mt-8"><div className="px-3 pb-3 pt-6"><TrendChart points={trend} label={t.dna.evolution} format={(v) => `${Math.round(v)}`} footer={t.dna.evolutionHint} /></div></Section>}
      <div className="mt-8 grid gap-x-6 gap-y-8 lg:grid-cols-2">
        <CoachList insights={list} />
        {weak.size > 0 && <Section title={t.dna.exercises}>{[...weak].reverse().map((d) => <RowLink key={d} href={FOR_DIMENSION[d]}><span className="flex-1">{t.dna.dimensions[d]}</span><ChevronRight size={18} strokeWidth={1.8} className="text-ink-3" /></RowLink>)}</Section>}
        {openings && book && <Section title={t.dna.openings}>{([['w', openings.white], ['b', openings.black]] as const).flatMap(([color, names]) => names.map((name) => { const line = lineOf(name); return line && <RowLink key={name} href={`/openings?line=${encodeURIComponent(line)}&side=${color}`}><span className="flex-1">{openingName(name, locale)}</span><span className="text-small text-ink-3">{color === 'w' ? t.common.white : t.common.black}</span></RowLink>; }))}</Section>}
      </div>
    </Page>
  );
}
