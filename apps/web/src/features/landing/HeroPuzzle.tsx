'use client';

import { Icon } from '@roque/ui/icons';
import { useEffect, useRef, useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SolverBoard, SolverStatus } from '@/features/training/parts';
import { recordDaily } from '@/features/training/TacticsView';
import { useSolver } from '@/features/training/useSolver';
import { useT } from '@/i18n';
import { dailyPuzzle, type Puzzle } from '@/lib/puzzles';

/** The product in one gesture: today's puzzle, playable before anything else. */
export function HeroPuzzle() {
  const t = useT();
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [failed, setFailed] = useState(false);
  const since = useRef(0);
  useEffect(() => { dailyPuzzle().then((p) => { since.current = Date.now(); setPuzzle(p); }, () => setFailed(true)); }, []);
  const solver = useSolver(puzzle, (solved) => { void recordDaily(puzzle!, solved, Math.round((Date.now() - since.current) / 1000)); });
  return (
    <Card tight className="mx-auto w-full max-w-[520px]">
      <p className="flex items-center gap-1.5 px-2 pb-3 pt-1 font-semibold text-emerald"><Icon name="puzzle" size={21} />{t.hub.dailyLabel}</p>
      <div className="[--board-radius:16px]"><SolverBoard solver={solver} /></div>
      <div className="flex min-h-14 items-center gap-2 pl-2 pt-3" aria-live="polite">{failed ? <p role="alert" className="text-danger">{t.training.loadFailed}</p> : <SolverStatus solver={solver}><ButtonLink href="/training/tactics" variant="soft">{t.hub.dailyAfter}</ButtonLink></SolverStatus>}</div>
    </Card>
  );
}
