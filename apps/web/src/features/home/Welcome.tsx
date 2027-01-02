'use client';

import type { PieceType } from '@roque/chess-core';
import { PERSONA_ORDER, PERSONAS, type PersonaId } from '@roque/chess-engine';
import { PieceGlyph } from '@roque/ui/pieces';
import { Portrait } from '@roque/ui/portraits';
import { inkVars } from '@roque/ui/themes';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { startTransition, useEffect, useRef, useState, ViewTransition, type CSSProperties } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { Knight } from '@/components/ui/Knight';
import { AVATAR_PIECES } from '@/components/ui/PlayerAvatar';
import { BigPiece, Stage } from '@/components/ui/Stage';
import { strength } from '@/features/play/strength';
import { useStart } from '@/features/play/useStart';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { remember } from '@/lib/known';
import { useSettings } from '@/stores/settings';

/** Where each answer leads. Beginners play without a clock, so that hints and takebacks are there. */
const LEVELS: { id: string; foe: PersonaId; control: string | null }[] = [
  { id: 'new', foe: 'arthur', control: null }, { id: 'rules', foe: 'arthur', control: null }, { id: 'often', foe: 'noa', control: '10+0' }, { id: 'club', foe: 'elena', control: '10+0' },
];
const INK = inkVars() as CSSProperties;

/** The first visit: your level, your first opponent, your name. Then you play. */
export function Welcome() {
  const t = useT(), w = t.welcome, start = useStart(), { set } = useSettings();
  const [step, setStep] = useState(0), [level, setLevel] = useState(LEVELS[1]!), [foe, setFoe] = useState<PersonaId>('arthur');
  const [name, setName] = useState(''), [piece, setPiece] = useState<PieceType>('n');
  const title = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  useEffect(() => { if (moved.current) title.current?.focus({ preventScroll: true }); }, [step]);
  const go = (to: number) => { moved.current = true; startTransition(() => setStep(to)); };
  const rank = PERSONA_ORDER.indexOf(foe);
  const begin = () => {
    set({ name: name.trim(), avatar: `${piece}.w.salmon`, opponent: foe, color: 'white', ...(level.control && { control: level.control }) });
    remember();
    start({ persona: foe, control: level.control });
  };
  const heading = [w.level, w.foe, w.you][step]!;
  return (
    <div className="welcome mx-auto flex min-h-dvh max-w-[1180px] flex-col px-4 pb-[calc(20px+env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)] min-[900px]:px-10">
      <header className="flex h-16 items-center gap-4 min-[900px]:h-24">
        <button type="button" aria-label={w.back} onClick={() => go(step - 1)} className={cx('-ml-2 grid size-11 place-items-center rounded-full active:bg-hover', step === 0 && 'invisible')}><ChevronLeft size={26} strokeWidth={2.2} /></button>
        <div role="img" aria-label={w.step(step + 1)} className="mx-auto flex w-32 gap-1.5">{[0, 1, 2].map((i) => <span key={i} className={cx('h-1.5 flex-1 rounded-full transition-colors duration-200', i <= step ? 'bg-accent' : 'bg-hover')} />)}</div>
        <Link href="/home" onClick={remember} className="rounded-sm py-2 font-medium text-ink-2 hover:text-ink">{w.skip}</Link>
      </header>
      <ViewTransition key={step} enter="page" exit="page" default="none">
        <div className="grid flex-1 grid-rows-[minmax(190px,1fr)_auto] gap-6 min-[900px]:max-h-[560px] min-[900px]:grid-cols-2 min-[900px]:grid-rows-1 min-[900px]:items-center min-[900px]:gap-12">
          <Stage className="rounded-xl min-[900px]:h-full">
            {step === 0 ? <Knight className="absolute bottom-[8%] right-[3%] h-[min(84%,320px)] min-[900px]:h-[80%]" />
              : step === 1 ? <Portrait key={foe} id={foe} size="100%" bare relief className="rise absolute -bottom-[6%] right-[-2%] !h-[min(88%,300px)] !w-auto min-[900px]:!h-[86%]" />
              : <BigPiece key={piece} type={piece} className="rise -bottom-[4%] right-[1%] h-[min(84%,300px)] min-[900px]:h-[84%]" />}
            {step === 1 && <div className="relative p-5 min-[900px]:p-8" aria-live="polite"><p className="headline text-[2.25rem] min-[900px]:text-[3.25rem]">{PERSONAS[foe].name}</p><p className="mt-1 text-ink-2">{t.personas[foe].style}, {strength(t, foe).replace('≈ ', '')}</p></div>}
            {step === 2 && <p className="headline relative max-w-[8ch] break-words p-5 text-[2.25rem] min-[900px]:p-8 min-[900px]:text-[3.25rem]">{name.trim() || t.common.you}</p>}
          </Stage>
          <div className="grid gap-5 min-[900px]:gap-7">
            <h1 ref={title} tabIndex={-1} className="headline text-[2.25rem] outline-none min-[900px]:text-display">{heading}</h1>
            {step === 0 && (
              <ul className="grid gap-2">
                {LEVELS.map((l) => { const [label, note] = w.levels[l.id]!; return (
                  <li key={l.id}><button type="button" onClick={() => { setLevel(l); setFoe(l.foe); go(1); }} className="tile press flex min-h-16 w-full items-center gap-3 rounded-lg px-5 py-3 text-left"><span className="grid flex-1"><span className="font-semibold">{label}</span><span className="text-small text-ink-2">{note}</span></span><ChevronRight size={20} className="text-ink-3" aria-hidden="true" /></button></li>); })}
              </ul>
            )}
            {step === 1 && (
              <>
                <p className="max-w-prose text-[1.0625rem] leading-7 text-ink-2">{t.personas[foe].text}</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="secondary" size="bar" disabled={rank === 0} onClick={() => setFoe(PERSONA_ORDER[rank - 1]!)}>{w.easier}</Button>
                  <Button variant="secondary" size="bar" disabled={rank === PERSONA_ORDER.length - 1} onClick={() => setFoe(PERSONA_ORDER[rank + 1]!)}>{w.harder}</Button>
                </div>
                <Button variant="primary" size="xl" onClick={() => go(2)}>{w.pick(PERSONAS[foe].name)}</Button>
              </>
            )}
            {step === 2 && (
              <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); begin(); }}>
                <Field label={w.name} hint={w.nameHint}>{({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} value={name} maxLength={24} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />}</Field>
                <div role="radiogroup" aria-label={w.piece} className="grid grid-cols-6 gap-2">
                  {AVATAR_PIECES.map((type) => <label key={type} data-on={piece === type} className="tile relative grid aspect-square cursor-pointer place-items-center rounded-md has-focus-visible:outline-2 has-focus-visible:outline-ink" style={INK}><input type="radio" name="piece" className="absolute inset-0 cursor-pointer opacity-0" checked={piece === type} onChange={() => setPiece(type)} aria-label={t.board.pieces[type]} /><span className="size-[72%]"><PieceGlyph color="w" type={type} /></span></label>)}
                </div>
                <Button variant="primary" size="xl" type="submit">{w.go}</Button>
                {level.id === 'new' && <Link href="/training/learn" onClick={remember} className="mx-auto rounded-sm py-1 font-medium text-ink-2 underline decoration-line-strong underline-offset-[6px] hover:text-ink">{w.learn}</Link>}
              </form>
            )}
          </div>
        </div>
      </ViewTransition>
    </div>
  );
}
