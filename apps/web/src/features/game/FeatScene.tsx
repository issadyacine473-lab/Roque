'use client';

import { PERSONAS } from '@roque/chess-engine';
import { Portrait } from '@roque/ui/portraits';
import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Emblem } from '@/components/ui/Emblem';
import { strength } from '@/features/play/strength';
import { useT } from '@/i18n';
import type { Feat } from '@/lib/feat';
import { play } from '@/lib/sound';

/** When the colour crosses the drawing; sound and vibration fall on it. */
const TURN = 620;

/** One object, changed before your eyes along the cut. Any key or touch moves on. */
export function FeatScene({ feat, onDone }: { feat: Feat; onDone: () => void }) {
  const t = useT(), f = t.feat, ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); const id = setTimeout(() => play('success'), TURN); return () => clearTimeout(id); }, []);
  const art = 'absolute inset-0 !size-full';
  const [before, after, title, note]: [ReactNode, ReactNode, string, string] = feat.kind === 'beaten'
    ? [<Portrait key="a" id={feat.persona} size="100%" bare relief className={art} />, <Portrait key="b" id={feat.persona} size="100%" bare relief tone="salmon" className={art} />, f.beaten(PERSONAS[feat.persona].name), feat.next ? f.next(PERSONAS[feat.next].name, strength(t, feat.next).replace('≈ ', '')) : f.all]
    : [feat.from ? <Emblem key="a" tier={feat.from} relief className={art} /> : null, <Emblem key="b" tier={feat.to} relief className={art} />, f.tier(t.compete.tier[feat.to]!), f.rating(feat.value, t.time[feat.ladder].toLowerCase())];
  return (
    <dialog ref={ref} aria-label={title} onClose={onDone} onClick={() => ref.current?.close()} className="feat stage fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none">
      <div className="mx-auto flex h-full max-w-lg flex-col items-center justify-center gap-10 px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-10 text-center">
        <div className="feat-art relative my-auto aspect-square w-[min(78vw,44dvh)]">{before}<span className="feat-turn absolute inset-0 block">{after}</span></div>
        <div className="feat-text grid gap-3"><p className="headline text-[2.75rem] min-[900px]:text-[3.5rem]">{title}</p><p className="text-ink-2">{note}</p></div>
        <Button variant="primary" size="xl" className="feat-text w-full" autoFocus>{f.go}</Button>
      </div>
    </dialog>
  );
}
