'use client';

import { Game, parseSan } from '@roque/chess-core';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ButtonLink, IconButton } from '@/components/ui/Button';
import { PlayBoard } from '@/features/game/PlayBoard';
import type { Classic } from '@/features/training/content/history';
import { useText } from '@/features/training/parts';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { localSan } from '@/lib/san';

/** A real game told move by move: what a review reads like. */
export function Moments({ classic }: { classic: Classic }) {
  const t = useT(), l = t.landing, text = useText(), locale = useLocale();
  const game = useMemo(() => { const g = new Game(); for (const san of classic.moves.split(' ')) g.play(parseSan(g.position, san)!); return g; }, [classic]);
  const [at, setAt] = useState(0);
  const moment = classic.moments[at]!, move = game.history[moment.ply - 1]!.move, last = classic.moments.length - 1;
  return (
    <div className="grid items-center gap-8 side:grid-cols-2 desk:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] desk:gap-16">
      <div className="sm:hidden"><Words /></div>
      <div className="w-full [--board-radius:10px]"><PlayBoard position={game.positionAt(moment.ply)} lastMove={move} /></div>
      <div className="grid content-center gap-8">
        <div className="max-sm:hidden"><Words /></div>
        <div className="sheet !p-5 desk:!p-6">
          <div className="flex items-start justify-between gap-4 !px-0"><p className="text-small text-ink-2">{text(classic.title)}, {classic.year}</p><span className="-mr-2 -mt-2 flex"><IconButton label={t.common.previous} disabled={at === 0} onClick={() => setAt(at - 1)}><ChevronLeft size={20} /></IconButton><IconButton label={t.common.next} side="end" disabled={at === last} onClick={() => setAt(at + 1)}><ChevronRight size={20} /></IconButton></span></div>
          <div className="min-h-[7.5rem] !px-0" aria-live="polite"><p className="headline text-[1.75rem]">{Math.ceil(moment.ply / 2)}. {localSan(moment.san, locale)}</p><p className="mt-2 text-[1.0625rem] leading-7">{text(moment.note)}</p></div>
          <div role="img" aria-label={l.moment(at + 1, last + 1)} className="flex gap-1 !px-0">{classic.moments.map((m, i) => <span key={m.ply} className={cx('h-1 flex-1 rounded-full transition-colors duration-200', i <= at ? 'bg-accent' : 'bg-hover')} />)}</div>
        </div>
        <ButtonLink href="/analysis?import=1" variant="secondary" size="xl" className="justify-self-start max-sm:w-full">{l.reviewGo}</ButtonLink>
      </div>
    </div>
  );
}
function Words() { const l = useT().landing; return <><h2 className="headline max-w-[14ch] text-[2.5rem] desk:text-[3.75rem]">{l.review}</h2><p className="mt-4 max-w-[46ch] text-[1.0625rem] leading-7 text-ink-2">{l.reviewText}</p></>; }
