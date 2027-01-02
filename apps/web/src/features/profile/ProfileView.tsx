'use client';

import { RATING_CATEGORIES } from '@roque/shared';
import { DNA_MINIMUM } from '@roque/analysis';
import { PERSONAS } from '@roque/chess-engine';
import { START_FEN } from '@roque/chess-core';
import { ChevronRight, Pencil, Settings } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState, type ReactNode } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { Emblem } from '@/components/ui/Emblem';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { Segmented } from '@/components/ui/Segmented';
import { Bar } from '@/components/ui/Spark';
import { playerHref, ratingText } from '@/features/people/parts';
import type { PublicPlayer } from '@/features/people/types';
import { GameRows } from '@/features/home/games';
import { useLocale, useT } from '@/i18n';
import { features } from '@/lib/env';
import { useRemote } from '@/lib/useRemote';
import { useIdentity } from '@/stores/identity';
import { dnaFrom, insights } from '@/lib/insights';
import { identify, openingBook, openingName } from '@/lib/openings';
import { personal, type Personal } from '@/lib/personal';
import { placed, records, scoreOf, tally, tierOf } from '@/lib/standing';
import { useStored } from '@/lib/useStored';
import { useSettings } from '@/stores/settings';
import { EditProfile } from './EditProfile';
import { Medals } from './Medals';
import { PlayTime } from './PlayTime';
import { Radar } from './Radar';

export function ProfileView() {
  const t = useT(), locale = useLocale();
  const { name, avatar, banner } = useSettings();
  const [editing, setEditing] = useState(false);
  const own = useStored(personal);
  const shown = name || t.you.anonymous;
  const main = own?.standing.main ?? null, tier = placed(main) ? tierOf(main.value) : null;
  const medal = (id: string) => own?.medals.find((m) => m.id === id)?.value ?? 0;
  return (
    <div className="col pb-12 desk:pt-6">
      <Banner id={banner} className="mt-2 h-60 rounded-xl desk:mt-0 desk:h-72">
        <div className="flex h-full flex-col justify-between p-4 min-[700px]:p-7">
          <div className="flex justify-end gap-2"><Button variant="secondary" icon={<Pencil size={16} />} onClick={() => setEditing(true)}>{t.you.edit}</Button><ButtonLink href="/settings" variant="secondary" aria-label={t.you.settings} className="px-3"><Settings size={19} /></ButtonLink></div>
          <div className="flex items-end gap-4 desk:gap-6">
            <PlayerAvatar name={shown} avatar={avatar} size={96} />
            <div className="min-w-0 pb-1"><h1 className="headline line-clamp-2 break-words text-[2rem] desk:text-[3.5rem]">{shown}</h1><p className="mt-1 text-small text-ink-2">{own?.since ? t.me.since(new Date(own.since).toLocaleDateString(locale, { month: 'long', year: 'numeric' })) : t.me.fresh}</p></div>
            {tier && <Link href="/compete" aria-label={t.compete.tier[tier.id]} className="ml-auto hidden rounded-md min-[700px]:block"><Emblem tier={tier.id} size={72} /></Link>}
          </div>
        </div>
      </Banner>
      <Online />
      {own ? <Body own={own} /> : <div className="h-[900px]" aria-busy="true" />}
      <Privacy />
      <EditProfile open={editing} onClose={() => setEditing(false)} feats={{ wins: medal('wins'), streak: medal('streak') }} />
    </div>
  );
}

/** The account: how to get one, or where others see it, with its official ratings. */
function Online() {
  const t = useT(), { me, signedIn } = useIdentity(), name = useSettings((s) => s.name);
  const { data } = useRemote<PublicPlayer | null>(signedIn && name ? 'player' : null, { n: name });
  if (!features.online || signedIn === null) return null;
  if (!signedIn) return <div className="sheet mt-5 flex flex-wrap items-center justify-between gap-4 !py-4 desk:mt-8"><p className="grid"><span className="font-semibold">{t.account.offer}</span><span className="text-small text-ink-2">{t.account.offerText}</span></p><div className="flex gap-2"><ButtonLink href="/account?mode=in">{t.account.signIn}</ButtonLink><ButtonLink href="/account" variant="primary">{t.account.create}</ButtonLink></div></div>;
  const rated = RATING_CATEGORIES.filter((c) => data?.ratings[c]);
  return (
    <section className="sheet mt-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 !py-4 desk:mt-8">
      {rated.length ? <dl className="flex flex-wrap gap-x-8 gap-y-3">{rated.map((c) => <div key={c}><dt className="text-small text-ink-2">{t.time[c]}</dt><dd className="figure text-[1.75rem]">{ratingText(data!.ratings[c]!)}</dd></div>)}</dl> : <p className="text-ink-2">{t.people.ratingsNone}</p>}
      <div className="flex gap-2">{!rated.length && <ButtonLink href="/play?foe=online" variant="primary">{t.front.play}</ButtonLink>}<ButtonLink href={playerHref(me?.name || name)}>{t.account.public}</ButtonLink></div>
    </section>
  );
}

function Privacy() {
  const t = useT(), signedIn = useIdentity((s) => s.signedIn);
  return signedIn === null ? null : <p className="mt-9 text-small text-ink-3">{signedIn ? `${t.account.synced}.` : t.me.privacy}</p>;
}

const TABS = ['summary', 'games', 'stats', 'medals'] as const;
type Tab = (typeof TABS)[number];

