'use client';

import { Game, Position } from '@roque/chess-core';
import { MiniBoard } from '@roque/ui/board';
import { Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Card, Heading, Inset } from '@/components/ui/Card';
import { recordDaily } from '@/features/training/TacticsView';
import { SolverBoard, SolverStatus } from '@/features/training/parts';
import { useSolver } from '@/features/training/useSolver';
import { useT } from '@/i18n';
import { dailyPuzzle, dayKey, type Puzzle } from '@/lib/puzzles';
import { database, type Attempt } from '@/lib/storage';
import { useSettings } from '@/stores/settings';

/** Today's puzzle, playable in place. Once answered, it steps aside on the next visit. */
export function DailyCard() {
  const t = useT();
  const look = useSettings((s) => s.pieces);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [before, setBefore] = useState<Attempt | null | undefined>();
  const [failed, setFailed] = useState(false);
  const since = useRef(0);
  const load = () => { setFailed(false); dailyPuzzle().then((p) => { since.current = Date.now(); setPuzzle(p); }, () => setFailed(true)); };
  useEffect(() => {
    load();
    void database().then((db) => db.getAll('attempts')).then((all) => setBefore(all.find((a) => a.kind === 'daily' && a.ref === dayKey()) ?? null), () => setBefore(null));
  }, []);
  const solver = useSolver(puzzle, (solved) => { void recordDaily(puzzle!, solved, Math.round((Date.now() - since.current) / 1000)); });

  if (before && puzzle) {
    const end = Game.fromUci([...(puzzle.lead ? [puzzle.lead] : []), ...puzzle.line], { fen: puzzle.fen });
    const you = Position.fromFen(puzzle.fen).turn === 'w' ? 'b' : 'w';
    return (
      <section aria-labelledby="daily">
        <Heading id="daily">{t.hub.dailyTitle}</Heading>
        <Inset>
          <Card className="flex items-center gap-4">
            <MiniBoard fen={end.position.toFen()} last={end.history.at(-1)?.move} orientation={puzzle.lead ? you : you === 'w' ? 'b' : 'w'} look={look} className="w-28 shrink-0 rounded-md" />
            <div className="grid justify-items-start gap-3"><p className="flex items-center gap-2 font-semibold">{before.solved && <Check size={18} strokeWidth={2.4} className="text-emerald" />}{before.solved ? t.training.dailyDone : t.training.dailyMissed}</p><ButtonLink href="/training/tactics" variant="soft">{t.hub.dailyAfter}</ButtonLink></div>
          </Card>
        </Inset>
      </section>
    );
  }
  return (
    <section aria-labelledby="daily">
      <Heading id="daily">{t.hub.dailyTitle}</Heading>
      <Inset>
        <Card tight>
          <div className="[--board-radius:16px]"><SolverBoard solver={solver} /></div>
          <div className="flex min-h-14 items-center gap-2 pl-2 pt-3" aria-live="polite">
            {failed ? <><p role="alert" className="flex-1 text-danger">{t.training.loadFailed}</p><Button onClick={load}>{t.common.retry}</Button></>
              : <SolverStatus solver={solver}><ButtonLink href="/training/tactics" variant="soft">{t.hub.dailyAfter}</ButtonLink></SolverStatus>}
          </div>
        </Card>
      </Inset>
    </section>
  );
}
