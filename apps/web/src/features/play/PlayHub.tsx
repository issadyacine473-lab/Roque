'use client';

import type { Color, PieceType } from '@roque/chess-core';
import { isProvisional } from '@roque/ratings';
import { PieceGlyph } from '@roque/ui/pieces';
import { Portrait } from '@roque/ui/portraits';
import { X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { Card, cardClass } from '@/components/ui/Card';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { progress } from '@/lib/training';
import { useStored } from '@/lib/useStored';
import { hasSavedGame } from '@/stores/localGame';
import { useSettings } from '@/stores/settings';
import { QuickCard } from './QuickCard';

/** A corner of the person's own board, with the pieces that tell the tiles apart. */
function Corner({ pieces }: { pieces: [Color, PieceType][] }) {
  const look = useSettings((s) => s.pieces);
  return (
    <span aria-hidden="true" className="absolute bottom-0 right-0 grid w-[54%] max-w-[150px] sm:w-[58%] sm:max-w-[168px] grid-cols-2 overflow-hidden rounded-tl-xl">
      {[0, 1, 2, 3].map((i) => <span key={i} className="aspect-square p-[6%]" style={{ background: i === 0 || i === 3 ? 'var(--sq-light)' : 'var(--sq-dark)' }}>{pieces[i] && <PieceGlyph color={pieces[i][0]} type={pieces[i][1]} look={look} />}</span>)}
    </span>
  );
}
function Tile({ href, title, note, children }: { href: string; title: string; note?: string; children: ReactNode }) {
  return (
    <Link href={href} className={cx(cardClass, 'group relative block h-40 overflow-hidden p-4 transition-transform duration-100 active:scale-[0.98] sm:h-52 sm:p-5')}>
      <span className="relative z-10 grid"><span className="text-[1.25rem] font-bold leading-7 tracking-[-0.015em]">{title}</span>{note && <span className="text-small text-ink-2">{note}</span>}</span>
      {children}
    </Link>
  );
}

export function PlayHub() {
  const t = useT();
  const [saved, setSaved] = useState(false);
  useEffect(() => setSaved(hasSavedGame() !== null), []);
  const stats = useStored(progress);
  const s = t.playSheet;
  const best = Math.max(0, ...Object.values(stats?.best ?? {}));
  const played = stats?.attempts.some((a) => a.kind === 'tactic' && a.rating);
  return (
    <div className="mx-auto grid w-full max-w-[680px] gap-3 px-4 pb-8 pt-3 min-[900px]:pt-9">
      <header className="mb-1 flex h-12 items-center justify-between pl-1">
        <h1 className="text-[1.75rem] font-bold leading-9">{s.title}</h1>
        <Link href="/home" aria-label={t.common.close} className="grid size-12 place-items-center rounded-full bg-surface text-ink transition-colors duration-100 hover:bg-hover min-[900px]:hidden"><X size={24} strokeWidth={2} /></Link>
      </header>
      {saved && <Card className="flex items-center justify-between gap-4 py-3 pr-3"><span className="font-semibold">{t.hub.resume}</span><ButtonLink href="/play/board" variant="soft">{t.home.resumeAction}</ButtonLink></Card>}
      <div className="grid grid-cols-2 gap-3">
        <Tile href="/training/tactics" title={s.puzzles} note={stats && played ? s.level(`${Math.round(stats.rating.rating)}${isProvisional(stats.rating) ? '?' : ''}`) : undefined}><Corner pieces={[['w', 'q'], ['b', 'p'], ['b', 'n'], ['w', 'b']]} /></Tile>
        <Tile href="/training/rush" title={s.rush} note={best ? s.rushBest(best) : s.rushNote}><Corner pieces={[['b', 'p'], ['w', 'r'], ['w', 'p'], ['b', 'r']]} /></Tile>
        <Tile href="/play/computer" title={s.bots} note={s.botsNote}>
          <span aria-hidden="true" className="absolute -bottom-2 right-3 flex items-end"><Portrait id="sofia" size={58} className="-mr-5 mb-4" /><Portrait id="viktor" size={92} className="relative shadow-[0_0_0_4px_var(--color-surface)]" /></span>
        </Tile>
        {features.online ? <Tile href="/play/friend" title={s.friends} note={s.friendsNote}><Corner pieces={[['w', 'k'], ['w', 'p'], ['b', 'p'], ['b', 'k']]} /></Tile>
          : <Tile href="/play/local" title={s.local} note={s.localNote}><Corner pieces={[['w', 'k'], ['w', 'p'], ['b', 'p'], ['b', 'k']]} /></Tile>}
      </div>
      <QuickCard />
      {features.online && <Link href="/play/local" className={cx(cardClass, 'flex h-16 items-center justify-between px-5 font-semibold transition-colors duration-100 hover:bg-raised')}>{s.local}<span className="text-small font-normal text-ink-2">{s.localNote}</span></Link>}
    </div>
  );
}
