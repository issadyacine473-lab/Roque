'use client';

import { PERSONA_ORDER, PERSONAS } from '@roque/chess-engine';
import { Icon } from '@roque/ui/icons';
import { Portrait } from '@roque/ui/portraits';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { Emblem } from '@/components/ui/Emblem';
import { Bar, Spark } from '@/components/ui/Spark';
import { Stage } from '@/components/ui/Stage';
import { Delta } from '@/features/home/games';
import { strength } from '@/features/play/strength';
import { useStart } from '@/features/play/useStart';
import { TrendChart } from '@/features/profile/TrendChart';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { personal, type Personal } from '@/lib/personal';
import { LADDERS, PLACEMENT, placed, records, rivalry, settled, tierOf, TIERS, type Ladder, type LadderId } from '@/lib/standing';
import { useStored } from '@/lib/useStored';
import { WeeklyChallenges } from './Challenges';

const CONTROL: Record<LadderId, string> = { bullet: '1+0', blitz: '3+2', rapid: '10+0', classical: '30+20' };

export function Compete() {
  const own = useStored(personal);
  const t = useT();
  return (
    <div className="page pt-5 min-[900px]:pt-10">
      <header className="mb-7 grid gap-2"><h1 className="headline text-[2rem] min-[900px]:text-display">{t.compete.title}</h1><p className="text-ink-2">{t.compete.lead}</p></header>
      {own ? <Body own={own} /> : <div className="h-[900px]" aria-busy="true" />}
    </div>
  );
}

function Body({ own }: { own: Personal }) {
  const t = useT();
  const [picked, pick] = useState<LadderId>(own.standing.main?.id ?? 'blitz');
  const ladder = own.standing.ladders[picked];
  return (
    <div className="grid gap-12 min-[900px]:gap-16">
      <div>
        <Standing id={picked} ladder={ladder} own={own} />
        <div role="tablist" aria-label={t.compete.ladders} className="grid grid-cols-2 border-b border-line min-[700px]:grid-cols-4">
          {LADDERS.map((id) => {
            const row = own.standing.ladders[id], on = id === picked;
            return (
              <button key={id} role="tab" type="button" aria-selected={on} onClick={() => pick(id)} className={cx('relative grid gap-1 px-3 py-4 text-left transition-colors duration-100 hover:bg-raised min-[900px]:px-4', !on && 'text-ink-2')}>
                {on && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-ink" />}
                <span className="flex items-center gap-2 text-small font-medium"><Icon name={id} size={17} />{t.time[id]}</span>
                {row ? <span className="flex items-end justify-between gap-3"><span className="figure text-[1.75rem]">{row.value}</span><Spark values={settled(row).slice(-12).map((p) => p.value)} className="mb-1 h-5 w-14" /></span> : <span className="text-small text-ink-3">{t.compete.noGames}</span>}
              </button>
            );
          })}
        </div>
      </div>
      <div className="grid gap-12 min-[900px]:grid-cols-2 min-[900px]:gap-x-14">
        <WeeklyChallenges own={own} />
        <Records own={own} />
      </div>
      <Rivals own={own} />
      <Tiers value={placed(ladder) ? ladder.value : null} />
    </div>
  );
}

function Standing({ id, ladder, own }: { id: LadderId; ladder: Ladder | null; own: Personal }) {
  const t = useT();
  const locale = useLocale();
  const start = useStart();
  const tier = placed(ladder) ? tierOf(ladder.value) : null;
  const last = ladder?.points.at(-1);
  return (
    <Stage as="section" className="-mx-4 min-[700px]:-mx-7 min-[900px]:mx-0 min-[900px]:rounded-t-xl">
      <div className="grid gap-8 p-4 py-7 min-[700px]:p-7 min-[900px]:grid-cols-[auto_minmax(0,1fr)] min-[900px]:items-center min-[900px]:gap-14 min-[900px]:p-10">
        <div className="flex items-center gap-5 min-[900px]:gap-8">
          {tier ? <Emblem tier={tier.id} size={112} className="shrink-0 min-[900px]:size-36" /> : <Placement count={ladder?.games ?? 0} />}
          <div className="grid gap-1.5">
            <p className="text-small font-medium text-ink-2">{t.time[id]}</p>
            {ladder ? <p className="flex items-end gap-3"><span className="figure text-[4rem] min-[900px]:text-[5.5rem]">{ladder.value}</span>{last && <Delta change={own.standing.changes.get(last.id)} className="mb-1.5" />}</p> : <p className="headline text-[1.75rem]">{t.compete.none}</p>}
            <p className="font-semibold">{tier ? t.compete.tier[tier.id] : t.compete.placement(Math.max(1, PLACEMENT - (ladder?.games ?? 0)))}</p>
          </div>
        </div>
        <div className="grid min-w-0 gap-5">
          {tier && <div className="grid gap-2"><Bar value={tier.progress} tone="emerald" className="h-1.5" /><p className="text-small text-ink-2">{tier.next ? t.compete.toNext(tier.next.from - ladder!.value, t.compete.tier[tier.next.id]) : t.compete.top}</p></div>}
          {ladder && ladder.points.length >= 3 && <TrendChart label={t.compete.evolution} format={(v) => String(Math.round(v))} smooth={1} points={settled(ladder).map((p) => ({ at: p.at, value: p.value, label: new Date(p.at).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) }))} />}
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            {ladder && <dl className="flex gap-8">{([[t.compete.peak, ladder.games >= PLACEMENT ? ladder.peak : null], [t.compete.games, ladder.games]] as const).map(([label, value]) => value !== null && <div key={label}><dt className="text-small text-ink-2">{label}</dt><dd className="figure mt-1 text-[1.5rem]">{value}</dd></div>)}</dl>}
            <Button variant="primary" size="bar" className="ml-auto max-[559px]:w-full" onClick={() => start({ control: CONTROL[id] })}>{t.compete.start}<span className="font-mono text-small opacity-70">{CONTROL[id]}</span></Button>
          </div>
          <details className="text-small text-ink-2"><summary className="cursor-pointer font-medium hover:text-ink">{t.compete.estimated}</summary><p className="mt-2 max-w-prose">{t.compete.how}</p></details>
        </div>
      </div>
    </Stage>
  );
}

