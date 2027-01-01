'use client';

import { Position, toSan, parseUci } from '@roque/chess-core';
import { winPercent } from '@roque/chess-engine';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Empty, Page } from '@/components/ui/Page';
import { useLocale, useT } from '@/i18n';
import { engine } from '@/lib/engine';
import type { MistakeData } from '@/lib/insights';
import { openingName } from '@/lib/openings';
import type { Puzzle } from '@/lib/puzzles';
import { localSan } from '@/lib/san';
import type { Card as StudyCard } from '@/lib/storage';
import { dueCards, gradeCard, progress, recordAttempt, removeCard } from '@/lib/training';
import { useStored } from '@/lib/useStored';
import { LineTrainer, type LineData } from './LineTrainer';
import { ExerciseLayout, Marks, SolverBoard, SolverStatus } from './parts';
import { useSolver, type Task } from './useSolver';

/** Another move is accepted when the engine finds it within five points of the best one. */
const judge = (score: MistakeData['score']): Task['judge'] => async (position, move) => {
  const { lines } = await engine().search({ fen: position.toFen(), depth: 15, searchMoves: [`${'abcdefgh'[move.from & 7]}${(move.from >> 3) + 1}${'abcdefgh'[move.to & 7]}${(move.to >> 3) + 1}${move.promotion ?? ''}`] }).result;
  return lines.length > 0 && winPercent(score) - winPercent(lines[0]!.score) < 5;
};

export function ReviewView() {
  const t = useT();
  const [queue, setQueue] = useState<StudyCard[] | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const stats = useStored(progress);
  const locale = useLocale();
  useEffect(() => { void dueCards().then((cards) => setQueue(cards.slice(0, 30))); }, []);
  const card = queue?.[0] ?? null;
  const grade = useCallback((value: 'again' | 'hard' | 'good' | 'remove', ok: boolean) => {
    if (!card) return;
    void (value === 'remove' ? removeCard(card.id) : gradeCard(card, value));
    if (value !== 'remove') setResults((r) => [...r, ok]);
    setQueue((q) => { const [first, ...rest] = q!; return value === 'again' ? [...rest, first!] : rest; });
  }, [card]);
  if (!queue) return <Page title={t.training.review}><div className="h-64" /></Page>;
  if (!card) return (
    <Page title={t.training.review} lead={t.training.reviewNote} width="sm">
      <Card>
        <Empty title={results.length ? t.training.allDone : t.training.nothingDue} action={<div className="flex flex-wrap gap-2"><ButtonLink href="/training/tactics" variant="primary">{t.training.tactics}</ButtonLink><ButtonLink href="/profile/dna">{t.dna.analyse}</ButtonLink></div>}>{stats?.nextDue ? `${t.training.nextDue(new Date(stats.nextDue).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }))}.` : t.training.allDoneHint}</Empty>
        {results.length > 0 && <div className="mt-4 px-3"><Marks results={results} /></div>}
      </Card>
    </Page>
  );
  const common = { card, results, left: queue.length, onGrade: grade };
  return card.kind === 'opening' ? <LineCard key={`${card.id}${results.length}`} {...common} /> : <MoveCard key={`${card.id}${results.length}`} {...common} />;
}
interface CardProps { card: StudyCard; results: boolean[]; left: number; onGrade: (grade: 'again' | 'hard' | 'good' | 'remove', ok: boolean) => void }

function Grades({ ok, onGrade }: { ok: boolean; onGrade: CardProps['onGrade'] }) {
  const t = useT();
  return <span className="flex gap-1.5">{(ok ? (['again', 'hard', 'good'] as const) : (['again', 'hard'] as const)).map((g) => <Button key={g} variant={g === (ok ? 'good' : 'again') ? 'primary' : 'secondary'} onClick={() => onGrade(g, ok)}>{t.training.grade[g]}</Button>)}</span>;
}

function MoveCard({ card, results, left, onGrade }: CardProps) {
  const t = useT();
  const locale = useLocale();
  const [ok, setOk] = useState<boolean | null>(null);
  const since = useRef(Date.now());
  const mistake = card.kind === 'mistake' ? (card.data as MistakeData) : null;
  const task = useMemo<Task>(() => (mistake ? { id: card.id, fen: mistake.fen, line: mistake.line, judge: judge(mistake.score) } : (card.data as Puzzle)), [card]); // eslint-disable-line react-hooks/exhaustive-deps
  const solver = useSolver(task, (solved) => { setOk(solved); void recordAttempt({ kind: mistake ? 'mistake' : 'tactic', ref: card.ref, solved, seconds: Math.round((Date.now() - since.current) / 1000), themes: mistake ? undefined : (card.data as Puzzle).themes }); });
  const played = mistake && (() => { const p = Position.fromFen(mistake.fen); const m = parseUci(p, mistake.played); return m ? localSan(toSan(p, m), locale) : ''; })();
  return (
    <ExerciseLayout
      title={t.training.review} back="/training" board={<SolverBoard solver={solver} />}
      status={<SolverStatus solver={solver}><Grades ok={ok === true} onGrade={onGrade} /></SolverStatus>}
      panel={<>
        <p className="text-small text-ink-3">{t.training.due(left)}</p>
        {mistake ? <div className="grid gap-2 text-body"><p>{t.training.fromGame(mistake.opponent)}</p>{solver.finished && <p className="text-ink-2">{t.training.played(played ?? '')}</p>}{solver.finished && <div><ButtonLink size="sm" href={`/analysis/game?id=${mistake.game}&ply=${mistake.ply}`}>{t.training.openGame}</ButtonLink></div>}</div> : <p className="text-body">{t.training.cardKinds.puzzle}</p>}
        <Marks results={results} />
        {solver.finished && <div><Button size="sm" variant="quiet" className="-ml-3" onClick={() => onGrade('remove', false)}>{t.training.remove}</Button></div>}
      </>}
    />
  );
}

function LineCard({ card, results, left, onGrade }: CardProps) {
  const t = useT();
  const locale = useLocale();
  const data = card.data as LineData;
  return <LineTrainer data={data} onDone={(solved) => void recordAttempt({ kind: 'opening', ref: card.ref, solved, seconds: 0 })} actions={(ok) => <Grades ok={ok} onGrade={onGrade} />} panel={<><p className="text-small text-ink-3">{t.training.due(left)}</p><p className="text-body">{openingName(data.name, locale)}</p><Marks results={results} /></>} />;
}
