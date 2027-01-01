'use client';

import { DNA_MINIMUM } from '@roque/analysis';
import { PERSONAS } from '@roque/chess-engine';
import { START_FEN } from '@roque/chess-core';
import { isProvisional } from '@roque/ratings';
import { Icon } from '@roque/ui/icons';
import { ChevronRight, Pencil, Settings } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState, type ReactNode } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { Emblem } from '@/components/ui/Emblem';
import { Empty } from '@/components/ui/Page';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { Segmented } from '@/components/ui/Segmented';
import { Bar } from '@/components/ui/Spark';
import { Goals } from '@/features/compete/Challenges';
import { GameRows } from '@/features/home/games';
import { useLocale, useT } from '@/i18n';
import { dnaFrom, insights } from '@/lib/insights';
import { identify, openingBook, openingName } from '@/lib/openings';
import { personal, type Personal } from '@/lib/personal';
import { LADDERS, placed, records, scoreOf, settled, tally, tierOf, type LadderId } from '@/lib/standing';
import { useStored } from '@/lib/useStored';
import { useSettings } from '@/stores/settings';
import { EditProfile } from './EditProfile';
import { MedalStrip } from './Medals';
import { PlayTime } from './PlayTime';
import { Radar } from './Radar';
import { TrendChart } from './TrendChart';

export function ProfileView() {
  const t = useT(), locale = useLocale();
  const { name, avatar, banner } = useSettings();
  const [editing, setEditing] = useState(false);
  const own = useStored(personal);
  const shown = name || t.you.anonymous;
  const main = own?.standing.main ?? null, tier = placed(main) ? tierOf(main.value) : null;
  const medal = (id: string) => own?.medals.find((m) => m.id === id)?.value ?? 0;
  return (
    <div className="page min-[900px]:pt-6">
      <Banner id={banner} className="mt-2 h-60 rounded-xl min-[900px]:mt-0 min-[900px]:h-72">
        <div className="flex h-full flex-col justify-between p-4 min-[700px]:p-7">
          <div className="flex justify-end gap-2"><Button variant="secondary" icon={<Pencil size={16} />} onClick={() => setEditing(true)}>{t.you.edit}</Button><ButtonLink href="/settings" variant="secondary" aria-label={t.you.settings} className="px-3"><Settings size={19} /></ButtonLink></div>
          <div className="flex items-end gap-4 min-[900px]:gap-6">
            <PlayerAvatar name={shown} avatar={avatar} size={96} className="rounded-[16px] shadow-[0_18px_30px_-12px_rgb(0_0_0/0.8),inset_0_1px_0_rgb(255_255_255/0.2)]" />
            <div className="min-w-0 pb-1"><h1 className="headline line-clamp-2 break-words text-[2rem] min-[900px]:text-[3.5rem]">{shown}</h1><p className="mt-1 text-small text-ink-2">{own?.since ? t.me.since(new Date(own.since).toLocaleDateString(locale, { month: 'long', year: 'numeric' })) : t.me.fresh}</p></div>
            {tier && <span className="ml-auto hidden items-center gap-3 min-[700px]:flex"><Emblem tier={tier.id} size={72} /></span>}
          </div>
        </div>
      </Banner>
      {own ? <Body own={own} /> : <div className="h-[900px]" aria-busy="true" />}
      <p className="mt-12 text-small text-ink-3">{t.me.privacy}</p>
      <EditProfile open={editing} onClose={() => setEditing(false)} feats={{ wins: medal('wins'), streak: medal('streak') }} />
    </div>
  );
}

