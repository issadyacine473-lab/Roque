'use client';

import { DIMENSIONS, DNA_MINIMUM, type Dimension } from '@roque/analysis';
import { OPENINGS_FOR } from '@roque/coaching';
import { Symbol } from '@roque/ui/brand';
import { PieceGlyph } from '@roque/ui/pieces';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { Page, RowLink, Section } from '@/components/ui/Page';
import { Select } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { Bar } from '@/components/ui/Spark';
import { Stage } from '@/components/ui/Stage';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { accuracyOf, dnaFrom, insights, type Insight } from '@/lib/insights';
import { openingBook, openingName } from '@/lib/openings';
import { progress } from '@/lib/training';
import { useStored } from '@/lib/useStored';
import { Radar } from './Radar';
import { TrendChart } from './TrendChart';
import { useBatchReview, type BatchReview } from './useBatchReview';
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
  const [tab, setTab] = useState<'shape' | 'mistakes' | 'advice'>('shape');

  const categories = useMemo(() => [...new Set((data?.analysed ?? []).map((i) => i.record.category).filter((c) => c !== null))], [data]);
  const list = useMemo(() => {
    const since = period === 'all' ? 0 : Date.now() - Number(period) * 86_400_000;
    return (data?.analysed ?? []).filter((i) => i.record.playedAt >= since && (category === 'all' || i.record.category === category));
  }, [data, period, category]);
  const dna = useMemo(() => dnaFrom(list), [list]);
  if (!data) return <Page title={t.dna.title} lead={t.dna.lead} width="lg"><div className="h-96" /></Page>;

  const ranked = DIMENSIONS.filter((d) => dna.scores[d].value !== null).sort((a, b) => dna.scores[b].value! - dna.scores[a].value!);
  const strong = new Set<Dimension>(ranked.slice(0, 2).filter((d) => dna.scores[d].value! >= 60));
  const weak = new Set<Dimension>(ranked.slice(-2).filter((d) => dna.scores[d].value! < 60));
  const unknown = DIMENSIONS.filter((d) => dna.scores[d].value === null);
  const openings = dna.profile ? OPENINGS_FOR[dna.profile] : null;
  const lineOf = (name: string) => book?.list.find((o) => o.name === name)?.moves.join(' ') ?? book?.list.find((o) => o.name.startsWith(name))?.moves.join(' ');
  const trend = [...list].reverse().flatMap((i) => { const v = accuracyOf(i); return v === null ? [] : [{ at: i.record.playedAt, value: v, label: new Date(i.record.playedAt).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) }]; });

  const ready = data.analysed.length >= DNA_MINIMUM;
  if (!ready) return <Locked analysed={data.analysed.length} pending={data.pending.length} batch={batch} />;
  const since = period === 'all' ? 0 : Date.now() - Number(period) * 86_400_000;
  // The dashed shape: what came before the period, or the older half of everything.
  const before = period === 'all' ? (list.length >= DNA_MINIMUM * 2 ? list.slice(Math.ceil(list.length / 2)) : []) : data.analysed.filter((i) => i.record.playedAt < since && (category === 'all' || i.record.category === category));
  const other = before.length >= DNA_MINIMUM ? dnaFrom(before) : null;
  return (
    <Page title={t.dna.title} width="lg">
      {(data.pending.length > 0 || batch.running) && (
        <div className="mb-6 sheet flex flex-wrap items-center justify-between gap-3 !px-5 !py-3">
          <p className="text-body text-ink-2" role="status">{batch.running ? t.dna.analysing(batch.running.done, batch.running.total) : t.dna.pending(data.pending.length)}</p>
          {batch.running ? <Button size="sm" variant="quiet" onClick={batch.stop}>{t.analysis.stop}</Button> : <Button size="sm" onClick={() => void batch.start()}>{t.dna.analyse}</Button>}
        </div>
      )}
      <Segmented label={t.dna.title} value={tab} onChange={setTab} options={(['shape', 'mistakes', 'advice'] as const).map((value) => ({ value, label: t.dnaLock.tabs[value] }))} className="mb-5 min-[900px]:mb-8 min-[900px]:max-w-md" />
      {tab === 'shape' && (
        <div className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-10">
          <Stage as="section" className="self-start rounded-xl p-5 min-[900px]:p-8">
            {dna.profile && <div className="mb-4"><p className="headline text-[2.25rem] min-[900px]:text-[3.25rem]">{t.dna.profiles[dna.profile]}</p><p className="mt-2 max-w-[40ch] text-ink-2">{t.dna.profileText[dna.profile]}</p></div>}
            <Radar dna={dna} other={other} active={active} onActive={setActive} />
          </Stage>
          <div className="grid content-start gap-5">
            <div className="flex flex-wrap gap-2"><Select aria-label={t.dna.evolution} value={period} onChange={(e) => setPeriod(e.target.value as Period)} className="flex-1">{(['all', '90', '30'] as const).map((value) => <option key={value} value={value}>{value === 'all' ? t.dnaLock.always : t.dna.periods[value]}</option>)}</Select>{categories.length > 1 && <Select aria-label={t.dna.categories} value={category} onChange={(e) => setCategory(e.target.value)} className="flex-1"><option value="all">{t.dnaLock.everyPace}</option>{categories.map((c) => <option key={c} value={c!}>{t.time[c as 'blitz']}</option>)}</Select>}</div>
            <dl className="sheet">
              {DIMENSIONS.map((d, i) => {
                const { value, evidence } = dna.scores[d], past = other?.scores[d].value ?? null, change = value !== null && past !== null ? value - past : 0;
                return value !== null && (
                  <div key={d} onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)} className={cx('grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 rounded-lg py-3.5 transition-colors duration-100', active === i && 'bg-raised')}>
                    <dt className="font-semibold">{t.dna.dimensions[d]}{strong.has(d) && <span className="ml-3 text-small text-accent">{t.dnaLock.strong}</span>}{weak.has(d) && <span className="ml-3 text-small text-accent">{t.dnaLock.weak}</span>}</dt>
                    <dd className="flex items-baseline gap-2">{change !== 0 && <span className={cx('tabular font-mono text-small', change > 0 ? 'text-accent' : 'text-ink-2')}>{change > 0 ? '+' : '−'}{Math.abs(change)}</span>}<span className="figure w-10 text-right text-[1.5rem]">{value}</span></dd>
                    <dd aria-hidden="true" className="col-span-2"><Bar value={value / 100} tone={strong.has(d) ? 'salmon' : 'ink'} /></dd>
                    <dd className="col-span-2 text-small text-ink-2">{t.dna.evidence[d]!(evidence)}</dd>
                  </div>
                );
              })}
            </dl>
            {unknown.length > 0 && <p className="text-small text-ink-2">{t.dnaLock.unknown(unknown.map((d) => t.dna.dimensions[d].toLowerCase()).join(', '))}</p>}
            <p className="text-small text-ink-2">{t.dna.games(dna.games)}{dna.games > 0 && `, ${t.dna.confidence[dna.confidence].toLowerCase()}`}. {other && `${t.dnaLock.compareHint} `}<Link href="/method" className="underline decoration-line-strong underline-offset-4 hover:text-ink">{t.analysis.method}</Link></p>
          </div>
        </div>
      )}
      {tab === 'mistakes' && <div className="grid gap-9 min-[900px]:grid-cols-2 min-[900px]:gap-10"><ErrorMap list={list} />{trend.length >= 3 && <section><Heading>{t.dna.evolution}</Heading><TrendChart framed max={100} points={trend} label={t.dna.evolution} format={(v) => `${Math.round(v)}`} footer={t.dna.evolutionHint} /></section>}</div>}
      {tab === 'advice' && (
        <div className="grid gap-9 min-[900px]:grid-cols-2 min-[900px]:gap-10">
          <div className="grid content-start gap-9">
            <CoachList insights={list} />
            {openings && book && <Section title={t.dna.openings}>{([['w', openings.white], ['b', openings.black]] as const).flatMap(([color, names]) => names.map((name) => { const line = lineOf(name); return line && <RowLink key={name} href={`/openings?line=${encodeURIComponent(line)}&side=${color}`} chevron><span className="flex-1">{openingName(name, locale)}</span><span className="text-small text-ink-2">{color === 'w' ? t.common.white : t.common.black}</span></RowLink>; }))}</Section>}
          </div>
          <Skills />
        </div>
      )}
    </Page>
  );
}

