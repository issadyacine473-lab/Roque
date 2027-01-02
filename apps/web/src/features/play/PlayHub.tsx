'use client';

import { PERSONAS } from '@roque/chess-engine';
import { Portrait } from '@roque/ui/portraits';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, ViewTransition } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Segmented';
import { BigPiece, Stage } from '@/components/ui/Stage';
import { useT } from '@/i18n';
import { Elapsed } from '@/features/online/Elapsed';
import { features } from '@/lib/env';
import { connect, online, useOnline } from '@/stores/online';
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
  const { control, opponent, set } = useSettings();
  const [saved, setSaved] = useState(false), [foe, setFoe] = useState<Foe>('computer');
  const seeking = useOnline((o) => o.seeking), status = useOnline((o) => o.status);
  useEffect(() => { if (foe === 'online') connect(); }, [foe]);
  // Leaving the page gives the search up: nobody should be paired with an empty chair.
  useEffect(() => () => { if (useOnline.getState().seeking) online.unseek(); }, []);
  useEffect(() => setSaved(hasSavedGame() !== null), []);
  const modes = [...(features.online ? [['/play/friend', p.friend] as const] : []), ['/play/local', t.local.short], ['/play/computer?setup=untimed', p.training], ['/play/computer?setup=chess960', p.c960], ['/analysis/editor', p.position]] as const;
  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-12 pt-5 min-[900px]:px-10 min-[900px]:pt-10">
      <header className="mb-5 flex items-center justify-between gap-4 min-[900px]:mb-8"><h1 className="headline text-[2.25rem] min-[900px]:text-display">{p.title}</h1>{saved && <ButtonLink href="/play/board" variant="secondary">{t.front.resume}</ButtonLink>}</header>
      <div className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-10">
        {foe === 'online' ? (
          <Stage className="h-[264px] rounded-xl min-[900px]:h-[440px]">
            <BigPiece type="n" className="-bottom-[5%] right-[-2%] h-[88%] min-[900px]:right-[-5%]" />
            <div className="relative p-5 min-[900px]:p-8" role="status"><p className="headline max-w-[9ch] text-[2.25rem] min-[900px]:text-[3.25rem]">{seeking ? <Elapsed since={seeking.since} /> : p.online}</p><p className="mt-1 max-w-[18ch] text-ink-2">{seeking ? t.quick.searching : t.online.note}</p></div>
          </Stage>
        ) : (
          <Link href="/play/computer" className="block rounded-xl">
            <ViewTransition name="foe-card" share="fly" default="none"><Stage className="h-[264px] rounded-xl min-[900px]:h-[440px]">
              <Portrait id={opponent} size="100%" bare relief className="absolute -bottom-[6%] right-[-2%] !h-[92%] !w-auto min-[900px]:right-[-5%] min-[900px]:!h-[88%]" />
              <div className="relative flex h-full flex-col justify-between p-5 min-[900px]:p-8">
                <div><p className="headline text-[2.25rem] min-[900px]:text-[3.25rem]">{PERSONAS[opponent].name}</p><p className="mt-1 text-ink-2">{strength(t, opponent).replace('≈ ', '')}</p></div>
                <span className="tile self-start rounded-full px-4 py-2 text-small font-semibold">{p.change}</span>
              </div>
            </Stage></ViewTransition>
          </Link>
        )}
        <div className="flex flex-col justify-center gap-5 min-[900px]:gap-7">
          {features.online && <Segmented label={p.opponent} value={foe} disabled={Boolean(seeking)} onChange={setFoe} options={[{ value: 'computer', label: t.online.computer }, { value: 'online', label: p.online }]} />}
          <Paces value={control} onChange={(c) => set({ control: c })} disabled={Boolean(seeking)} />
          {foe === 'computer' ? <Button variant="primary" size="xl" onClick={() => start()}>{t.front.play}</Button>
            : seeking ? <Button variant="secondary" size="xl" onClick={online.unseek}>{t.quick.searchStop}</Button>
            : <Button variant="primary" size="xl" disabled={status !== 'online'} onClick={() => online.seek({ timeControl: control, variant: 'standard', rated: false, color: 'random' })}>{t.online.find}</Button>}
          {foe === 'online' && status === 'offline' && <p role="status" className="text-center text-small text-ink-2">{t.quick.offline}. {t.quick.offlineHint}</p>}
        </div>
      </div>
      <section className="mt-9 min-[900px]:mt-12">
        <Heading>{p.modes}</Heading>
        <ul className="sheet grid min-[900px]:auto-cols-fr min-[900px]:grid-flow-col">
          {modes.map(([href, title]) => <li key={href}><Link href={href} className="flex min-h-14 items-center justify-between gap-3 font-semibold transition-colors duration-100 hover:bg-raised">{title}<ChevronRight size={18} className="shrink-0 text-ink-3" /></Link></li>)}
        </ul>
      </section>
    </div>
  );
}
