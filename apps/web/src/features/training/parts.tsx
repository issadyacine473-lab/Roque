'use client';

import type { Color, Position } from '@roque/chess-core';
import { ArrowLeft, Check, Eye, Lightbulb, X } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button, IconButton } from '@/components/ui/Button';
import { GameLayout } from '@/features/game/GameLayout';
import { PlayBoard } from '@/features/game/PlayBoard';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import type { Text } from './content/lessons';
import type { useSolver } from './useSolver';

export type Solver = ReturnType<typeof useSolver>;
export const useText = () => { const locale = useLocale(); return (text: Text) => text[locale === 'fr' ? 0 : 1]; };

/** Board, a title above it, one status line under it, everything else in the panel. */
export function ExerciseLayout({ title, back, aside, board, status, panel }: { title: string; back: string; aside?: ReactNode; board: ReactNode; status: ReactNode; panel: ReactNode }) {
  const t = useT();
  return (
    <GameLayout
      fit
      top={<div className="flex h-12 items-center gap-1 px-2 min-[900px]:px-0"><Link href={back} aria-label={t.common.back} className="grid size-10 place-items-center rounded-full text-ink transition-colors duration-100 hover:bg-hover min-[900px]:-ml-2"><ArrowLeft size={21} strokeWidth={2} /></Link><h1 className="min-w-0 flex-1 truncate text-section">{title}</h1>{aside}</div>}
      board={board}
      bottom={<div className="flex min-h-12 items-center px-4 max-[899px]:py-2 min-[900px]:px-0" aria-live="polite">{status}</div>}
      bar={<div className="grid gap-5 p-4">{panel}</div>}
      side={<div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pt-1 scroll-slim max-[899px]:hidden">{panel}</div>}
    />
  );
}

export function SolverBoard({ solver, label }: { solver: Solver; label?: string }) {
  if (!solver.position) return <div className="skeleton aspect-square w-full" aria-busy="true" />;
  return <PlayBoard position={solver.position} orientation={solver.you} movable={solver.phase === 'think' ? solver.you : null} onMove={solver.play} lastMove={solver.last} shapes={solver.shapes} drawable key={label} />;
}

/** Filled once learned, an empty ring until then. */
export function Done({ done }: { done?: boolean }) {
  const t = useT();
  return <span className={cx('grid size-7 shrink-0 place-items-center rounded-full', done ? 'bg-emerald text-emerald-ink' : 'border-2 border-line-strong')}>{done && <Check size={16} strokeWidth={2.6} role="img" aria-label={t.training.step.done} />}</span>;
}

export function TurnMark({ color }: { color: Color }) {
  return <span aria-hidden="true" className={cx('inline-block size-4 shrink-0 rounded-full border-2', color === 'w' ? 'border-line-strong bg-[#fbfbfb]' : 'border-line-strong bg-[#17191a]')} />;
}

/** What to do, or what just happened, and the one next action. */
export function SolverStatus({ solver, prompt, onNext, children }: { solver: Solver; prompt?: string; onNext?: () => void; children?: ReactNode }) {
  const t = useT();
  const { phase, failed, finished, you, step } = solver;
  const color = phase === 'solved' ? 'text-emerald' : phase === 'wrong' ? 'text-danger' : 'text-ink';
  const text = phase === 'solved' ? (failed ? t.training.solvedLate : t.training.solved) : phase === 'shown' ? t.training.solution : phase === 'wrong' ? t.training.wrong : phase === 'judge' ? t.training.judging : step > 0 ? t.training.keepGoing : (prompt ?? t.training.find);
  return (
    <>
      <span className={cx('flex min-w-0 flex-1 items-center gap-2.5 text-body', color)}>
        {phase === 'solved' ? <Check size={20} strokeWidth={2.4} /> : phase === 'wrong' ? <X size={20} strokeWidth={2.4} /> : <TurnMark color={you} />}
        <span className="grid min-w-0"><span className="font-semibold">{text}</span>{phase === 'think' && step === 0 && <span className="text-small text-ink-2">{t.training.turn[you]}</span>}</span>
      </span>
      {finished ? children ?? (onNext && <Button variant="primary" onClick={onNext} autoFocus>{t.training.next}</Button>) : (
        <span className="flex gap-0.5">
          <IconButton label={solver.hintLevel ? t.training.hintMore : t.training.hint} disabled={phase !== 'think'} onClick={solver.hint}><Lightbulb size={20} strokeWidth={1.9} /></IconButton>
          <IconButton label={t.training.show} side="end" disabled={phase !== 'think'} onClick={solver.reveal}><Eye size={20} strokeWidth={1.9} /></IconButton>
        </span>
      )}
    </>
  );
}

/** Results of the current session, one mark per exercise. */
export function Marks({ results }: { results: boolean[] }) {
  const t = useT();
  if (!results.length) return null;
  return (
    <div>
      <p className="mb-2 flex justify-between text-small text-ink-3"><span>{t.training.session}</span><span className="tabular font-mono">{results.filter(Boolean).length}/{results.length}</span></p>
      <div className="flex flex-wrap gap-1" aria-hidden="true">{results.slice(-60).map((ok, i) => <span key={i} className={cx('h-5 w-2 rounded-full', ok ? 'bg-emerald' : 'bg-line-strong')} />)}</div>
    </div>
  );
}

export const fenLink = (position: Position | null) => `/analysis?fen=${encodeURIComponent(position?.toFen() ?? '')}`;
