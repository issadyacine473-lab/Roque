'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { Emblem } from '@/components/ui/Emblem';
import { Relief } from '@/components/ui/Relief';
import { Segmented } from '@/components/ui/Segmented';
import { Bar } from '@/components/ui/Spark';
import { Stage } from '@/components/ui/Stage';
import { Delta } from '@/features/home/games';
import { useStart } from '@/features/play/useStart';
import { TrendChart } from '@/features/profile/TrendChart';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { personal, type Personal } from '@/lib/personal';
import { LADDERS, PLACEMENT, placed, settled, tierOf, TIERS, type LadderId } from '@/lib/standing';
import { useStored } from '@/lib/useStored';
import { WeeklyChallenges } from './Challenges';

const CONTROL: Record<LadderId, string> = { bullet: '1+0', blitz: '3+2', rapid: '10+0', classical: '30+20' };

/** Where you stand, and the game that moves it. */
export function Compete() {
  const own = useStored(personal);
  const t = useT();
  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-12 pt-5 min-[900px]:px-10 min-[900px]:pt-10">
      <h1 className="headline mb-5 text-[2.25rem] min-[900px]:mb-8 min-[900px]:text-display">{t.compete.title}</h1>
      {own ? <Body own={own} /> : <div className="h-[900px]" aria-busy="true" />}
    </div>
  );
}

function Body({ own }: { own: Personal }) {
  const t = useT(), c = t.compete, locale = useLocale();
  const start = useStart();
  const [id, pick] = useState<LadderId>(own.standing.main?.id ?? 'blitz');
  const [tiers, setTiers] = useState(false);
  const ladder = own.standing.ladders[id], tier = placed(ladder) ? tierOf(ladder.value) : null, last = ladder?.points.at(-1);
  const missing = Math.max(1, PLACEMENT - (ladder?.games ?? 0));
  return (
    <>
      <div className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-10">
        <Stage as="section" cut={false} className="h-[264px] rounded-xl min-[900px]:h-[440px]">
          {tier ? <Emblem key={tier.id} tier={tier.id} relief className="rise absolute right-[4%] top-1/2 h-[78%] w-auto -translate-y-1/2" /> : <Relief type="k" className="absolute -bottom-[9%] right-[-3%] h-[108%] min-[900px]:right-[2%]" />}
          <div className="relative flex h-full flex-col justify-between p-5 min-[900px]:p-8">
            <div className="max-w-[46%]"><p className="headline text-[2.25rem] min-[900px]:text-[3.25rem]">{tier ? c.tier[tier.id] : c.none}</p></div>
            <button type="button" onClick={() => setTiers(true)} className="tile self-start rounded-full px-4 py-2 text-small font-semibold">{c.tiers}</button>
          </div>
        </Stage>
        <section className="flex flex-col justify-center gap-6 min-[900px]:gap-8">
          <Segmented label={c.ladders} value={id} onChange={pick} options={LADDERS.map((value) => ({ value, label: t.time[value] }))} />
          <div className="grid gap-4">
            <p className="flex min-h-[4.5rem] items-baseline gap-4 min-[900px]:min-h-[6.5rem]">{ladder ? <><span className="figure text-[5rem] min-[900px]:text-[7.5rem]">{ladder.value}</span>{last && <Delta change={own.standing.changes.get(last.id)} className="text-[1.125rem]" />}</> : <span className="figure text-[5rem] text-ink-3 min-[900px]:text-[7.5rem]">0<span className="text-[0.5em]">/{PLACEMENT}</span></span>}</p>
            <Bar value={tier ? tier.progress : 1 - missing / PLACEMENT} tone="emerald" />
            <p className="text-ink-2">{tier ? (tier.next ? c.toNext(tier.next.from - ladder!.value, c.tier[tier.next.id]) : c.top) : c.placement(missing)}</p>
          </div>
          <Button variant="primary" size="xl" onClick={() => start({ control: CONTROL[id] })}>{c.start}<span className="tabular opacity-70">{CONTROL[id]}</span></Button>
        </section>
      </div>
      <div className="mt-9 grid gap-9 min-[900px]:mt-12 min-[900px]:grid-cols-2 min-[900px]:gap-10">
        <WeeklyChallenges own={own} />
        {ladder && ladder.points.length >= 3 && <section><Heading note={placed(ladder) ? `${c.peak} ${ladder.peak}` : undefined}>{c.evolution}</Heading><TrendChart framed label={c.evolution} format={(v) => String(Math.round(v))} smooth={1} points={settled(ladder).map((p) => ({ at: p.at, value: p.value, label: new Date(p.at).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) }))} footer={c.estimated} /></section>}
      </div>
      <Dialog open={tiers} onClose={() => setTiers(false)} title={c.tiers} width={460}>
        <ol className="grid gap-1">{[...TIERS].reverse().map((row, i) => { const here = row.id === tier?.id; return <li key={row.id} aria-current={here ? 'true' : undefined} className={cx('flex items-center gap-4 rounded-lg px-3 py-2', here && 'bg-hover')}><Emblem tier={row.id} size={40} /><span className="flex-1 font-semibold">{c.tier[row.id]}</span><span className={cx('tabular text-small', here ? 'font-semibold text-emerald' : 'text-ink-2')}>{here ? c.you : i < TIERS.length - 1 ? c.from(row.from) : c.below(TIERS[1].from)}</span></li>; })}</ol>
        <p className="mt-5 text-small text-ink-2">{c.how}</p>
      </Dialog>
    </>
  );
}
