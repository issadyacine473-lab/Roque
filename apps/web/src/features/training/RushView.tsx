'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { useT } from '@/i18n';
import { Stage } from '@/components/ui/Stage';
import { cx } from '@/lib/cx';
import { pickPuzzle, type Puzzle } from '@/lib/puzzles';
import { play as playSound } from '@/lib/sound';
import { formatClock } from '@/lib/time';
import { progress, recordRush, scorePuzzle } from '@/lib/training';
import { useStored } from '@/lib/useStored';
import { ExerciseLayout, SolverBoard, TurnMark } from './parts';
import { useSolver } from './useSolver';

type Mode = '3' | '5' | 'survival';
const LIVES = 3;
/** Starts easy, climbs about forty points per puzzle. */
const targetFor = (n: number) => 650 + n * 42;

/** Before the clock starts there is nothing to solve yet, only the promise of speed. */
const BOLT = 'M58 8 20 55h23l-7 34 41-50H53Z';
/** A bolt as an object, lit like the knight of the home page. */
const Poster = () => (
  <Stage className="aspect-square min-[900px]:rounded-lg">
    <svg viewBox="0 0 96 96" aria-hidden="true" className="absolute -right-[12%] top-[4%] h-[104%]">
      <defs>
        <linearGradient id="bolt-body" x1="72" y1="10" x2="30" y2="84" gradientUnits="userSpaceOnUse"><stop stopColor="#ffffff" /><stop offset="0.45" stopColor="#ececf0" /><stop offset="0.78" stopColor="#a6a6af" /><stop offset="1" stopColor="#62626b" /></linearGradient>
        <linearGradient id="bolt-fold" x1="56" y1="12" x2="24" y2="58" gradientUnits="userSpaceOnUse"><stop stopColor="#000" stopOpacity="0.1" /><stop offset="1" stopColor="#000" stopOpacity="0.5" /></linearGradient>
        <linearGradient id="bolt-edge" x1="74" y1="10" x2="30" y2="86" gradientUnits="userSpaceOnUse"><stop stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0.4" /></linearGradient>
        <clipPath id="bolt"><path d={BOLT} /></clipPath>
      </defs>
      <path d={BOLT} fill="url(#bolt-body)" />
      <g clipPath="url(#bolt)"><path d="M58 8 53 39 20 55Z" fill="url(#bolt-fold)" /><path d="m43 55-7 34 15-25Z" fill="#000" fillOpacity="0.38" /><path d={BOLT} fill="none" stroke="url(#bolt-edge)" strokeWidth="1" /></g>
    </svg>
  </Stage>
);

export function RushView() {
  const t = useT();
  const asked = useSearchParams().get('mode');
  const [mode, setMode] = useState<Mode>(asked === '5' || asked === 'survival' ? asked : '3');
  const [phase, setPhase] = useState<'ready' | 'running' | 'over'>('ready');
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [results, setResults] = useState<{ puzzle: Puzzle; ok: boolean }[]>([]);
  const [ends, setEnds] = useState(0);
  const [now, setNow] = useState(0);
  const [record, setRecord] = useState(false);
  const [failed, setFailed] = useState(false);
  const seen = useRef(new Set<string>());
  const stats = useStored(progress);
  const score = results.filter((r) => r.ok).length;
  const lost = results.length - score;

  const next = useCallback(async (n: number) => { try { setPuzzle(await pickPuzzle({ rating: targetFor(n), seen: seen.current })); } catch { setFailed(true); setPhase('ready'); } }, []);
  const begin = () => { seen.current = new Set(); setFailed(false); setResults([]); setRecord(false); setEnds(Date.now() + Number(mode) * 60_000); setNow(Date.now()); setPhase('running'); playSound('start'); void next(0); };
  const finish = useCallback((final: number) => { setPhase('over'); setPuzzle(null); playSound('end'); void recordRush(mode, final).then(setRecord); }, [mode]);

  const solver = useSolver(phase === 'running' ? puzzle : null, (ok) => {
    const at = puzzle!;
    seen.current.add(at.id);
    void scorePuzzle(at, ok, 0, 'rush', false);
    const all = [...results, { puzzle: at, ok }];
    setResults(all);
    const won = all.filter((r) => r.ok).length;
    if (all.length - won >= LIVES) finish(won);
    else setTimeout(() => void next(all.length), ok ? 260 : 120);
  });
  useEffect(() => {
    if (phase !== 'running' || mode === 'survival') return;
    const id = setInterval(() => { const at = Date.now(); setNow(at); if (at >= ends) finish(results.filter((r) => r.ok).length); }, 100);
    return () => clearInterval(id);
  }, [phase, mode, ends, results, finish]);

  const left = ends - now;
  return (
    <ExerciseLayout
      title={t.training.rush} back="/training" board={phase === 'ready' ? <Poster /> : <SolverBoard solver={solver} />}
      aside={phase === 'running' && mode !== 'survival' ? <span className={cx('tabular pr-2 text-page font-bold', left < 20_000 ? 'text-warn' : 'text-ink')} role="timer">{formatClock(left)}</span> : undefined}
      status={failed ? <p role="alert" className="text-body text-danger">{t.training.loadFailed}</p> : phase === 'running' ? <span className="flex items-center gap-2.5 text-body"><TurnMark color={solver.you} />{t.training.turn[solver.you]}</span> : phase === 'over' ? <p className="text-body">{t.training.rushOver}</p> : <p className="text-body text-ink-2">{t.training.rushNote}</p>}
      panel={
        <>
          {phase === 'running' ? (
            <>
              <div><p className="text-small text-ink-3">{t.training.score}</p><p className="figure text-[5rem]">{score}</p></div>
              <p className="text-body text-ink-2">{t.training.attemptsLeft(LIVES - lost)}</p>
              <div><Button size="sm" variant="quiet" onClick={() => finish(score)} className="-ml-3">{t.analysis.stop}</Button></div>
            </>
          ) : (
            <>
              {phase === 'over' && <div><p className="text-small text-ink-3">{t.training.score}</p><p className="flex items-baseline gap-3"><span className="figure text-[5rem]">{score}</span>{record && <span className="font-semibold text-apricot-text">{t.training.newBest}</span>}</p></div>}
              <Segmented label={t.training.rush} value={mode} onChange={setMode} options={(['3', '5', 'survival'] as const).map((value) => ({ value, label: value === 'survival' ? '∞' : `${value} min`, title: t.training.rushModes[value] }))} />
              <p className="text-small text-ink-3">{t.training.rushRule} {stats?.best[mode] ? `${t.training.best} : ${stats.best[mode]}.` : ''}</p>
              <div className="grid"><Button variant="primary" size="lg" onClick={begin}>{phase === 'over' ? t.training.again : t.training.start}</Button></div>
            </>
          )}
          {phase === 'over' && lost > 0 && (
            <div><h2 className="mb-1 text-body font-medium">{t.training.missed}</h2><ul>{results.filter((r) => !r.ok).map(({ puzzle: p }) => <li key={p.id} className="flex items-center justify-between py-1.5 text-body"><span>{p.themes.filter((x) => t.puzzleThemes[x] && !['short', 'long', 'veryLong', 'opening', 'middlegame', 'endgame'].includes(x)).slice(0, 2).map((x) => t.puzzleThemes[x]).join(', ') || p.id}<span className="tabular ml-2 font-mono text-small text-ink-3">{p.rating}</span></span><ButtonLink size="sm" variant="quiet" href="/training/review">{t.training.review}</ButtonLink></li>)}</ul></div>
          )}
        </>
      }
    />
  );
}
