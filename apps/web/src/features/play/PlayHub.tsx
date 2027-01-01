'use client';

import { PERSONAS } from '@roque/chess-engine';
import { speedOf, parseTimeControl } from '@roque/shared';
import { Icon, type IconName } from '@roque/ui/icons';
import { Portrait } from '@roque/ui/portraits';
import { ArrowRight, ChevronRight, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { Stage } from '@/components/ui/Stage';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { personal } from '@/lib/personal';
import { LADDERS, rivalry } from '@/lib/standing';
import { useStored } from '@/lib/useStored';
import { hasSavedGame } from '@/stores/localGame';
import { useSettings } from '@/stores/settings';
import { ColorPicker, ControlDialog, QuickPlay } from './QuickPlay';
import { strength } from './strength';
import { useStart } from './useStart';

const GRID = [['bullet', ['1+0', '1+1', '2+1']], ['blitz', ['3+0', '3+2', '5+0', '5+3']], ['rapid', ['10+0', '10+5', '15+10', '30+0']]] as const;

/** Every way into a game. A time control starts one at once; the rest is one line each. */
export function PlayHub() {
  const t = useT(), p = t.arenaPlay;
  const start = useStart();
  const own = useStored(personal);
  const { control, color, opponent, set } = useSettings();
  const [saved, setSaved] = useState(false);
  const [dialog, setDialog] = useState(false);
  useEffect(() => setSaved(hasSavedGame() !== null), []);
  const past = own && rivalry(own.games, opponent);
  const speed = speedOf(parseTimeControl(control)!), listed = GRID.some(([, list]) => (list as readonly string[]).includes(control));
  const modes: { href: string; icon: IconName; title: string; note: string }[] = [
    ...(features.online ? [{ href: '/play/friend', icon: 'correspondence' as const, title: p.friend, note: p.friendNote }] : []),
    { href: '/play/computer', icon: 'ranking', title: p.computer, note: p.computerNote },
    { href: '/play/local', icon: 'community', title: p.local, note: p.localNote },
    { href: '/play/computer?setup=untimed', icon: 'coach', title: p.training, note: p.trainingNote },
    { href: '/play/computer?setup=chess960', icon: 'chess960', title: p.c960, note: p.c960Note },
    { href: '/analysis/editor', icon: 'analysis', title: p.position, note: p.positionNote },
  ];
  return (
    <div className="page pt-5 min-[900px]:pt-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2"><h1 className="headline text-[2rem] min-[900px]:text-display">{p.title}</h1><p className="text-ink-2">{p.lead}</p></div>
        {saved && <ButtonLink href="/play/board" variant="accent" size="bar" className="max-[559px]:w-full">{t.front.resume}<ArrowRight size={18} /></ButtonLink>}
      </header>
      <div className="grid gap-10 min-[1000px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] min-[1000px]:gap-12">
        <div className="grid content-start gap-10">
          {features.online && <section><Heading>{p.online}</Heading><QuickPlay /></section>}
          <section aria-label={t.quick.control} className="grid gap-5">
            {GRID.map(([id, controls]) => {
              const ladder = own?.standing.ladders[LADDERS.find((l) => l === id)!];
              return (
                <div key={id}>
                  <div className="mb-2 flex items-center justify-between"><h2 className="flex items-center gap-2 text-body font-semibold"><Icon name={id} size={18} />{t.time[id]}</h2>{ladder && <span className="tabular font-mono text-small text-ink-2">{ladder.value}</span>}</div>
                  <div className={cx('grid gap-2', controls.length === 3 ? 'grid-cols-3' : 'grid-cols-4')}>
                    {controls.map((c) => <button key={c} type="button" aria-label={`${t.front.quick}, ${t.time[id]} ${c}`} onClick={() => { set({ control: c }); start({ control: c }); }} className={cx('tabular h-16 rounded-md border font-display text-[1.25rem] font-bold tracking-[-0.03em] transition-[background-color,border-color,transform] duration-100 hover:border-ink hover:bg-raised active:scale-[0.97] min-[900px]:h-[72px] min-[900px]:text-[1.375rem]', c === control ? 'border-ink' : 'border-line')}>{c}</button>)}
                  </div>
                </div>
              );
            })}
            <button type="button" onClick={() => setDialog(true)} className="flex h-12 items-center gap-3 rounded-md border border-line px-4 font-medium transition-colors duration-100 hover:border-ink hover:bg-raised"><SlidersHorizontal size={18} />{p.other}{!listed && <span className="tabular ml-auto font-mono text-small text-ink-2">{control}</span>}</button>
          </section>
        </div>
        <section className="grid content-start gap-4">
          <Stage className="rounded-xl">
            <Portrait id={opponent} size="100%" bare className="absolute bottom-0 right-0 !h-[88%] !w-auto" />
            <div className="relative grid h-72 content-between p-5">
              <div><p className="text-small text-ink-2">{p.opponent}</p><p className="headline mt-1 text-[2rem]">{PERSONAS[opponent].name}</p><p className="max-w-[16ch] text-small text-ink-2">{t.personas[opponent].style}</p></div>
              <div><p className="figure text-[2.75rem]">{strength(t, opponent).replace('≈ ', '')}</p><p className="mt-1.5 text-small text-ink-2">{past?.games ? t.front.headToHead(past.wins, past.draws, past.losses) : t.front.firstTime}</p></div>
            </div>
          </Stage>
          <ButtonLink href="/play/computer" variant="outline" size="bar">{p.change}</ButtonLink>
          <div className="flex items-center justify-between gap-6"><span className="text-body">{p.color}</span><ColorPicker value={color} onChange={(c) => set({ color: c })} /></div>
          <Button variant="primary" size="xl" onClick={() => start()}>{t.front.play}<span className="tabular font-mono text-body opacity-70">{control}</span></Button>
          <p className="text-small text-ink-2">{opponent === 'architect' || speed === 'correspondence' ? t.front.notCounted : p.counts}</p>
        </section>
      </div>
      <section className="mt-12">
        <Heading>{p.modes}</Heading>
        <ul className="grid border-t border-line min-[700px]:grid-cols-2 min-[700px]:gap-x-12">
          {modes.map((m) => <li key={m.href} className="border-b border-line"><Link href={m.href} className="flex min-h-[72px] items-center gap-4 py-3 transition-colors duration-100 hover:bg-raised min-[900px]:px-2"><Icon name={m.icon} size={24} className="shrink-0" /><span className="grid min-w-0 flex-1"><span className="font-semibold">{m.title}</span><span className="text-small text-ink-2">{m.note}</span></span><ChevronRight size={18} className="shrink-0 text-ink-3" /></Link></li>)}
        </ul>
      </section>
      <ControlDialog open={dialog} onClose={() => setDialog(false)} value={control} onChange={(c) => c && set({ control: c })} />
    </div>
  );
}
