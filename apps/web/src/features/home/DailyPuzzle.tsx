'use client';

import { Game, Position } from '@roque/chess-core';
import { MiniBoard } from '@roque/ui/board';
import { Check, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { SolverBoard, SolverStatus } from '@/features/training/parts';
import { recordDaily } from '@/features/training/TacticsView';
import { useSolver } from '@/features/training/useSolver';
import { useT } from '@/i18n';
import { dailyPuzzle, type Puzzle } from '@/lib/puzzles';
import { useSettings } from '@/stores/settings';

/** Today's puzzle, solved where it stands. `done` is the outcome of an earlier visit today. */
export function DailyPuzzle({ done = null }: { done?: boolean | null }) {
  const t = useT();
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [failed, setFailed] = useState(false);
  // Solving it here must not swap the board for the "already done" view.
  const [before] = useState(done);
  useEffect(() => { dailyPuzzle().then(setPuzzle, () => setFailed(true)); }, []);
  if (failed) return <p role="alert" className="py-8 text-danger">{t.training.loadFailed}</p>;
  if (!puzzle) return <div className="grid gap-3" aria-busy="true"><div className="skeleton aspect-square w-full" /><div className="h-12" /></div>;
  return before === null ? <Live puzzle={puzzle} /> : <Done puzzle={puzzle} solved={before} />;
}
function Live({ puzzle }: { puzzle: Puzzle }) {
  const t = useT();
  const since = useRef(0);
  useEffect(() => { since.current = Date.now(); }, []);
  const solver = useSolver(puzzle, (solved) => { void recordDaily(puzzle, solved, Math.round((Date.now() - since.current) / 1000)); });
  return (
    <div>
      <SolverBoard solver={solver} />
      <div className="flex min-h-14 items-center gap-3 pt-3" aria-live="polite"><SolverStatus solver={solver}><ButtonLink href="/training/tactics" variant="soft">{t.hub.dailyAfter}</ButtonLink></SolverStatus></div>
    </div>
  );
}
function Done({ puzzle, solved }: { puzzle: Puzzle; solved: boolean }) {
  const t = useT();
  const look = useSettings((s) => s.pieces);
  const end = useMemo(() => { const g = Game.fromUci([...(puzzle.lead ? [puzzle.lead] : []), ...puzzle.line], { fen: puzzle.fen }); const from = Position.fromFen(puzzle.fen).turn; return { fen: g.position.toFen(), last: g.history.at(-1)?.move ?? null, you: puzzle.lead ? (from === 'w' ? 'b' as const : 'w' as const) : from }; }, [puzzle]);
  return (
    <div>
      <MiniBoard fen={end.fen} last={end.last} orientation={end.you} look={look} className="rounded-sm" />
      <div className="flex min-h-14 items-center justify-between gap-3 pt-3"><span className="flex items-center gap-2 font-semibold">{solved ? <Check size={18} strokeWidth={2.6} className="text-emerald" /> : <X size={18} strokeWidth={2.6} className="text-ink-2" />}{solved ? t.hub.solved : t.hub.missed}</span><ButtonLink href="/training/tactics" variant="soft">{t.hub.dailyAfter}</ButtonLink></div>
    </div>
  );
}
