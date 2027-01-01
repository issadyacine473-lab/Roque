'use client';

import { PERSONAS } from '@roque/chess-engine';
import { parseTimeControl, speedOf } from '@roque/shared';
import { Portrait } from '@roque/ui/portraits';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Segmented';
import { Stage } from '@/components/ui/Stage';
import { useT } from '@/i18n';
import { hasSavedGame } from '@/stores/localGame';
import { useSettings } from '@/stores/settings';
import { ControlDialog } from './QuickPlay';
import { strength } from './strength';
import { useStart } from './useStart';

const CONTROLS = { bullet: ['1+0', '1+1', '2+1'], blitz: ['3+0', '3+2', '5+0'], rapid: ['10+0', '15+10', '30+0'] } as const;
type Pace = keyof typeof CONTROLS;

/** Who, how long, go. */
export function PlayHub() {
  const t = useT(), p = t.arenaPlay;
  const start = useStart();
  const { control, opponent, set } = useSettings();
  const [saved, setSaved] = useState(false), [dialog, setDialog] = useState(false);
  useEffect(() => setSaved(hasSavedGame() !== null), []);
  const speed = speedOf(parseTimeControl(control)!), pace: Pace | null = speed in CONTROLS ? (speed as Pace) : null;
  const listed = pace !== null && (CONTROLS[pace] as readonly string[]).includes(control);
  const modes = [['/play/local', p.local], ['/play/computer?setup=untimed', p.training], ['/play/computer?setup=chess960', p.c960], ['/analysis/editor', p.position]] as const;
  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-12 pt-5 min-[900px]:px-10 min-[900px]:pt-10">
      <header className="mb-5 flex items-center justify-between gap-4 min-[900px]:mb-8"><h1 className="headline text-[2.25rem] min-[900px]:text-display">{p.title}</h1>{saved && <ButtonLink href="/play/board" variant="secondary">{t.front.resume}</ButtonLink>}</header>
      <div className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-10">
        <Link href="/play/computer" aria-label={`${PERSONAS[opponent].name}, ${p.change}`} className="block rounded-xl">
          <Stage cut={false} className="h-[264px] rounded-xl min-[900px]:h-[440px]">
            <Portrait id={opponent} size="100%" bare relief className="absolute -bottom-[6%] right-[-2%] !h-[92%] !w-auto min-[900px]:right-[-5%] min-[900px]:!h-[88%]" />
            <div className="relative flex h-full flex-col justify-between p-5 min-[900px]:p-8">
              <div><p className="headline text-[2.25rem] min-[900px]:text-[3.25rem]">{PERSONAS[opponent].name}</p><p className="mt-1 text-ink-2">{strength(t, opponent).replace('≈ ', '')}</p></div>
              <span className="tile self-start rounded-full px-4 py-2 text-small font-semibold">{p.change}</span>
            </div>
          </Stage>
        </Link>
        <div className="flex flex-col justify-center gap-5 min-[900px]:gap-7">
          <Segmented label={t.quick.control} value={pace ?? ('' as Pace)} onChange={(next) => set({ control: CONTROLS[next][1] })} options={(Object.keys(CONTROLS) as Pace[]).map((value) => ({ value, label: t.time[value] }))} />
          <div className="grid grid-cols-3 gap-2 min-[900px]:gap-3">
            {CONTROLS[pace ?? 'blitz'].map((c) => <button key={c} type="button" aria-pressed={c === control} data-on={c === control} onClick={() => set({ control: c })} className="tile figure h-20 rounded-lg text-[1.625rem] active:scale-[0.97] min-[900px]:h-28 min-[900px]:text-[2.125rem]">{c}</button>)}
          </div>
          <Button variant="primary" size="xl" onClick={() => start()}>{t.front.play}{!listed && <span className="tabular opacity-70">{control}</span>}</Button>
          <p className="flex justify-center gap-6 font-medium text-ink-2"><button type="button" onClick={() => setDialog(true)} className="rounded-sm py-1 hover:text-ink">{p.other}</button></p>
        </div>
      </div>
      <section className="mt-9 min-[900px]:mt-12">
        <Heading>{p.modes}</Heading>
        <ul className="sheet grid min-[900px]:grid-cols-4">
          {modes.map(([href, title]) => <li key={href}><Link href={href} className="flex min-h-14 items-center justify-between gap-3 font-semibold transition-colors duration-100 hover:bg-raised">{title}<ChevronRight size={18} className="shrink-0 text-ink-3" /></Link></li>)}
        </ul>
      </section>
      <ControlDialog open={dialog} onClose={() => setDialog(false)} value={control} onChange={(c) => c && set({ control: c })} />
    </div>
  );
}
