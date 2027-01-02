'use client';

import { parseUci, Position, toUci, type Color, type Move } from '@roque/chess-core';
import type { Shape } from '@roque/ui/board';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { play as playSound, playMove } from '@/lib/sound';

export interface Task {
  id: string;
  fen: string;
  lead?: string;
  line: string[];
  /** Other first moves that solve it as well. */
  also?: string[];
  /** Last word on a move that is not in the line, such as an engine check. */
  judge?: (position: Position, move: Move) => Promise<boolean>;
}
export type Phase = 'lead' | 'think' | 'judge' | 'reply' | 'wrong' | 'solved' | 'shown';
interface State { task: Task; position: Position; last: Move | null; step: number; phase: Phase; failed: boolean; /** A hint was asked for: the exercise no longer counts, either way. */ helped: boolean; hint: 0 | 1 | 2; history: Position[] }

const start = (task: Task): State => { const position = Position.fromFen(task.fen); return { task, position, last: null, step: 0, phase: task.lead ? 'lead' : 'think', failed: false, helped: false, hint: 0, history: [position] }; };

/** Runs one exercise: the opponent's moves, mistakes taken back, hints, and the solution on demand. `onDone` is called once, on the first verdict. */
export function useSolver(task: Task | null, onDone: (solved: boolean, helped: boolean) => void) {
  const [state, setState] = useState<State | null>(task ? start(task) : null);
  const reported = useRef<string | null>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const current = useRef(state);
  current.current = state;
  if (task && state?.task !== task) setState(start(task));
  const report = useCallback((id: string, solved: boolean, helped = false) => { if (reported.current !== id) { reported.current = id; done.current(solved && !helped, helped); } }, []);
  useEffect(() => { reported.current = null; }, [task]);

  const you: Color = useMemo(() => { if (!task) return 'w'; const p = Position.fromFen(task.fen); return task.lead ? (p.turn === 'w' ? 'b' : 'w') : p.turn; }, [task]);
  const sound = (before: Position, move: Move, after: Position) => playMove({ capture: before.isCapture(move), castle: move.castle !== undefined, check: after.inCheck(), promotion: move.promotion !== undefined });
  const advance = useCallback((s: State, move: Move, phase: Phase, step: number): State => { const position = s.position.play(move); sound(s.position, move, position); return { ...s, position, last: move, phase, step, hint: 0, history: [...s.history, position] }; }, []);

  // Everything the exercise plays by itself happens here.
  useEffect(() => {
    if (!state) return;
    const { phase, task: of, step } = state;
    const later = (ms: number, fn: () => void) => { const id = setTimeout(fn, ms); return () => clearTimeout(id); };
    const uci = phase === 'lead' ? of.lead : of.line[step];
    if (phase === 'lead') return later(450, () => setState(advance(state, parseUci(state.position, uci!)!, 'think', 0)));
    if (phase === 'reply') return later(380, () => setState(advance(state, parseUci(state.position, uci!)!, 'think', step + 1)));
    if (phase === 'shown' && uci) return later(650, () => setState(advance(state, parseUci(state.position, uci)!, 'shown', step + 1)));
    if (phase === 'wrong') return later(650, () => setState({ ...state, position: state.history.at(-2)!, history: state.history.slice(0, -1), last: null, phase: 'think' }));
  }, [state, advance]);

  const accept = useCallback((s: State, move: Move, after: Position): State => {
    const finished = after.isCheckmate() || s.step + 1 >= s.task.line.length;
    const next = advance(s, move, finished ? 'solved' : 'reply', s.step + 1);
    if (finished) { report(s.task.id, !s.failed, s.helped); playSound('success'); }
    return next;
  }, [advance, report]);

  const play = useCallback((move: Move) => {
    const s = state;
    if (!s || s.phase !== 'think') return;
    const uci = toUci(move);
    const after = s.position.play(move);
    const reject = (from: State) => { playSound('error'); report(from.task.id, false, from.helped); setState({ ...from, position: after, last: move, history: [...from.history, after], phase: 'wrong', failed: true }); };
    if (uci === s.task.line[s.step] || after.isCheckmate() || (s.step === 0 && s.task.also?.includes(uci))) { setState(accept(s, move, after)); return; }
    if (s.task.judge) {
      const judging: State = { ...s, position: after, last: move, phase: 'judge' };
      setState(judging);
      void s.task.judge(s.position, move).catch(() => false).then((good) => {
        if (current.current !== judging) return;
        report(s.task.id, good && !s.failed, s.helped);
        setState(good ? { ...judging, phase: 'solved' } : { ...judging, history: [...s.history, after], phase: 'wrong', failed: true });
      });
      return;
    }
    reject(s);
  }, [state, accept, report]);

  const hint = useCallback(() => { setState((s) => (s && s.phase === 'think' ? { ...s, hint: Math.min(2, s.hint + 1) as 1 | 2, helped: true } : s)); }, []);
  const reveal = useCallback(() => { setState((s) => (s && s.phase === 'think' ? { ...s, phase: 'shown', failed: true } : s)); if (state) report(state.task.id, false, state.helped); }, [report, state]);
  const again = useCallback(() => setState((s) => s && { ...start(s.task), failed: true }), []);

  const shapes: Shape[] = useMemo(() => {
    const uci = state?.task.line[state.step];
    if (!state || state.phase !== 'think' || !state.hint || !uci) return [];
    const move = parseUci(state.position, uci);
    return move ? [{ from: move.from, to: state.hint === 2 ? move.to : move.from }] : [];
  }, [state]);

  const finished = state?.phase === 'solved' || (state?.phase === 'shown' && state.step >= state.task.line.length);
  return { you, position: state?.position ?? null, last: state?.last ?? null, phase: state?.phase ?? 'lead', failed: state?.failed ?? false, helped: state?.helped ?? false, step: state?.step ?? 0, hintLevel: state?.hint ?? 0, finished, shapes, play, hint, reveal, again };
}
