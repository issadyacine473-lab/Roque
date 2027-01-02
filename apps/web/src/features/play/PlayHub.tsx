'use client';

import { PERSONAS } from '@roque/chess-engine';
import { Portrait } from '@roque/ui/portraits';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, ViewTransition } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { Switch } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { BigPiece, Stage } from '@/components/ui/Stage';
import { useT } from '@/i18n';
import { ActiveGames } from '@/features/people/ActiveGames';
import { Elapsed } from '@/features/online/Elapsed';
import { features } from '@/lib/env';
import { useIdentity } from '@/stores/identity';
import { connect, online, slow, useOnline } from '@/stores/online';
import { hasSavedGame } from '@/stores/localGame';
import { useSettings } from '@/stores/settings';
import { Paces } from './Paces';
import { strength } from './strength';
import { useStart } from './useStart';

type Foe = 'computer' | 'online';

/** Who, how long, go. */
export function PlayHub() {
  const t = useT(), p = t.arenaPlay;
  const start = useStart();
  const { control, opponent, rated, set } = useSettings(), signedIn = useIdentity((i) => i.signedIn);
  // Games over several days are played against people only: the usual clock stays what it was.
  const [days, setDays] = useState<string | null>(null), wanted = (foe: Foe) => (foe === 'online' && days) || control;
  const [saved, setSaved] = useState(false), [foe, setFoe] = useState<Foe>('computer');
  const seeking = useOnline((o) => o.seeking), status = useOnline((o) => o.status);
  useEffect(() => { if (foe === 'online') connect(); }, [foe]);
  // Leaving the page gives the search up: nobody should be paired with an empty chair.
  useEffect(() => () => { if (useOnline.getState().seeking) online.unseek(); }, []);
  useEffect(() => { setSaved(hasSavedGame() !== null); if (features.online && new URLSearchParams(location.search).get('foe') === 'online') setFoe('online'); }, []);
  const modes = [...(features.online ? [['/play/friend', p.friend] as const] : []), ['/play/local', t.local.short], ['/play/computer?setup=untimed', p.training], ['/play/computer?setup=chess960', p.c960], ['/analysis/editor', p.position]] as const;
  return (
    <div className="col pb-12 pt-5 desk:pt-10">
      <header className="mb-5 flex items-center justify-between gap-4 desk:mb-8"><h1 className="headline text-[2.25rem] desk:text-display">{p.title}</h1>{saved && <ButtonLink href="/play/board" variant="secondary">{t.front.resume}</ButtonLink>}</header>
      <div className="duo">
        {foe === 'online' ? (
          <Stage className="poster">
            <BigPiece type="n" />
            <div className="relative p-5 desk:p-8" role="status"><p className="headline max-w-[9ch] text-[2.25rem] desk:text-[3.25rem]">{seeking ? <Elapsed since={seeking.since} /> : p.online}</p><p className="mt-1 max-w-[18ch] text-ink-2">{seeking ? t.quick.searching : signedIn && rated ? t.online.ratedNote : t.online.note}</p></div>
          </Stage>
        ) : (
          <Link href="/play/computer" className="block rounded-xl">
            <ViewTransition name="foe-card" share="fly" default="none"><Stage className="poster">
              <Portrait id={opponent} size="100%" bare relief className="stand" />
              <div className="relative flex h-full flex-col justify-between p-5 desk:p-8">
                <div><p className="headline text-[2.25rem] desk:text-[3.25rem]">{PERSONAS[opponent].name}</p><p className="mt-1 text-ink-2">{strength(t, opponent).replace('≈ ', '')}</p></div>
                <span className="tile self-start rounded-full px-4 py-2 text-small font-semibold">{p.change}</span>
              </div>
            </Stage></ViewTransition>
          </Link>
        )}
        <div className="flex flex-col justify-center gap-5 desk:gap-7">
          {features.online && <Segmented label={p.opponent} value={foe} disabled={Boolean(seeking)} onChange={setFoe} options={[{ value: 'computer', label: t.online.computer }, { value: 'online', label: p.online }]} />}
          <Paces value={wanted(foe)} correspondence={foe === 'online' && Boolean(signedIn)} onChange={(c) => { if (slow(c)) setDays(c); else { setDays(null); set({ control: c }); } }} disabled={Boolean(seeking)} />
          {foe === 'online' && (signedIn ? <Switch label={t.quick.rated} checked={rated} disabled={Boolean(seeking)} onChange={(on) => set({ rated: on })} /> : <p className="text-center text-small text-ink-2">{t.quick.ratedNeedsAccount} <Link href="/account?next=/play" className="font-semibold text-ink underline decoration-line-strong underline-offset-4">{t.account.offer}</Link></p>)}
          {foe === 'computer' ? <Button variant="primary" size="xl" onClick={() => start()}>{t.front.play}</Button>
            : seeking ? <Button variant="secondary" size="xl" onClick={online.unseek}>{t.quick.searchStop}</Button>
            : <Button variant="primary" size="xl" disabled={status !== 'online'} onClick={() => online.seek({ timeControl: wanted(foe), variant: 'standard', rated: rated && Boolean(signedIn), color: 'random' })}>{t.online.find}</Button>}
          {foe === 'online' && status === 'offline' && <p role="status" className="text-center text-small text-ink-2">{t.quick.offline}. {t.quick.offlineHint}</p>}
        </div>
      </div>
      <ActiveGames className="mt-9 desk:mt-12" />
      <section className="mt-9 desk:mt-12">
        <Heading>{p.modes}</Heading>
        <ul className="sheet grid desk:auto-cols-fr desk:grid-flow-col">
          {modes.map(([href, title]) => <li key={href}><Link href={href} className="flex min-h-14 items-center justify-between gap-3 font-semibold transition-colors duration-100 hover:bg-raised">{title}<ChevronRight size={18} className="shrink-0 text-ink-3" /></Link></li>)}
        </ul>
      </section>
    </div>
  );
}