function Body({ own }: { own: Personal }) {
  const t = useT();
  const reviewed = useStored(insights);
  const dna = useMemo(() => (reviewed && reviewed.analysed.length >= DNA_MINIMUM ? dnaFrom(reviewed.analysed) : null), [reviewed]);
  const played = tally(own.games);
  const rush = Math.max(0, ...Object.values(own.progress.best));
  const rated = own.progress.attempts.some((a) => a.kind === 'tactic' && a.rating);
  const ladders = LADDERS.flatMap((id) => own.standing.ladders[id] ?? []);
  const figures: { label: string; value: ReactNode; href: string }[] = [
    ...ladders.map((l) => ({ label: t.time[l.id], value: l.value, href: '/compete' })),
    ...(rated ? [{ label: t.me.puzzleLevel, value: `${Math.round(own.progress.rating.rating)}${isProvisional(own.progress.rating) ? '?' : ''}`, href: '/training/tactics' }] : []),
    ...(rush ? [{ label: t.me.bestRush, value: rush, href: '/training/rush' }] : []),
  ];
  return (
    <div className="grid gap-12">
      {figures.length > 0 && <ul className="sheet mt-4 flex flex-wrap">{figures.map((f) => <li key={f.label} className="min-w-[33.33%] flex-1 min-[700px]:min-w-0"><Link href={f.href} className="grid gap-1.5 py-4 transition-colors duration-100 hover:bg-raised"><span className="figure text-[2rem] min-[900px]:text-[2.5rem]">{f.value}</span><span className="text-small text-ink-2">{f.label}</span></Link></li>)}</ul>}
      <div className={figures.length ? 'grid gap-12 min-[1000px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] min-[1000px]:gap-x-14' : 'grid gap-12 pt-10 min-[1000px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] min-[1000px]:gap-x-14'}>
        <div className="grid content-start gap-12">
          {ladders.some((l) => l.points.length >= 3) && <Evolution own={own} />}
          {played.games > 0 ? <Summary own={own} /> : <Goals own={own} />}
          <section>
            <Heading href={own.games.length > 6 ? '/profile/games' : undefined} more={t.hub.all}>{t.me.history}</Heading>
            {own.games.length ? <GameRows boards games={own.games.slice(0, 6)} changes={own.standing.changes} accuracy={own.accuracy} /> : <div className="sheet !px-5"><Empty title={t.you.none} action={<ButtonLink href="/play" variant="primary">{t.nav.play}</ButtonLink>}>{t.you.noneHint}</Empty></div>}
          </section>
          {own.time.size > 0 && <PlayTime time={own.time} />}
        </div>
        <div className="grid content-start gap-12">
          <section>
            <Heading href="/profile/dna" more={t.you.dnaOpen}>{t.me.dna}</Heading>
            {dna ? <div className="sheet !p-4"><Radar dna={dna} />{dna.profile && <p className="headline mt-3 text-center text-[1.375rem]">{t.dna.profiles[dna.profile]}</p>}</div>
              : <Link href="/profile/dna" className="sheet grid gap-3 !p-5"><span className="flex items-center justify-between font-semibold">{t.dnaLock.progress(reviewed?.analysed.length ?? 0, DNA_MINIMUM)}<ChevronRight size={18} className="text-ink-3" /></span><Bar value={(reviewed?.analysed.length ?? 0) / DNA_MINIMUM} tone="emerald" /></Link>}
          </section>
          <MedalStrip medals={own.medals} />
          <Openings own={own} />
        </div>
      </div>
    </div>
  );
}

function Evolution({ own }: { own: Personal }) {
  const t = useT(), locale = useLocale();
  const ids = LADDERS.filter((id) => (own.standing.ladders[id]?.points.length ?? 0) >= 3);
  const [picked, pick] = useState<LadderId>(own.standing.main && ids.includes(own.standing.main.id) ? own.standing.main.id : ids[0]!);
  const ladder = own.standing.ladders[picked]!;
  return (
    <section>
      <Heading href="/compete" more={t.nav.compete}>{t.compete.rating}</Heading>
      {ids.length > 1 && <div className="mb-5"><Segmented size="sm" label={t.compete.ladders} value={picked} onChange={pick} options={ids.map((value) => ({ value, label: t.time[value] }))} /></div>}
      <TrendChart framed label={t.compete.evolution} format={(v) => String(Math.round(v))} smooth={1} points={settled(ladder).map((p) => ({ at: p.at, value: p.value, label: new Date(p.at).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) }))} footer={t.compete.estimated} />
    </section>
  );
}