/** How each puzzle theme goes, weakest first: a tap practises it. */
function Skills() {
  const t = useT(), l = t.learn;
  const stats = useStored(progress);
  const rows = [...(stats?.themes ?? [])].filter(([theme, r]) => r.tried >= 4 && t.puzzleThemes[theme] && !['short', 'long', 'veryLong'].includes(theme)).sort(([, a], [, b]) => a.solved / a.tried - b.solved / b.tried).slice(0, 6);
  if (!rows.length) return null;
  return <section><Heading>{l.skills}</Heading><ul className="sheet">{rows.map(([theme, r]) => { const rate = r.solved / r.tried; return <li key={theme}><Link href={`/training/tactics?theme=${theme}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-3 transition-colors duration-100 hover:bg-raised"><span className="font-medium">{t.puzzleThemes[theme]}</span><span className="tabular text-small text-ink-2">{l.success(Math.round(rate * 100))}</span><Bar value={rate} tone={rate >= 0.7 ? 'salmon' : 'ink'} className="col-span-2" /></Link></li>; })}</ul></section>;
}

const SIDES = DIMENSIONS.length;
/** The mark inside its dimensions, one facet lit for each reviewed game. */
function Seal({ lit }: { lit: number }) {
  const at = (i: number, r: number) => { const a = (i / SIDES) * 2 * Math.PI - Math.PI / 2; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; };
  return (
    <span aria-hidden="true" className="relative mx-auto block aspect-square w-full max-w-[420px]">
      <svg viewBox="-110 -110 220 220" className="absolute inset-0">
        {[1, 0.78, 0.56].map((k) => <polygon key={k} points={Array.from({ length: SIDES }, (_, i) => at(i, 100 * k)).join(' ')} fill="none" className="stroke-line" />)}
        {Array.from({ length: SIDES }, (_, i) => <line key={i} x1={at(i, 56).split(',')[0]} y1={at(i, 56).split(',')[1]} x2={at(i, 100).split(',')[0]} y2={at(i, 100).split(',')[1]} className="stroke-line" />)}
        {Array.from({ length: DNA_MINIMUM }, (_, n) => { const step = SIDES / DNA_MINIMUM, a = n * step, b = a + step; const arc = Array.from({ length: 5 }, (_, k) => a + ((b - a) * k) / 4); return <polygon key={n} points={[...arc.map((i) => at(i, 100)), ...arc.reverse().map((i) => at(i, 80))].join(' ')} className={n < lit ? 'fill-accent stroke-base' : 'fill-surface stroke-base'} strokeWidth="2" />; })}
      </svg>
      <span className="absolute inset-[24%]"><Symbol size={200} tone="mono" className="size-full text-ink" /></span>
    </span>
  );
}

/** Before there is enough to say anything: what it will be, how far along, and the one thing to do. */
function Locked({ analysed, pending, batch }: { analysed: number; pending: number; batch: BatchReview }) {
  const t = useT(), l = t.dnaLock;
  return (
    <div className="page min-[900px]:pt-6">
      <Stage as="section" className="rounded-xl">
        <div className="grid items-center gap-8 p-5 py-8 min-[900px]:grid-cols-2 min-[900px]:p-12">
          <div className="grid justify-items-start gap-4 max-[899px]:order-2">
            <h1 className="text-body font-semibold text-ink-2">{t.dna.title}</h1>
            <p className="headline max-w-[13ch] text-[2.5rem] min-[900px]:text-[4rem]">{l.title}</p>
            <p className="max-w-[46ch] text-ink-2">{l.text}</p>
            <p className="tabular font-semibold" role="status">{batch.running ? t.dna.analysing(batch.running.done, batch.running.total) : l.progress(analysed, DNA_MINIMUM)}</p>
            <div className="flex flex-wrap gap-2">{batch.running ? <Button variant="secondary" size="xl" onClick={batch.stop}>{t.analysis.stop}</Button> : pending > 0 ? <Button variant="primary" size="xl" onClick={() => void batch.start()}>{l.review(pending)}</Button> : null}<ButtonLink href="/play" variant={pending > 0 || batch.running ? 'secondary' : 'primary'} size="xl">{l.play}</ButtonLink></div>
          </div>
          <Seal lit={analysed} />
        </div>
      </Stage>
      <section className="mt-12"><Heading>{l.what}</Heading><ul className="grid grid-cols-2 gap-2 min-[1000px]:grid-cols-4">{DIMENSIONS.map((d) => <li key={d} className="tile flex min-h-14 items-center rounded-lg px-4 font-medium">{t.dna.dimensions[d]}</li>)}</ul></section>
    </div>
  );
}

const PIECES = ['p', 'n', 'b', 'r', 'q', 'k'] as const, PHASES = ['opening', 'middlegame', 'endgame'] as const;
/** Where costly moves come from: one cell per phase and piece, as a share of the moves made there. */
function ErrorMap({ list }: { list: readonly Insight[] }) {
  const t = useT(), l = t.dnaLock;
  const cells = useMemo(() => {
    const out = new Map<string, { moves: number; costly: number }>();
    for (const { record, review } of list) for (const m of review.moves) {
      if (m.color !== record.you || m.book) continue;
      const piece = /^[KQRBN]/.test(m.san) ? m.san[0]!.toLowerCase() : m.san.startsWith('O') ? 'k' : 'p', key = `${m.phase}${piece}`, cell = out.get(key) ?? { moves: 0, costly: 0 };
      cell.moves++; if (m.before - m.after >= 10) cell.costly++;
      out.set(key, cell);
    }
    return out;
  }, [list]);
  const rate = (k: string) => { const c = cells.get(k); return c && c.moves >= 6 ? c.costly / c.moves : null; };
  const top = Math.max(0.1, ...PHASES.flatMap((ph) => PIECES.map((p) => rate(ph + p) ?? 0)));
  return (
    <section>
      <Heading>{l.map}</Heading>
      <div className="sheet !p-4">
      <table className="w-full table-fixed border-separate border-spacing-0.5">
        <thead><tr><th className="w-[27%]" />{PIECES.map((p) => <th key={p} scope="col" className="pb-1.5 font-normal"><span className="mx-auto block size-7"><PieceGlyph color="w" type={p} simple /></span><span className="sr-only">{t.board.pieces[p]}</span></th>)}</tr></thead>
        <tbody>{PHASES.map((phase, i) => <tr key={phase}><th scope="row" className="pr-2 text-left text-small font-medium text-ink-2">{l.phases[i]}</th>{PIECES.map((p) => { const r = rate(phase + p), k = r === null ? 0 : r / top; return <td key={p} title={r === null ? l.few : `${Math.round(r * 100)} %`} className="tabular h-12 rounded-sm text-center font-mono text-small font-medium" style={{ background: r === null ? 'transparent' : `color-mix(in srgb, var(--color-ink) ${Math.round(8 + k * 80)}%, var(--color-base))`, color: k > 0.5 ? 'var(--color-base)' : 'var(--color-ink)' }}>{r === null ? <span className="text-ink-3">–</span> : `${Math.round(r * 100)}%`}</td>; })}</tr>)}</tbody>
      </table>
      <p className="mt-3 text-small text-ink-2">{l.mapHint}</p>
      </div>
    </section>
  );
}
