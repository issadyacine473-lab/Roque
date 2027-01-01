'use client';

import { PERSONAS } from '@roque/chess-engine';
import { parseTimeControl, speedOf } from '@roque/shared';
import { Icon } from '@roque/ui/icons';
import { Portrait } from '@roque/ui/portraits';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useT } from '@/i18n';
import type { Messages } from '@/i18n/messages/index';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { useLocalGame } from '@/stores/localGame';
import { useSettings } from '@/stores/settings';
import { ControlDialog, QuickPlay } from './QuickPlay';

/** The shortest way into a game: who, how long, go. */
export function QuickCard({ className }: { className?: string }) {
  const t = useT();
  return (
    <Card as="section" className={cx('grid gap-4', className)}>
      <h2 className="text-[1.5rem] leading-8">{features.online ? t.playSheet.random : t.playSheet.quick}</h2>
      {features.online ? <QuickPlay /> : <AgainstComputer />}
    </Card>
  );
}

/** "10 min" when there is no increment, "3 + 2" when there is one. */
const controlText = (t: Messages, control: string) => { const tc = parseTimeControl(control); return tc && !tc.increment && tc.initial ? t.time.minutes(tc.initial / 60) : control.replace('+', ' + '); };

function AgainstComputer() {
  const t = useT();
  const router = useRouter();
  const begin = useLocalGame((s) => s.begin);
  const { control, color, opponent, name, set } = useSettings();
  const [dialog, setDialog] = useState(false);
  const speed = speedOf(parseTimeControl(control)!);
  const start = () => {
    const you = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color === 'white' ? 'w' : 'b';
    const me = name || t.common.you, other = PERSONAS[opponent].name;
    begin({ mode: 'computer', persona: opponent, you, fen: null, chess960: false, control, autoFlip: false }, { you: me, white: you === 'w' ? me : other, black: you === 'b' ? me : other });
    router.push('/play/board');
  };
  return (
    <>
      <Link href="/play/computer" className="-m-1 flex items-center gap-3 rounded-lg p-1 transition-colors duration-100 hover:bg-raised">
        <Portrait id={opponent} size={52} />
        <span className="grid min-w-0 flex-1"><span className="truncate font-semibold">{PERSONAS[opponent].name}</span><span className="truncate text-small text-ink-2">{t.personas[opponent].style}</span></span>
        <span className="pr-2 text-small font-semibold text-emerald">{t.playSheet.change}</span>
      </Link>
      <div className="grid grid-cols-[68px_1fr] gap-3">
        <Link href="/play/computer" aria-label={t.playSheet.options} className="grid h-16 place-items-center rounded-[20px] bg-control text-ink transition-colors duration-100 hover:bg-hover"><SlidersHorizontal size={22} strokeWidth={1.9} /></Link>
        <button type="button" className="relative flex h-16 items-center justify-center gap-2.5 rounded-[20px] bg-control text-[1.1875rem] font-semibold transition-colors duration-100 hover:bg-hover" onClick={() => setDialog(true)} aria-label={`${t.quick.control} ${control}`}><Icon name={speed} size={24} /><span className="tabular">{controlText(t, control)}</span><ChevronDown size={22} strokeWidth={2.2} className="absolute right-4" /></button>
      </div>
      <Button variant="primary" size="xl" onClick={start}>{t.quick.play}</Button>
      <ControlDialog open={dialog} onClose={() => setDialog(false)} value={control} onChange={(c) => c && set({ control: c })} />
    </>
  );
}