function Summary({ own }: { own: Personal }) {
  const t = useT();
  const all = tally(own.games), r = records(own.games);
  const parts = [[t.me.wins, all.wins, 'bg-emerald'], [t.me.draws, all.draws, 'bg-ink-3'], [t.me.losses, all.losses, 'bg-line-strong']] as const;
  const seconds = [...own.time.values()].reduce((a, b) => a + b, 0);
  const facts = ([[t.me.playtime, t.you.duration(Math.round(seconds / 60))], [t.compete.accuracy, own.averageAccuracy === null ? null : `${Math.round(own.averageAccuracy)} %`], [t.compete.bestStreak, r.bestStreak || null], [t.compete.strongest, r.strongest && PERSONAS[r.strongest].name]] as [string, ReactNode][]).filter(([, v]) => v !== null);
  return (
    <section>
      <Heading>{t.me.summary}</Heading>
      <div className="sheet !px-2 !py-5">
      <div role="img" aria-label={parts.map(([label, n]) => `${label} ${n}`).join(', ')} className="mx-3 flex h-3 gap-1 !px-0">{parts.map(([label, n, tone]) => n > 0 && <span key={label} className={`${tone} rounded-full`} style={{ flexGrow: n }} />)}</div>
      <dl className="mt-4 flex justify-between px-3">{parts.map(([label, n, tone]) => <div key={label} className="grid gap-1"><dd className="figure order-first text-[1.75rem]">{n}</dd><dt className="flex items-center gap-1.5 text-small text-ink-2"><span aria-hidden="true" className={`size-2 rounded-full ${tone}`} />{label}</dt></div>)}</dl>
      <dl className="mt-4 grid px-3 min-[700px]:grid-cols-2 min-[700px]:gap-x-10">{facts.map(([label, value]) => <div key={label} className="flex min-h-12 items-center justify-between gap-4"><dt className="text-ink-2">{label}</dt><dd className="figure text-[1.25rem]">{value}</dd></div>)}</dl>
      </div>
    </section>
  );
}

/** The families you reach most, with your score in each. */
function Openings({ own }: { own: Personal }) {
  const t = useT(), locale = useLocale();
  const book = useStored(openingBook);
  const rows = useMemo(() => {
    if (!book) return [];
    const found = new Map<string, { games: number; points: number; line: string; side: string }>();
    for (const g of own.games) {
      const score = scoreOf(g);
      if (score === null || g.startFen !== START_FEN) continue;
      const { opening } = identify(book, g.moves);
      if (!opening) continue;
      const family = opening.name.split(':')[0]!, row = found.get(family) ?? { games: 0, points: 0, line: (book.list.find((o) => o.name === family) ?? opening).moves.join(' '), side: g.you ?? 'w' };
      row.games++; row.points += score; found.set(family, row);
    }
    return [...found].sort(([, a], [, b]) => b.games - a.games).slice(0, 5);
  }, [book, own.games]);
  if (!rows.length) return null;
  return (
    <section>
      <Heading href="/openings" more={t.hub.all}>{t.me.favourites}</Heading>
      <ul className="sheet lines">{rows.map(([name, r]) => <li key={name}><Link href={`/openings?line=${encodeURIComponent(r.line)}&side=${r.side}`} className="flex min-h-14 items-center gap-3 py-2 transition-colors duration-100 hover:bg-raised min-[900px]:px-2"><Icon name="openings" size={20} className="shrink-0 text-ink-2" /><span className="grid min-w-0 flex-1"><span className="truncate font-medium">{openingName(name, locale)}</span><span className="text-small text-ink-2">{t.me.favouriteRow(r.games, Math.round((r.points / r.games) * 100))}</span></span><ChevronRight size={17} className="text-ink-3" /></Link></li>)}</ul>
    </section>
  );
}
