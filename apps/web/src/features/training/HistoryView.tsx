'use client';

import { Game, parseSan, toUci, type Move } from '@roque/chess-core';
import { Check } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Page } from '@/components/ui/Page';
import { HistoryNav } from '@/features/game/HistoryNav';
import { PlayBoard } from '@/features/game/PlayBoard';
import { useHistoryKeys } from '@/features/game/useHistoryKeys';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { localSan } from '@/lib/san';
import { play as playSound, playMove } from '@/lib/sound';
import { progress, recordAttempt } from '@/lib/training';
import { useStored } from '@/lib/useStored';
import { CLASSICS, type Classic } from './content/history';
import { ExerciseLayout, TurnMark, useText } from './parts';

export function HistoryGames() {
  const id = useSearchParams().get('id');
  const classic = CLASSICS.find((c) => c.id === id);
  return classic ? <Reenact key={classic.id} classic={classic} /> : <List />;
}

function List() {
  const t = useT();
  const text = useText();
  const stats = useStored(progress);
  return (
    <Page title={t.training.history} lead={t.training.historyNote}>
      <div className="grid gap-1 rounded-xl bg-surface p-2">
        {[...CLASSICS].sort((a, b) => a.year - b.year).map((c) => (
          <Link key={c.id} href={`/training/history?id=${c.id}`} className="grid grid-cols-[3.5rem_1fr_auto] items-baseline gap-x-4 rounded-md px-3 py-3.5 transition-colors duration-100 hover:bg-raised">
            <span className="tabular font-mono text-small text-ink-3">{c.year}</span>
            <span className="min-w-0"><span className="block font-serif text-[1.375rem] leading-7 text-ink">{text(c.title)}</span><span className="block truncate text-small text-ink-2">{c.white}, {c.black}</span></span>
            <span className="flex items-center gap-3 text-small text-ink-3">{t.training.moments(c.moments.length)}{stats?.solved.has(`history:${c.id}`) && <Check size={16} strokeWidth={2} className="text-emerald" aria-label={t.training.step.done} />}</span>
          </Link>
        ))}
      </div>
    </Page>
  );
}

function Reenact({ classic }: { classic: Classic }) {
  const t = useT();
  const text = useText();
  const locale = useLocale();
  const game = useMemo(() => { const g = new Game(); for (const san of classic.moves.split(' ')) g.play(parseSan(g.position, san)!); return g; }, [classic]);
  const [ply, setPly] = useState(0);
  const [view, setView] = useState<number | null>(null);
  const [stage, setStage] = useState<'story' | 'rolling' | 'guess' | 'wrong' | 'told' | 'end'>('story');
  const [misses, setMisses] = useState(0);
  const [found, setFound] = useState<boolean[]>([]);
  const moment = classic.moments[found.length];
  const cue = useCallback((to: number) => { const { move } = game.history[to - 1]!; playMove({ capture: game.positionAt(to - 1).isCapture(move), castle: move.castle !== undefined, check: game.positionAt(to).inCheck(), promotion: false }); }, [game]);
  const stop = stage === 'rolling' ? (moment ? moment.ply - 1 : game.ply) : ply;
  useEffect(() => {
    if (stage !== 'rolling') return;
    if (ply >= stop) { setStage(moment ? 'guess' : 'end'); if (!moment) { playSound('end'); void recordAttempt({ kind: 'history', ref: classic.id, solved: true, seconds: 0 }); } return; }
    const id = setTimeout(() => { cue(ply + 1); setPly(ply + 1); }, stop - ply > 8 ? 190 : 480);
    return () => clearTimeout(id);
  }, [stage, ply, stop, moment, classic, cue]);
  useEffect(() => { if (stage !== 'wrong') return; const id = setTimeout(() => setStage('guess'), 800); return () => clearTimeout(id); }, [stage]);

  const tell = (ok: boolean) => { cue(moment!.ply); setPly(moment!.ply); setFound([...found, ok]); setMisses(0); setStage('told'); };
  const onMove = (move: Move) => { if (toUci(move) === game.history[moment!.ply - 1]!.uci) tell(misses === 0); else { playSound('error'); setMisses((m) => m + 1); setStage('wrong'); } };
  const at = view ?? ply;
  const go = useCallback((n: number) => setView(Math.max(0, Math.min(game.ply, n))), [game]);
  useHistoryKeys({ ply: at, last: stage === 'end' ? game.ply : 0, go: stage === 'end' ? go : () => undefined, flip: () => undefined });
  const told = stage === 'told' ? classic.moments[found.length - 1]! : null;
  const target = stage === 'guess' && misses >= 2 ? [{ from: game.history[moment!.ply - 1]!.move.from }] : [];
  return (
    <ExerciseLayout
      title={text(classic.title)} back="/training/history"
      board={<PlayBoard position={game.positionAt(at)} orientation={classic.side} movable={stage === 'guess' ? classic.side : null} onMove={onMove} lastMove={at ? game.history[at - 1]!.move : null} shapes={target} />}
      status={
        stage === 'story' ? <><span className="flex-1" /><Button variant="primary" onClick={() => setStage('rolling')}>{t.training.start}</Button></>
          : stage === 'guess' ? <><span className="flex flex-1 items-center gap-2.5 text-body"><TurnMark color={classic.side} />{t.training.guess}</span><Button variant="quiet" onClick={() => tell(false)}>{t.training.show}</Button></>
            : stage === 'wrong' ? <span className="text-body text-danger">{t.training.wrong}</span>
              : stage === 'told' ? <><span className={cx('flex-1 text-body', found.at(-1) ? 'text-emerald' : 'text-ink')}>{t.training.actual(localSan(told!.san, locale))}</span><Button variant="primary" autoFocus onClick={() => setStage('rolling')}>{t.training.proceed}</Button></>
                : stage === 'end' ? <><span className="flex-1 text-body">{t.training.storyEnd}. {classic.result}</span><HistoryNav ply={at} last={game.ply} go={go} /></> : <span className="text-body text-ink-3">{Math.ceil(ply / 2) || ''}</span>
      }
      panel={<>
        <div><p className="text-body">{classic.white}</p><p className="text-body">{classic.black}</p><p className="mt-1 text-small text-ink-3">{text(classic.place)}, {classic.year}</p></div>
        <p className="font-serif text-[1.1875rem] leading-[1.45] text-ink-2">{told ? text(told.note) : text(classic.story)}</p>
        {stage === 'guess' && <p className="text-small text-ink-3">{t.training.guessHint}</p>}
        {found.length > 0 && <div className="flex gap-1" role="img" aria-label={t.training.found(found.filter(Boolean).length, classic.moments.length)}>{classic.moments.map((m, i) => <span key={m.ply} className={cx('h-1 flex-1 rounded-full', i < found.length ? (found[i] ? 'bg-emerald' : 'bg-ink-3') : 'bg-line')} />)}</div>}
        {stage === 'end' && <div className="grid justify-items-start gap-3"><p className="text-body">{t.training.found(found.filter(Boolean).length, classic.moments.length)}</p><ButtonLink size="sm" href={`/analysis?classic=${classic.id}`}>{t.training.replay}</ButtonLink></div>}
      </>}
    />
  );
}