/** Five notches to fill before a tier is given. */
const Placement = ({ count }: { count: number }) => <span aria-hidden="true" className="grid h-28 w-20 shrink-0 content-center gap-2">{Array.from({ length: PLACEMENT }, (_, i) => <span key={i} className={cx('h-3 -skew-y-[14deg]', PLACEMENT - i <= count ? 'bg-emerald' : 'bg-hover')} />)}</span>;

function Tiers({ value }: { value: number | null }) {
  const t = useT();
  const here = value === null ? null : tierOf(value).id;
  return (
    <section>
      <Heading>{t.compete.tiers}</Heading>
      <ol className="grid grid-cols-3 gap-y-7 border-t border-line pt-6 min-[900px]:grid-cols-9">
        {TIERS.map((tier) => <li key={tier.id} aria-current={tier.id === here ? 'true' : undefined} className="grid justify-items-center gap-2 text-center"><Emblem tier={tier.id} size={64} /><span className="grid"><span className="font-semibold">{t.compete.tier[tier.id]}</span><span className={cx('tabular text-small', tier.id === here ? 'font-semibold text-emerald' : 'text-ink-2')}>{tier.id === here ? t.compete.you : tier.from ? t.compete.from(tier.from) : t.compete.below(TIERS[1].from)}</span></span></li>)}
      </ol>
    </section>
  );
}

function Records({ own }: { own: Personal }) {
  const t = useT();
  const r = records(own.games);
  const rows = ([
    [t.compete.bestStreak, r.bestStreak || null, null], [t.compete.strongest, r.strongest && PERSONAS[r.strongest].name, null], [t.compete.quickest, r.quickest && t.compete.inMoves(r.quickest.moves), r.quickest?.id], [t.compete.longest, r.longest && t.compete.inMoves(r.longest.moves), r.longest?.id], [t.compete.accuracy, own.averageAccuracy === null ? null : `${Math.round(own.averageAccuracy)} %`, null],
  ] as [string, ReactNode, string | null | undefined][]).filter(([, v]) => v !== null);
  return (
    <section>
      <Heading>{t.compete.records}</Heading>
      <dl className="lines border-y border-line">
        {rows.length ? rows.map(([label, value, id]) => <div key={label} className="flex min-h-14 items-center justify-between gap-4 py-2"><dt className="text-ink-2">{label}</dt><dd className="figure text-right text-[1.375rem]">{id ? <Link href={`/analysis/game?id=${id}`} className="flex items-center gap-1 hover:underline">{value}<ChevronRight size={17} className="text-ink-3" /></Link> : value}</dd></div>) : <div className="py-5"><dt className="font-semibold">{t.you.none}</dt><dd className="text-small text-ink-2">{t.you.noneHint}</dd></div>}
      </dl>
    </section>
  );
}

export const Form = ({ form, label }: { form: readonly (0 | 0.5 | 1)[]; label: string }) => <span role="img" aria-label={label} className="flex gap-1">{[...form].reverse().map((s, i) => <span key={i} className={cx('h-4 w-1.5 rounded-[1px]', s === 1 ? 'bg-emerald' : s === 0.5 ? 'mt-1 h-3 bg-ink-3' : 'mt-2.5 h-1.5 bg-line-strong')} />)}</span>;

function Rivals({ own }: { own: Personal }) {
  const t = useT();
  return (
    <section>
      <Heading href="/play/computer" more={t.hub.all}>{t.compete.rivals}</Heading>
      <ul className="lines border-y border-line min-[1100px]:grid min-[1100px]:grid-cols-2 min-[1100px]:gap-x-14">
        {PERSONA_ORDER.map((id) => {
          const r = rivalry(own.games, id);
          return (
            <li key={id}><Link href={`/play/computer?opponent=${id}`} className="flex items-center gap-3 py-2.5 transition-colors duration-100 hover:bg-raised min-[900px]:px-2">
              <Portrait id={id} size={44} />
              <span className="grid min-w-0 flex-1"><span className="font-semibold">{PERSONAS[id].name}</span><span className="tabular truncate text-small text-ink-2">{r.games ? t.front.headToHead(r.wins, r.draws, r.losses) : t.compete.never}</span></span>
              {r.games > 0 && <Form form={r.form} label={t.front.headToHead(r.wins, r.draws, r.losses)} />}
              <span className="figure w-16 text-right text-[1.25rem]">{strength(t, id).replace('≈ ', '')}</span>
            </Link></li>
          );
        })}
      </ul>
    </section>
  );
}
