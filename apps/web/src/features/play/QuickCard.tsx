'use client';

import { PERSONAS } from '@roque/chess-engine';
import { Portrait } from '@roque/ui/portraits';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useT } from '@/i18n';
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
      <h2 className="text-[1.3125rem] leading-7">{features.online ? t.playSheet.random : t.playSheet.quick}</h2>
      {features.online ? <QuickPlay /> : <AgainstComputer />}
    </Card>
  );
}

function AgainstComputer() {
  const t = useT();
  const router = useRouter();
  const begin = useLocalGame((s) => s.begin);
  const { control, color, opponent, name, set } = useSettings();
  const [dialog, setDialog] = useState(false);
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
      <div className="grid grid-cols-[56px_1fr] gap-2">
        <Link href="/play/computer" aria-label={t.playSheet.options} className="grid h-14 place-items-center rounded-lg bg-control text-ink transition-colors duration-100 hover:bg-hover"><SlidersHorizontal size={22} strokeWidth={1.9} /></Link>
        <Button size="lg" className="justify-between px-5" onClick={() => setDialog(true)} aria-label={`${t.quick.control} ${control}`}><span className="tabular">{control}</span><ChevronDown size={20} strokeWidth={2} /></Button>
      </div>
      <Button variant="primary" size="xl" onClick={start}>{t.quick.play}</Button>
      <ControlDialog open={dialog} onClose={() => setDialog(false)} value={control} onChange={(c) => c && set({ control: c })} />
    </>
  );
}
