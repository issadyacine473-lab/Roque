'use client';

import { parseUci, Position, toSan, toUci, type Color, type Move } from '@roque/chess-core';
import { Check } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { PlayBoard } from '@/features/game/PlayBoard';
import { useLocale, useT } from '@/i18n';
import { localSan } from '@/lib/san';
import { play as playSound, playMove } from '@/lib/sound';
import { ExerciseLayout, TurnMark } from './parts';

export interface LineData { name: string; eco: string; side: Color; moves: string[] }

/** Plays a saved opening line from memory: you find your moves, the board answers with the line's. */
export function LineTrainer({ data, onDone, actions, panel, title, back = '/training' }: { data: LineData; onDone: (ok: boolean) => void; actions: (ok: boolean) => ReactNode; panel: ReactNode; title?: string; back?: string }) {
  const t = useT();
  const locale = useLocale();
  const positions = useMemo(() => { const out = [Position.initial()]; for (const uci of data.moves) { const p = out.at(-1)!; out.push(p.play(parseUci(p, uci)!)); } return out; }, [data]);
  const moves = useMemo(() => data.moves.map((uci, i) => parseUci(positions[i]!, uci)!), [data, positions]);
  // The line ends on the last move of the side being trained.
  const end = data.moves.length - ((data.moves.length % 2 === 1) === (data.side === 'w') ? 0 : 1);
  const [ply, setPly] = useState(0);
  const [wrong, setWrong] = useState<Move | null>(null);
  const [misses, setMisses] = useState(0);
  const yours = (ply % 2 === 0) === (data.side === 'w');
  const finished = ply >= end;
  const cue = (i: number) => { const before = positions[i]!; const move = moves[i]!; playMove({ capture: before.isCapture(move), castle: move.castle !== undefined, check: positions[i + 1]!.inCheck(), promotion: false }); };
  useEffect(() => {
    if (finished || yours || wrong) return;
    const id = setTimeout(() => { cue(ply); setPly(ply + 1); }, ply === 0 ? 500 : 380);
    return () => clearTimeout(id);
  });
  useEffect(() => { if (!wrong) return; const id = setTimeout(() => setWrong(null), 1400); return () => clearTimeout(id); }, [wrong]);
  const onMove = (move: Move) => {
    if (toUci(move) === data.moves[ply]) { cue(ply); setPly(ply + 1); if (ply + 1 >= end) { playSound('success'); onDone(misses === 0); } }
    else { playSound('error'); setMisses((m) => m + 1); setWrong(moves[ply]!); }
  };
  return (
    <ExerciseLayout
      title={title ?? t.training.review} back={back}
      board={<PlayBoard position={positions[Math.min(ply, positions.length - 1)]!} orientation={data.side} movable={yours && !finished && !wrong ? data.side : null} onMove={onMove} lastMove={ply ? moves[ply - 1]! : null} shapes={wrong ? [{ from: wrong.from, to: wrong.to }] : []} />}
      status={finished ? <><span className="flex flex-1 items-center gap-2.5 text-body text-emerald"><Check size={17} strokeWidth={2} />{t.explorer.lineDone}</span>{actions(misses === 0)}</> : wrong ? <span className="text-body text-danger">{t.explorer.expected(localSan(toSan(positions[ply]!, wrong), locale))}</span> : <span className="flex items-center gap-2.5 text-body"><TurnMark color={data.side} />{t.explorer.trainLine}</span>}
      panel={panel}
    />
  );
}
