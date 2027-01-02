'use client';

import { isProvisional } from '@roque/ratings';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Select, Switch } from '@/components/ui/Field';
import { useT } from '@/i18n';
import { dailyPuzzle, dayKey, pickPuzzle, puzzleIndex, type Puzzle } from '@/lib/puzzles';
import { progress, scorePuzzle, tacticRating } from '@/lib/training';
import { useStored } from '@/lib/useStored';
import { ExerciseLayout, fenLink, Marks, SolverBoard, SolverStatus } from './parts';
import { useSolver } from './useSolver';
import { database } from '@/lib/storage';

/** What the puzzle was about: shown only once it is over, since naming the theme gives the answer away. */
function PuzzleFacts({ puzzle, children }: { puzzle: Puzzle; children?: React.ReactNode }) {
  const t = useT();
  return (
    <dl className="grid gap-2 rounded-lg bg-raised p-4 text-body">
      <div className="flex justify-between"><dt className="text-ink-2">{t.training.difficulty}</dt><dd className="tabular font-semibold">{puzzle.rating}</dd></div>
        <div className="flex justify-between gap-6"><dt className="text-ink-2">{t.training.theme}</dt><dd className="text-right">{puzzle.themes.filter((x) => t.puzzleThemes[x] && !['short', 'long', 'veryLong', 'opening', 'middlegame', 'endgame'].includes(x)).slice(0, 4).map((x) => t.puzzleThemes[x]).join(', ') || '–'}</dd></div>
      <div className="flex justify-between"><dt className="text-ink-2">{t.training.source}</dt><dd className="text-small text-ink-2">{puzzle.id}</dd></div>
      {children}
    </dl>
  );
}

export function TacticsView() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const theme = params.get('theme');
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [state, setState] = useState<'ok' | 'empty' | 'failed'>('ok');
  const [results, setResults] = useState<boolean[]>([]);
  const [delta, setDelta] = useState<number | null>(null);
  const [rated, setRated] = useState(true);
  const seen = useRef<Set<string> | null>(null);
  const since = useRef(0);
  const rating = useStored(tacticRating);
  const index = useStored(puzzleIndex);

  const load = useCallback(async () => {
    setDelta(null);
    try {
      seen.current ??= (await progress()).seen;
      const next = await pickPuzzle({ rating: (await tacticRating()).rating, theme, seen: seen.current });
      since.current = Date.now();
      setState(next ? 'ok' : 'empty');
      setPuzzle(next);
    } catch { setState('failed'); }
  }, [theme]);
  useEffect(() => { void load(); }, [load]);

  const solver = useSolver(puzzle, (solved, helped) => {
    if (!puzzle) return;
    seen.current?.add(puzzle.id);
    setResults((r) => [...r, solved]);
    void scorePuzzle(puzzle, solved, Math.round((Date.now() - since.current) / 1000), 'tactic', rated && !helped).then(({ before, after }) => { if (!helped) setDelta(Math.round(after) - Math.round(before)); });
  });
  const themes = useMemo(() => (index?.themes ?? []).filter((x) => t.puzzleThemes[x]).sort((a, b) => t.puzzleThemes[a]!.localeCompare(t.puzzleThemes[b]!)), [index, t]);

  return (
    <ExerciseLayout
      title={theme ? (t.puzzleThemes[theme] ?? t.training.tactics) : t.training.tactics} back="/training"
      board={<SolverBoard solver={solver} />}
      status={state === 'failed' ? <><p role="alert" className="flex-1 text-body text-danger">{t.training.loadFailed}</p><Button onClick={() => void load()}>{t.common.retry}</Button></> : state === 'empty' ? <p className="text-body text-ink-2">{t.training.none}</p> : <SolverStatus solver={solver} onNext={() => void load()} />}
      panel={
        <>
          <div title={t.training.strengthHint}>
            <p className="text-small text-ink-2">{t.training.strength}</p>
            <p className="flex items-baseline gap-2"><span className="figure text-[3.5rem]">{rating ? Math.round(rating.rating) : '–'}</span>{delta !== null && rated && <span className={`tabular text-section font-semibold ${delta >= 0 ? 'text-accent' : 'text-danger'}`}>{t.training.delta(delta)}</span>}</p>
            {rating && isProvisional(rating) && <p className="mt-2 text-small text-ink-2">{t.training.provisional}</p>}
          </div>
          <label className="grid gap-1.5 text-small text-ink-2">{t.training.theme}
            <Select value={theme ?? ''} className="w-full [&>select]:w-full" onChange={(e) => router.replace(e.target.value ? `/training/tactics?theme=${e.target.value}` : '/training/tactics', { scroll: false })}>
              <option value="">{t.training.allThemes}</option>{themes.map((x) => <option key={x} value={x}>{t.puzzleThemes[x]}</option>)}
            </Select>
          </label>
          <Switch label={t.training.rated} checked={rated} onChange={setRated} disabled={results.length > 0 && !solver.finished} />
          <Marks results={results} />
          {puzzle && solver.finished && <PuzzleFacts puzzle={puzzle} />}
          {solver.finished && <div><ButtonLink size="sm" href={fenLink(solver.position)}>{t.training.analyse}</ButtonLink></div>}
        </>
      }
    />
  );
}

export function DailyView() {
  const t = useT();
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [failed, setFailed] = useState(false);
  const since = useRef(Date.now());
  const done = useStored(async () => (await (await database()).getAll('attempts')).find((a) => a.kind === 'daily' && a.ref === dayKey()));
  const load = useCallback(() => { setFailed(false); void dailyPuzzle().then((p) => { since.current = Date.now(); setPuzzle(p); }, () => setFailed(true)); }, []);
  useEffect(load, [load]);
  const solver = useSolver(puzzle, (solved) => { void recordDaily(puzzle!, solved, Math.round((Date.now() - since.current) / 1000)); });
  return (
    <ExerciseLayout
      title={t.training.daily} back="/training" board={<SolverBoard solver={solver} />}
      status={failed ? <><p role="alert" className="flex-1 text-body text-danger">{t.training.loadFailed}</p><Button onClick={load}>{t.common.retry}</Button></> : <SolverStatus solver={solver}><ButtonLink href="/training/tactics" variant="primary">{t.training.tactics}</ButtonLink></SolverStatus>}
      panel={<>
        <p className="text-[1.0625rem] leading-7 text-ink-2">{done && !solver.finished ? (done.solved ? t.training.dailyDone : t.training.dailyMissed) : t.training.dailyNote}</p>
        {puzzle && solver.finished && <PuzzleFacts puzzle={puzzle} />}
        {solver.finished && <div className="flex gap-2"><Button size="sm" onClick={solver.again}>{t.training.again}</Button><ButtonLink size="sm" href={fenLink(solver.position)}>{t.training.analyse}</ButtonLink></div>}
      </>}
    />
  );
}
/** Only the first answer of the day counts. */
export async function recordDaily(puzzle: Puzzle, solved: boolean, seconds: number): Promise<void> {
  const db = await database();
  if ((await db.getAll('attempts')).some((a) => a.kind === 'daily' && a.ref === dayKey())) return;
  await scorePuzzle(puzzle, solved, seconds, 'tactic', false);
  const { recordAttempt } = await import('@/lib/training');
  await recordAttempt({ kind: 'daily', ref: dayKey(), solved, seconds });
}