function Body({ own }: { own: Personal }) {
  const t = useT();
  const [tab, setTab] = useState<Tab>('summary');
  if (!own.games.length) return <div className="mt-9 grid gap-9 desk:mt-12 desk:grid-cols-2 desk:gap-10"><Dna /><Medals medals={own.medals} limit={4} /></div>;
  return (
    <>
      <Segmented label={t.me.title} value={tab} onChange={setTab} options={TABS.map((value) => ({ value, label: t.me.tabs[value] }))} className="my-5 desk:my-8 desk:max-w-xl" />
      {tab === 'summary' && <div className="grid gap-5 desk:grid-cols-2 desk:gap-10"><Summary own={own} /><Dna /></div>}
      {tab === 'games' && <><GameRows games={own.games.slice(0, 10)} changes={own.standing.changes} accuracy={own.accuracy} />{own.games.length > 10 && <div className="mt-4 text-center"><ButtonLink href="/profile/games">{t.you.historyAll}</ButtonLink></div>}</>}
      {tab === 'stats' && <div className="grid gap-9 desk:grid-cols-2 desk:gap-10"><Records own={own} /><div className="grid content-start gap-9">{own.time.size > 0 && <PlayTime time={own.time} />}<Openings own={own} /></div></div>}
      {tab === 'medals' && <Medals wide medals={own.medals} />}
    </>
  );
}

/** Wins, draws and losses, as a number and as a length. */
function Summary({ own }: { own: Personal }) {
  const t = useT();
  const all = tally(own.games);
  const parts = [[t.me.wins, all.wins, 'bg-accent'], [t.me.draws, all.draws, 'bg-ink-3'], [t.me.losses, all.losses, 'bg-line-strong']] as const;
  return (
    <section className="sheet flex flex-col justify-between gap-8 !p-5 [&>*]:!px-0 desk:!p-8">
      <p className="grid gap-2"><span className="figure text-[5rem] desk:text-[7rem]">{all.games}</span><span className="text-ink-2">{t.me.played(all.games)}</span></p>
      <div className="grid gap-5">
        <div role="img" aria-label={parts.map(([label, n]) => `${label} ${n}`).join(', ')} className="flex h-3 gap-1">{parts.map(([label, n, tone]) => n > 0 && <span key={label} className={`${tone} rounded-full`} style={{ flexGrow: n }} />)}</div>
        <dl className="flex justify-between">{parts.map(([label, n, tone]) => <div key={label} className="grid gap-1"><dd className="figure order-first text-[1.75rem]">{n}</dd><dt className="flex items-center gap-1.5 text-small text-ink-2"><span aria-hidden="true" className={`size-2 rounded-full ${tone}`} />{label}</dt></div>)}</dl>
      </div>
    </section>
  );
}

function Dna() {
  const t = useT();
  const reviewed = useStored(insights);
  const dna = useMemo(() => (reviewed && reviewed.analysed.length >= DNA_MINIMUM ? dnaFrom(reviewed.analysed) : null), [reviewed]);
  const count = reviewed?.analysed.length ?? 0;
  return (
    <Link href="/profile/dna" className="sheet group grid content-between gap-5 !p-5 desk:!p-8">
      <span className="flex items-center justify-between"><span className="headline text-[1.375rem] desk:text-[1.5rem]">{dna?.profile ? t.dna.profiles[dna.profile] : t.me.dna}</span><ChevronRight size={20} className="text-ink-3 transition-transform duration-150 group-hover:translate-x-0.5" /></span>
      {dna ? <Radar dna={dna} /> : <span className="grid gap-3"><span className="text-ink-2">{t.dnaLock.text}</span><Bar value={count / DNA_MINIMUM} tone="salmon" /><span className="text-small font-semibold">{t.dnaLock.progress(count, DNA_MINIMUM)}</span></span>}
    </Link>
  );
}

function Records({ own }: { own: Personal }) {
  const t = useT(), c = t.compete;
  const r = records(own.games);
  const rows = ([[c.accuracy, own.averageAccuracy === null ? null : `${Math.round(own.averageAccuracy)} %`, null], [c.bestStreak, r.bestStreak || null, null], [c.strongest, r.strongest && PERSONAS[r.strongest].name, null], [c.quickest, r.quickest && c.inMoves(r.quickest.moves), r.quickest?.id], [c.longest, r.longest && c.inMoves(r.longest.moves), r.longest?.id]] as [string, ReactNode, string | null | undefined][]).filter(([, v]) => v !== null);
  return (
    <section>
      <Heading>{c.records}</Heading>
      <dl className="sheet">{rows.map(([label, value, id]) => <div key={label} className="flex min-h-14 items-center justify-between gap-4 py-2"><dt className="text-ink-2">{label}</dt><dd className="figure text-right text-[1.375rem]">{id ? <Link href={`/analysis/game?id=${id}`} className="flex items-center gap-1 hover:underline">{value}<ChevronRight size={17} className="text-ink-3" /></Link> : value}</dd></div>)}</dl>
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
    return [...found].sort(([, a], [, b]) => b.games - a.games).slice(0, 4);
  }, [book, own.games]);
  if (!rows.length) return null;
  return (
    <section>
      <Heading href="/openings" more={t.hub.all}>{t.me.favourites}</Heading>
      <ul className="sheet">{rows.map(([name, r]) => <li key={name}><Link href={`/openings?line=${encodeURIComponent(r.line)}&side=${r.side}`} className="flex min-h-14 items-center gap-3 py-2 transition-colors duration-100 hover:bg-raised desk:px-2"><span className="grid min-w-0 flex-1"><span className="truncate font-medium">{openingName(name, locale)}</span><span className="text-small text-ink-2">{t.me.favouriteRow(r.games, Math.round((r.points / r.games) * 100))}</span></span><ChevronRight size={17} className="text-ink-3" /></Link></li>)}</ul>
    </section>
  );
}
