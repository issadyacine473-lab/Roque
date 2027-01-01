'use client';

import { parseSquare, parseUci, Position, toUci, type Move } from '@roque/chess-core';
import type { Shape } from '@roque/ui/board';
import { Check } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Page, Section } from '@/components/ui/Page';
import { PlayBoard } from '@/features/game/PlayBoard';
import { useT } from '@/i18n';
import { play as playSound, playMove } from '@/lib/sound';
import { progress, recordAttempt } from '@/lib/training';
import { useStored } from '@/lib/useStored';
import { LESSONS, type Lesson } from './content/lessons';
import { ExerciseLayout, useText } from './parts';

export function Lessons() {
  const id = useSearchParams().get('id');
  const lesson = LESSONS.find((l) => l.id === id);
  return lesson ? <Player key={lesson.id} lesson={lesson} /> : <List />;
}

function List() {
  const t = useT();
  const text = useText();
  const stats = useStored(progress);
  return (
    <Page title={t.training.learn} lead={t.training.learnNote}>
      <div className="grid gap-8">{(['base', 'tactics', 'strategy'] as const).map((branch) => (
        <Section key={branch} title={t.training.branches[branch]}>
          <div className="grid gap-0.5">{LESSONS.filter((l) => l.branch === branch).map((l) => (
            <Link key={l.id} href={`/training/learn?id=${l.id}`} className="flex min-h-12 items-center gap-4 rounded-md px-3 py-2.5 text-body transition-colors duration-100 hover:bg-raised">
              <span className="flex-1 font-medium text-ink">{text(l.title)}</span>
              <span className="grid w-5 place-items-center text-emerald">{stats?.solved.has(`lesson:${l.id}`) && <Check size={16} strokeWidth={2} aria-label={t.training.step.done} />}</span>
            </Link>
          ))}</div>
        </Section>
      ))}</div>
    </Page>
  );
}

function Player({ lesson }: { lesson: Lesson }) {
  const t = useT();
  const text = useText();
  const [index, setIndex] = useState(0);
  const [state, setState] = useState<'ask' | 'wrong' | 'done'>('ask');
  const [last, setLast] = useState<Move | null>(null);
  const [finished, setFinished] = useState(false);
  const step = lesson.steps[index]!;
  const start = useMemo(() => Position.fromFen(step.fen), [step]);
  const [position, setPosition] = useState(start);
  useEffect(() => { setPosition(start); setLast(null); setState('ask'); }, [start]);
  useEffect(() => { if (state !== 'wrong') return; const id = setTimeout(() => { setPosition(start); setLast(null); setState('ask'); }, 750); return () => clearTimeout(id); }, [state, start]);

  const onMove = (move: Move) => {
    const after = start.play(move);
    const ok = step.play!.includes(toUci(move)) || (after.isCheckmate() && step.play!.some((uci) => start.play(parseUci(start, uci)!).isCheckmate()));
    playMove({ capture: start.isCapture(move), castle: move.castle !== undefined, check: after.inCheck(), promotion: move.promotion !== undefined });
    setPosition(after); setLast(move); setState(ok ? 'done' : 'wrong');
    if (!ok) playSound('error');
  };
  const ready = !step.play || state === 'done';
  const proceed = () => {
    if (index + 1 < lesson.steps.length) { setIndex(index + 1); return; }
    setFinished(true); playSound('success');
    void recordAttempt({ kind: 'lesson', ref: lesson.id, solved: true, seconds: 0 });
  };
  const shapes: Shape[] = state === 'done' ? [] : (step.marks ?? []).map((m) => (m.length === 4 ? { from: parseSquare(m.slice(0, 2))!, to: parseSquare(m.slice(2))! } : { from: parseSquare(m)! }));
  const next = LESSONS[LESSONS.indexOf(lesson) + 1];
  return (
    <ExerciseLayout
      title={text(lesson.title)} back="/training/learn"
      aside={<span className="tabular pr-2 font-mono text-small text-ink-3">{t.training.steps(index + 1, lesson.steps.length)}</span>}
      board={<PlayBoard key={index} position={position} orientation={start.turn === 'b' && step.play ? 'b' : 'w'} movable={step.play && state === 'ask' ? start.turn : null} onMove={onMove} lastMove={last} shapes={shapes} />}
      status={finished ? <><span className="flex flex-1 items-center gap-2.5 text-body text-emerald"><Check size={17} strokeWidth={2} />{t.training.lessonDone}</span>{next ? <ButtonLink variant="primary" href={`/training/learn?id=${next.id}`}>{t.training.lessonNext}</ButtonLink> : <ButtonLink variant="primary" href="/training">{t.training.title}</ButtonLink>}</>
        : <><span className={`flex-1 text-body ${state === 'wrong' ? 'text-danger' : state === 'done' ? 'text-emerald' : 'text-ink-2'}`}>{state === 'wrong' ? t.training.wrong : state === 'done' ? t.training.solved : step.play ? t.training.turn[start.turn] : ''}</span>{ready && <Button variant="primary" onClick={proceed} autoFocus>{t.training.proceed}</Button>}</>}
      panel={<><p className="text-[15px] leading-relaxed">{text(step.text)}</p>{state === 'done' && step.after && <p className="border-t border-line pt-4 text-[15px] leading-relaxed text-ink-2">{text(step.after)}</p>}</>}
    />
  );
}
