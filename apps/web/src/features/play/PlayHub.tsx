'use client';

import { isProvisional } from '@roque/ratings';
import { X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BotArt, DuoArt, PuzzleArt, RushArt } from '@/components/ui/Art';
import { ButtonLink } from '@/components/ui/Button';
import { Card, cardClass } from '@/components/ui/Card';
import { Tile } from '@/components/ui/Tile';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { progress } from '@/lib/training';
import { useStored } from '@/lib/useStored';
import { hasSavedGame } from '@/stores/localGame';
import { QuickCard } from './QuickCard';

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
      <header className="relative mb-1 flex h-12 items-center justify-center min-[900px]:justify-start min-[900px]:pl-1">
        <h1 className="text-[1.25rem] leading-7 min-[900px]:text-[2rem] min-[900px]:leading-10">{s.title}</h1>
        <Link href="/home" aria-label={t.common.close} className="absolute -right-1 top-0 grid size-12 place-items-center rounded-full text-ink transition-colors duration-100 active:bg-hover min-[900px]:hidden"><X size={26} strokeWidth={2.2} /></Link>
      </header>
      {saved && <Card className="flex items-center justify-between gap-4 py-3 pr-3"><span className="font-semibold">{t.hub.resume}</span><ButtonLink href="/play/board" variant="soft">{t.home.resumeAction}</ButtonLink></Card>}
      <div className="grid grid-cols-2 gap-3">
        <Tile href="/training/tactics" title={s.puzzles} note={stats && played ? s.level(`${Math.round(stats.rating.rating)}${isProvisional(stats.rating) ? '?' : ''}`) : undefined}><PuzzleArt /></Tile>
        <Tile href="/training/rush" title={s.rush} note={best ? s.rushBest(best) : undefined}><RushArt /></Tile>
        <Tile href="/play/computer" title={s.bots}><BotArt /></Tile>
        {features.online ? <Tile href="/play/friend" title={s.friends}><DuoArt /></Tile> : <Tile href="/play/local" title={s.local}><DuoArt /></Tile>}
      </div>
      <QuickCard />
      {features.online && <Link href="/play/local" className={cx(cardClass, 'flex h-16 items-center justify-between px-5 font-semibold transition-colors duration-100 hover:bg-raised')}>{s.local}<span className="text-small font-normal text-ink-2">{s.localNote}</span></Link>}
    </div>
  );
}
