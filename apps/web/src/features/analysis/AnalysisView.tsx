'use client';

import { lessonsOf, playLine, type Review, type ReviewedMove } from '@roque/analysis';
import { mainline, Game, nodeAt, parseSan, parseUci, pathTo, toSan, type Color, type Move, type Position } from '@roque/chess-core';
import { formatScore, winPercent, type Score } from '@roque/chess-engine';
import type { PersonaId } from '@roque/chess-engine';
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Copy, Cpu, Download, MoreHorizontal, MoreVertical, Pencil, Play, RotateCcw, Save, Share, Trash2, Upload } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Shape } from '@roque/ui/board';
import { Button, ButtonLink, IconButton } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { Menu, type MenuItem } from '@/components/ui/Menu';
import { Segmented } from '@/components/ui/Segmented';
import { toast } from '@/components/ui/Toast';
import { GameLayout } from '@/features/game/GameLayout';
import { HistoryNav } from '@/features/game/HistoryNav';
import { PlayBoard } from '@/features/game/PlayBoard';
import { PlayerStrip } from '@/features/game/PlayerStrip';
import { useHistoryKeys } from '@/features/game/useHistoryKeys';
import { CLASSICS } from '@/features/training/content/history';
import { ShareDialog } from '@/features/game/ShareDialog';
import { useText } from '@/features/training/parts';
import { useSolver, type Task } from '@/features/training/useSolver';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { judge } from '@/lib/judge';
import { identify, openingBook, openingName } from '@/lib/openings';
import { localSan } from '@/lib/san';
import { playMove } from '@/lib/sound';
import { useLineBlocked } from '@/lib/fairPlay';
import { useSettings } from '@/stores/settings';
import { AdvantageChart } from './AdvantageChart';
import { EvalBar } from './EvalBar';
import { ImportDialog } from './ImportDialog';
import { NOTABLE, QualityMark } from './quality';
import { GuideEnd, GuideStep, Overview, Panel, type Guide } from './ReviewPanel';
import { analysis, useAnalysis } from './store';
import { NAGS, TreeView } from './TreeView';
import { useEngineLines } from './useEngineLines';

const icon = { size: 20 } as const;

export function AnalysisView({ mode }: { mode: 'free' | 'game' }) {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const params = useSearchParams();
  const text = useText();
  const { tree, at, revision, game, study, review, running, failed } = useAnalysis();
  const { avatar, engineOn, engineDepth, engineLines, reviewDepth, set } = useSettings();
  const [missing, setMissing] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [importing, setImporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [noting, setNoting] = useState(false);
  const [opening, setOpening] = useState('');
  const [tab, setTab] = useState<'review' | 'moves'>(mode === 'game' ? 'review' : 'moves');
  const [sharing, setSharing] = useState(false);
  const [stop, setStop] = useState<number | null>(null);
  const [results, setResults] = useState<Record<number, boolean>>({});
  const [demo, setDemo] = useState<{ base: string; line: string[]; step: number } | null>(null);

  const id = params.get('id');
  const fen = params.get('fen');
  const studyId = params.get('study');
  const startPly = params.get('ply');
  const moment = params.get('moment');
  const classic = CLASSICS.find((c) => c.id === params.get('classic')) ?? null;
  useEffect(() => {
    let live = true;
    void (async () => {
      if (mode === 'game') { const ok = id !== null && await analysis.openGame(id); if (live) setMissing(!ok); if (ok && live) {
        // A finished game opens on how it ended, or on the move that was asked for.
        const s = useAnalysis.getState(), asked = Number(startPly ?? moment ?? 0), nodes = mainline(s.tree.root), at = Math.min(asked || nodes.length, nodes.length);
        const lesson = moment && s.review ? lessonsOf(s.review, s.game!.you).findIndex((l) => l.move.ply === asked) : -1;
        analysis.go(nodes[at - 1]?.id ?? '');
        setDemo(null); setResults({}); setStop(lesson < 0 ? null : lesson); setTab(asked && lesson < 0 ? 'moves' : 'review');
      } }
      else if (studyId) { const ok = await analysis.openStudy(studyId); if (live) setMissing(!ok); }
      else if (classic) { analysis.reset(); const g = new Game(); for (const san of classic.moves.split(' ')) g.play(parseSan(g.position, san)!); analysis.insert('', g.history.map((h) => h.uci)); }
      else if (fen || useAnalysis.getState().game || useAnalysis.getState().study) { try { analysis.reset(fen ?? undefined); } catch { analysis.reset(); } }
    })();
    return () => { live = false; };
  }, [mode, id, fen, studyId, startPly, moment, classic]);
  useEffect(() => () => analysis.stop(), []);

  const node = nodeAt(tree.root, at) ?? tree.root;
  const path = useMemo(() => pathTo(tree.root, at), [tree, at, revision]); // eslint-disable-line react-hooks/exhaustive-deps
  const ply = node.ply - tree.root.ply;
  const busy = useLineBlocked(useMemo(() => [tree.root, ...path, ...mainline(tree.root)].map((n) => n.position), [tree, path, revision])); // eslint-disable-line react-hooks/exhaustive-deps
  // Opening a finished game is asking for its review: it starts by itself, and can be stopped.
  const waiting = mode === 'game' && game !== null && game.id === id && !review && !busy && game.moves.length > 1;
  const starting = useRef<string | null>(null);
  useEffect(() => { if (!waiting || starting.current === id) return; starting.current = id; void analysis.run(useSettings.getState().reviewDepth); }, [waiting, id]);
  const onMain = path.every((n, i) => (i ? path[i - 1]! : tree.root).children[0] === n);
  const line = useMemo(() => { const out = [...path]; for (let n = node.children[0]; n; n = n.children[0]) out.push(n); return out; }, [path, node, revision]); // eslint-disable-line react-hooks/exhaustive-deps
  // The guided review: one moment at a time, and the board asks.
  const lessons = useMemo(() => (review && game ? lessonsOf(review, game.you) : []), [review, game]);
  const nodes = useMemo(() => [tree.root, ...mainline(tree.root)], [tree, revision]); // eslint-disable-line react-hooks/exhaustive-deps
  const lesson = stop === null || busy ? null : (lessons[stop] ?? null);
  const task = useMemo<Task | null>(() => {
    if (!lesson?.ask || !review) return null;
    const { best, score } = review.evaluations[lesson.move.ply - 1]!;
    return { id: `${id}:${lesson.move.ply}`, fen: nodes[lesson.move.ply - 1]!.position.toFen(), line: [best!], judge: judge(score) };
  }, [lesson]); // eslint-disable-line react-hooks/exhaustive-deps
  const solver = useSolver(task, (solved) => { if (lesson) setResults((r) => ({ ...r, [lesson.move.ply]: solved })); });
  const visit = useCallback((index: number) => { setDemo(null); setStop(index); const l = lessons[index]; if (l) analysis.go(nodes[l.move.ply]?.id ?? ''); }, [lessons, nodes]);
  const guide: Guide | null = stop === null || busy || !review ? null : { lessons, index: stop, results, go: visit, leave: () => { setDemo(null); setStop(null); } };
  const questioned = lesson?.ask && !demo ? solver : null;
  // While the engine reads, the board follows it.
  const reading = tab === 'review' && running ? Math.max(0, Math.min(running.done, nodes.length) - 1) : null;

  const go = useCallback((next: number) => { if (stop !== null) return; setDemo(null); analysis.go(next <= 0 ? '' : (line[Math.min(next, line.length) - 1]?.id ?? '')); }, [line, stop]);
  const flip = useCallback(() => setFlipped((v) => !v), []);
  useHistoryKeys({ ply, last: line.length, go, flip });

  const uciPath = path.map((n) => n.uci).join(' ');
  useEffect(() => {
    if (!uciPath || tree.chess960 || tree.headers.FEN) { setOpening(''); return; }
    void openingBook().then((b) => { const { opening: o } = identify(b, uciPath.split(' ')); if (o) setOpening(`${openingName(o.name, locale)}`); }).catch(() => undefined);
  }, [uciPath, tree, locale]);

  const judged = review && onMain && ply > 0 ? review.moves[ply - 1]! : null;
  const evaluated = reading !== null ? running!.found[reading] : lesson ? review!.evaluations[lesson.move.ply - (lesson.ask ? 1 : 0)] : review && onMain ? review.evaluations[ply] : null;

  // A demonstration plays the coach's line on the board without touching the tree.
  const demoBase = demo ? nodeAt(tree.root, demo.base) : null;
  const demoLine = useMemo(() => (demo && demoBase ? playLine(demoBase.position, demo.line) : null), [demo?.base, demo?.line, demoBase]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!demo || !demoLine || demo.step >= demoLine.moves.length) return;
    const timer = setTimeout(() => {
      const before = demo.step ? demoLine.positions[demo.step - 1]! : demoBase!.position;
      const move = demoLine.moves[demo.step]!;
      playMove({ capture: before.isCapture(move), castle: move.castle !== undefined, check: demoLine.positions[demo.step]!.inCheck(), promotion: move.promotion !== undefined });
      setDemo({ ...demo, step: demo.step + 1 });
    }, demo.step ? 900 : 350);
    return () => clearTimeout(timer);
  }, [demo, demoLine, demoBase]);

  const position: Position = demo && demoLine && demo.step ? demoLine.positions[demo.step - 1]! : demo && demoBase ? demoBase.position : questioned?.position ?? (reading !== null ? nodes[reading]!.position : node.position);
  const shownMove: Move | null = demo ? (demo.step ? demoLine!.moves[demo.step - 1]! : null) : questioned ? (questioned.last ?? nodes[lesson!.move.ply - 1]!.move) : reading !== null ? nodes[reading]!.move : node.move;
  const { live, failed: engineFailed, retry } = useEngineLines(position, { enabled: tab === 'moves' && engineOn && !busy && !running, depth: engineDepth, count: engineLines, chess960: tree.chess960 });
  const score: Score | null = live?.lines[0]?.score ?? (demo ? null : (evaluated?.score ?? null));
  const mated = position.isCheckmate() ? position.turn : null;
  const orientation: Color = (game?.you === 'b') !== flipped ? 'b' : 'w';

  const values = useMemo(() => (running?.found ?? review?.evaluations ?? []).map((e, i) => { const p = nodes[i]!.position; return p.isCheckmate() ? (p.turn === 'w' ? 0 : 100) : winPercent(e.score); }), [review, running?.done, nodes]); // eslint-disable-line react-hooks/exhaustive-deps

  const best = !demo && tab === 'moves' && engineOn && live?.lines[0]?.pv[0] ? parseUci(position, live.lines[0].pv[0]) : null;
  const betterMove = !demo && judged?.explanation && evaluatedBest(review!, ply);
  const shapes: Shape[] = questioned ? [...(questioned.phase === 'think' && !questioned.last ? [{ from: nodes[lesson!.move.ply]!.move!.from, to: nodes[lesson!.move.ply]!.move!.to, brush: 'neutral' as const }] : []), ...questioned.shapes] : best ? [{ from: best.from, to: best.to }] : [];

  const quality = questioned ? (questioned.finished ? 'best' as const : null) : demo || reading !== null ? null : lesson ? lesson.move.quality : judged && (NOTABLE.has(judged.quality) || judged.quality === 'best') ? judged.quality : null;
  const mark = quality && shownMove ? { square: shownMove.to, node: <QualityMark quality={quality} size={22} /> } : null;

  const onMove = (move: Move) => {
    if (questioned) { questioned.play(move); return; }
    if (stop !== null) return;
    if (tab === 'review') setTab('moves');
    const before = position;
    setDemo(null);
    if (demo) { const end = analysis.insert(demo.base, demo.line.slice(0, demo.step)); analysis.go(end); }
    analysis.play(move);
    playMove({ capture: before.isCapture(move), castle: move.castle !== undefined, check: before.play(move).inCheck(), promotion: move.promotion !== undefined });
  };
  const copy = async (text: string) => { await navigator.clipboard.writeText(text); toast(t.common.copied); };
  const download = () => {
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([analysis.pgn()], { type: 'application/x-chess-pgn' })), download: `${(study?.title ?? (game ? `${game.white.name}-${game.black.name}` : 'roque')).replace(/[^\p{L}\p{N}-]+/gu, '-')}.pgn` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  if (missing) return <div className="mx-auto max-w-2xl px-6 py-24"><h1 className="text-page">{t.game.notFound}</h1><p className="mb-6 mt-2 text-ink-2">{t.common.notFoundHint}</p><ButtonLink href="/analysis">{t.analysis.free}</ButtonLink></div>;

  const strip = (color: Color) => {
    const sideOf = game && (color === 'w' ? game.white : game.black);
    const clock = onMain ? [...path].reverse().find((n) => (n.ply % 2 === 1) === (color === 'w') && n.clock !== undefined)?.clock : undefined;
    return sideOf ? <PlayerStrip start={tree.root.position} color={color} name={sideOf.name} avatar={game?.you === color ? avatar : null} rating={sideOf.rating} persona={(sideOf.persona as PersonaId | undefined) ?? null} position={position} clock={clock !== undefined && <span className="tabular font-mono text-section text-ink-3">{Math.floor(clock / 60)}:{String(Math.floor(clock % 60)).padStart(2, '0')}</span>} /> : null;
  };
  const top = strip(orientation === 'w' ? 'b' : 'w');
  const bottom = strip(orientation);

  const startDemo = (move: ReviewedMove) => { const e = move.explanation!; const base = line[ply - (e.from === 'after' ? 1 : 2)]?.id ?? ''; setDemo({ base, line: e.line, step: 0 }); };
  const demoText = demo && <p className="flex flex-wrap gap-x-1.5 text-[1.0625rem] leading-6" aria-hidden="true">{demoLine?.moves.slice(0, 10).map((m, i) => <span key={i} className={i < demo.step ? 'text-ink' : 'text-ink-3'}>{localSan(toSan(i ? demoLine.positions[i - 1]! : demoBase!.position, m), locale)}</span>)}</p>;
  const note = demo ? (
    <div className="flex items-center justify-between gap-3">
      <p className="flex min-w-0 flex-wrap gap-x-1.5 text-small text-ink-2">{demoLine?.moves.map((m, i) => <span key={i} className={i < demo.step ? 'text-ink' : 'text-ink-3'}>{localSan(toSan(i ? demoLine.positions[i - 1]! : demoBase!.position, m), locale)}</span>)}</p>
      <Button size="sm" className="shrink-0" onClick={() => setDemo(null)}>{t.analysis.backToGame}</Button>
    </div>
  ) : judged ? <MoveNote move={judged} best={betterMove || null} sanBest={betterMove ? localSan(toSan(path.at(-2)?.position ?? tree.root.position, betterMove), locale) : null} onShow={judged.explanation?.line.length ? () => startDemo(judged) : undefined} /> : null;

  const enginePanel = (
    <section aria-label={t.analysis.engine} className="hand:pb-1 desk:pb-2">
      <div className="flex h-9 items-center gap-2">
        <button type="button" role="switch" aria-checked={engineOn && !busy} disabled={busy} onClick={() => set({ engineOn: !engineOn })} className={cx('-ml-1.5 flex h-7 items-center gap-2 rounded-sm px-1.5 text-small transition-colors duration-100 hover:bg-raised disabled:opacity-60', engineOn && !busy ? 'text-ink' : 'text-ink-3')}><Cpu size={15} className={engineOn && !busy ? 'text-accent' : ''} />{engineOn ? t.analysis.engine : t.analysis.engineOn}</button>
        {engineOn && !busy && <span className="tabular font-mono text-meta text-ink-3">{live ? t.analysis.depthOf(live.depth) : position.hasLegalMove() ? t.analysis.waiting : t.analysis.terminal}</span>}
        {engineOn && !busy && (
          <span className="ml-auto flex gap-1 hand:hidden">
            <Menu label={t.analysis.depth} trigger={(p) => <button type="button" {...p} className="h-7 rounded-sm px-2 text-small text-ink-3 hover:bg-raised hover:text-ink">{t.analysis.lineCount(engineLines)}</button>}
              items={[...[1, 2, 3, 5].map((count) => ({ label: t.analysis.lineCount(count), icon: null, checked: engineLines === count, onSelect: () => set({ engineLines: count }) })), ...[16, 20, 24, 30].map((d, i) => ({ label: t.analysis.depthOf(d), icon: null, checked: engineDepth === d, separated: i === 0, onSelect: () => set({ engineDepth: d }) }))]} />
          </span>
        )}
      </div>
      {busy ? <p className="text-small text-ink-3">{t.analysis.locked} {t.analysis.lockedHint}</p> : engineFailed ? <div className="flex items-center justify-between gap-3"><p role="alert" className="text-small text-danger">{t.computer.engineFailed}. {t.computer.engineFailedHint}</p><Button size="sm" onClick={retry}>{t.common.retry}</Button></div> : engineOn && (
        <ol style={{ '--lines': position.hasLegalMove() ? engineLines : 0 } as React.CSSProperties} className="min-h-[calc(var(--lines)*28px)] hand:min-h-7 hand:[&>li:nth-child(n+2)]:hidden">
          {live?.lines.map((l, i) => <EngineLine key={i} position={position} score={l.score} pv={l.pv} onPick={(index) => { if (demo) return; const end = analysis.insert(at, l.pv.slice(0, index + 1)); analysis.go(end); }} />)}
        </ol>
      )}
    </section>
  );

  const chart = running ? <AdvantageChart moves={[]} values={values} total={running.total} ply={Math.max(0, values.length - 1)} go={go} className="h-24 desk:h-28" /> : review && <AdvantageChart moves={review.moves} values={values} total={values.length} ply={onMain ? ply : 0} go={go} className="h-24 desk:h-28" />;
  const bestSan = lesson?.ask ? (() => { const p = nodes[lesson.move.ply - 1]!.position, m = parseUci(p, review!.evaluations[lesson.move.ply - 1]!.best!); return m ? localSan(toSan(p, m), locale) : null; })() : null;
  const showLesson = () => {
    const { move, ask } = lesson!, e = move.explanation, after = !ask && e?.from === 'after';
    setDemo({ base: nodes[move.ply - (after ? 0 : 1)]!.id, line: after ? e.line : review!.evaluations[move.ply - 1]!.line, step: 0 });
  };
  const reviewPanel = game && (guide ? (
    lesson ? <GuideStep key={lesson.move.ply} guide={guide} solver={solver} game={game} best={bestSan} onShow={showLesson} demo={demo ? demoText : null} /> : <GuideEnd guide={guide} game={game} onMoves={() => { guide.leave(); setTab('moves'); }} />
  ) : running ? (
    <Panel actions={<Button size="bar" className="flex-1" onClick={analysis.stop}>{t.analysis.stop}</Button>}>
      <div className="grid gap-5" role="status">
        <div className="grid gap-1"><h2 className="headline text-[1.75rem]">{t.review.reading}</h2><p className="tabular text-ink-2">{t.review.readingAt(Math.min(running.done, running.total), running.total)}</p></div>
        {chart}
      </div>
    </Panel>
  ) : review ? (
    <Panel actions={lessons.length ? <Button variant="primary" size="bar" className="flex-1" disabled={busy} onClick={() => visit(0)}>{t.review.start(lessons.length)}</Button> : <Button variant="primary" size="bar" className="flex-1" onClick={() => setTab('moves')}>{t.review.all}</Button>}>
      <Overview game={game} review={review} chart={chart} />
      {busy && <p className="pb-2 text-small text-ink-2">{t.analysis.locked} {t.analysis.lockedHint}</p>}
    </Panel>
  ) : (
    <Panel actions={<Button variant="primary" size="bar" className="flex-1" disabled={busy || game.moves.length < 2} onClick={() => void analysis.run(reviewDepth)}>{failed ? t.common.retry : t.analysis.run}</Button>}>
      <div className="grid gap-4">
        {busy ? <p className="text-ink-2">{t.analysis.locked} {t.analysis.lockedHint}</p> : failed ? <p role="alert" className="text-danger">{t.computer.engineFailed}. {t.computer.engineFailedHint}</p> : <p className="text-ink-2">{t.review.offer}</p>}
        <Segmented label={t.analysis.depth} value={String(reviewDepth)} onChange={(v) => set({ reviewDepth: Number(v) })} options={[12, 16, 20].map((d) => ({ value: String(d), label: t.analysis.depths[d]! }))} />
      </div>
    </Panel>
  ));

  const items: MenuItem[] = [
    ...(game && !busy && game.moves.length > 0 ? [{ label: t.after.share, icon: <Share {...icon} />, onSelect: () => setSharing(true) }] : []),
    ...(tab === 'moves' && at ? [{ label: t.analysis.note, icon: <Pencil {...icon} />, checked: noting, onSelect: () => setNoting((v) => !v) }] : []),
    { label: t.common.save, icon: <Save {...icon} />, onSelect: () => { setTitle(study?.title ?? (game ? `${game.white.name}, ${game.black.name}` : opening || '')); setSaving(true); } },
    { label: t.analysis.importTitle, icon: <Upload {...icon} />, onSelect: () => setImporting(true) },
    { label: t.analysis.editor, icon: <Pencil {...icon} />, onSelect: () => router.push(`/analysis/editor?fen=${encodeURIComponent(position.toFen())}`) },
    { label: t.analysis.copyPgn, icon: <Copy {...icon} />, separated: true, onSelect: () => void copy(analysis.pgn()) },
    { label: t.analysis.downloadPgn, icon: <Download {...icon} />, onSelect: download },
    { label: t.analysis.copyFen, icon: <Copy {...icon} />, onSelect: () => void copy(position.toFen()) },
    ...(review && !running && !busy ? [{ label: t.analysis.again, icon: <RotateCcw {...icon} />, separated: true, onSelect: () => { setStop(null); setResults({}); setTab('review'); void analysis.run(20); } }] : []),
    ...(at && tab === 'moves' ? [...(onMain ? [] : [{ label: t.analysis.promote, icon: null, separated: true, onSelect: () => analysis.promote(at) }]), { label: t.analysis.deleteLine, icon: <Trash2 {...icon} />, separated: onMain, onSelect: () => analysis.remove(at) }] : []),
  ];
  const footer = (
    <div className="flex items-center gap-0.5">
      <IconButton label={t.board.flip} onClick={flip}><RotateCcw {...icon} /></IconButton>
      <span className="ml-auto"><Menu label={t.common.more} side="top" trigger={(p) => <IconButton label={t.common.more} side="end" {...p}><MoreHorizontal {...icon} /></IconButton>} items={items} /></span>
    </div>
  );
  const annotations = noting && at !== '' && (
    <div className="grid gap-2 py-3">
      <div className="flex gap-1">{[3, 1, 5, 6, 2, 4].map((nag) => <button key={nag} type="button" aria-label={t.analysis.marks[nag]} title={t.analysis.marks[nag]} aria-pressed={node.nags.includes(nag)} onClick={() => analysis.annotate(at, { nag })} className={cx('h-7 w-9 rounded-sm font-mono text-small', node.nags.includes(nag) ? 'bg-hover text-ink' : 'text-ink-3 hover:bg-raised hover:text-ink')}>{NAGS[nag]}</button>)}</div>
      <Textarea aria-label={t.analysis.note} rows={2} placeholder={t.analysis.notePlaceholder} value={node.comment} onChange={(e) => analysis.annotate(at, { comment: e.target.value })} />
    </div>
  );
  const moves = tree.root.children.length > 0;
  const empty = !moves && !game && (
    <div className="grid justify-items-start gap-3 py-4">
      <p className="text-small text-ink-3">{t.analysis.importHint}</p>
      <div className="flex flex-wrap gap-2"><Button icon={<Upload size={15} />} onClick={() => setImporting(true)}>{t.analysis.importTitle}</Button><ButtonLink href="/analysis/editor" icon={<Pencil size={15} />}>{t.analysis.editor}</ButtonLink></div>
    </div>
  );
  const title0 = study?.title ?? (game ? (game.title && game.source === 'import' ? game.title : game.you ? (game.you === 'w' ? game.black : game.white).name : `${game.white.name}, ${game.black.name}`) : classic ? text(classic.title) : t.analysis.free);
  const tabs = game && !guide && <Segmented label={t.analysis.title} value={tab} onChange={(v) => { setTab(v); setDemo(null); }} options={[{ value: 'review', label: t.review.tab }, { value: 'moves', label: t.analysis.moves }]} />;
  const review0 = game !== null && (tab === 'review' || guide !== null);
  const steps = [[t.game.first, ChevronFirst, 0, ply === 0], [t.common.previous, ChevronLeft, ply - 1, ply === 0], [t.common.next, ChevronRight, ply + 1, ply === line.length], [t.game.last, ChevronLast, line.length, ply === line.length]] as const;

  return (
    <>
      <GameLayout
        fill
        head={
          <div className="box-content flex h-14 items-center gap-2 px-2 pt-[env(safe-area-inset-top)]">
            <Link href="/analysis" aria-label={t.common.back} className="grid size-11 place-items-center rounded-full active:bg-hover"><ChevronLeft size={24} /></Link>
            <div className="min-w-0 flex-1 text-center"><p className="truncate text-section">{title0}</p>{opening && <p className="truncate text-meta text-ink-2">{opening}</p>}</div>
            <Menu label={t.common.more} trigger={(p) => <button type="button" aria-label={t.common.more} {...p} className="grid size-11 place-items-center rounded-full active:bg-hover"><MoreVertical size={22} /></button>} items={[{ label: t.board.flip, icon: <RotateCcw {...icon} />, onSelect: flip }, ...items]} />
          </div>
        }
        mine={game?.you ?? null}
        top={<div className="hand:hidden">{top ?? <div className="desk:h-12" />}</div>}
        bottom={<div className="hand:hidden">{bottom ?? <div className="desk:h-12" />}</div>}
        board={<div className="with-eval"><EvalBar score={score} orientation={orientation} mated={mated} /><PlayBoard position={position} orientation={orientation} movable={questioned ? (questioned.phase === 'think' ? questioned.you : null) : guide || reading !== null || !position.hasLegalMove() ? null : 'both'} onMove={onMove} lastMove={shownMove} shapes={shapes} drawable={!questioned} badge={mark} /></div>}
        bar={
          <>
            {tabs && <div className="pb-4">{tabs}</div>}
            {review0 ? reviewPanel : (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="scroll-slim flex min-h-0 flex-1 flex-col overflow-y-auto">
                  {note && <div className="mb-2 shrink-0 rounded-lg bg-raised p-3">{note}</div>}
                  <div className="shrink-0">{enginePanel}{empty}</div>
                  {moves && <TreeView root={tree.root} at={at} review={review} revision={revision} className="min-h-28 flex-1 py-1" />}
                  {annotations}
                </div>
                <div className="mt-auto grid grid-cols-4 pt-1">{steps.map(([label, Glyph, to, off]) => <button key={label} type="button" aria-label={label} disabled={off} onClick={() => go(to)} className="press grid h-13 place-items-center rounded-md active:bg-raised disabled:opacity-35"><Glyph size={26} aria-hidden="true" /></button>)}</div>
              </div>
            )}
          </>
        }
        side={
          <div className="flex min-h-0 flex-1 flex-col hand:hidden">
            <div className="flex min-h-10 items-center gap-2 pb-3"><div className="min-w-0 flex-1"><h1 className="truncate text-section">{title0}</h1>{opening && <p className="truncate text-small text-ink-3">{opening}</p>}</div>{!guide && !running && <HistoryNav ply={ply} last={line.length} go={go} className="-mr-2" />}</div>
            {tabs && <div className="pb-4">{tabs}</div>}
            {review0 ? <>{reviewPanel}{!guide && <div className="pt-2">{footer}</div>}</> : (
              <>
                {enginePanel}
                {note && <div className="my-2 rounded-lg bg-raised p-3">{note}</div>}
                {empty}
                {moves ? <TreeView root={tree.root} at={at} review={review} revision={revision} className="min-h-24 flex-1 py-2" /> : <div className="flex-1" />}
                {annotations}
                <div className="pt-2">{footer}</div>
              </>
            )}
          </div>
        }
      />
      {game && <ShareDialog id={game.id} open={sharing} onClose={() => setSharing(false)} />}
      <ImportDialog open={importing} onClose={() => setImporting(false)} onTree={(made) => void analysis.importTree(made).then((gameId) => router.replace(gameId ? `/analysis/game?id=${gameId}` : '/analysis?board=1', { scroll: false }))} />
      <Dialog open={saving} onClose={() => setSaving(false)} title={t.analysis.save}>
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void analysis.save(title.trim() || t.analysis.untitled).then(() => { toast(t.analysis.saved); setSaving(false); }); }}>
          <Field label={t.analysis.name}>{({ id: field }) => <Input id={field} value={title} maxLength={80} placeholder={t.analysis.untitled} onChange={(e) => setTitle(e.target.value)} />}</Field>
          <Button variant="primary" type="submit" className="justify-self-end">{t.common.save}</Button>
        </form>
      </Dialog>
    </>
  );
}

function pathPosition(root: ReturnType<typeof nodeAt> & object, ply: number): Position { let n = root; for (let i = 0; i < ply && n.children[0]; i++) n = n.children[0]; return n.position; }
/** The engine's choice in the position before `ply`. */
function evaluatedBest(review: Review, ply: number): Move | null {
  const uci = review.evaluations[ply - 1]?.best;
  if (!uci) return null;
  const before = pathPosition(useAnalysis.getState().tree.root, ply - 1);
  return parseUci(before, uci);
}

function EngineLine({ position, score, pv, onPick }: { position: Position; score: Score; pv: string[]; onPick: (index: number) => void }) {
  const locale = useLocale();
  const played = useMemo(() => playLine(position, pv, 12), [position, pv]);
  const first = (position.fullmoves - 1) * 2 + (position.turn === 'w' ? 0 : 1);
  return (
    <li className="flex h-7 items-center gap-2">
      <span className={cx('tabular w-12 shrink-0 rounded-sm px-1.5 py-0.5 text-center font-mono text-meta', score.value >= 0 ? 'bg-brand text-brand-ink' : 'bg-raised text-ink')}>{formatScore(score)}</span>
      <span className="no-scrollbar flex min-w-0 items-center overflow-x-auto whitespace-nowrap text-small text-ink-2">
        {played.moves.map((m, i) => <button key={i} type="button" tabIndex={i ? -1 : 0} onClick={() => onPick(i)} className="rounded-sm px-1 hover:bg-raised hover:text-ink">{(i === 0 || (first + i) % 2 === 0) && <span className="tabular mr-0.5 font-mono text-[11px] text-ink-3">{Math.floor((first + i) / 2) + 1}{(first + i) % 2 ? '…' : '.'}</span>}{localSan(toSan(i ? played.positions[i - 1]! : position, m), locale)}</button>)}
      </span>
    </li>
  );
}

function MoveNote({ move, best, sanBest, onShow }: { move: ReviewedMove; best: Move | null; sanBest: string | null; onShow?: () => void }) {
  const t = useT();
  const locale = useLocale();
  const level = useSettings((s) => s.level);
  const motif = move.explanation?.motif;
  const hint = level === 'simple' && motif ? t.glossary[motif.kind] : undefined;
  return (
    <div className="grid gap-2" aria-live="polite">
      <div className="flex items-center gap-2 text-body">
        <QualityMark quality={move.quality} size={18} />
        <span className="font-medium">{localSan(move.san, locale)}</span>
        <span className="text-ink-2">{move.book ? t.analysis.book : move.forced ? t.analysis.forced : t.analysis.quality[move.quality]}</span>
      </div>
      {motif && <p className="text-small text-ink-2">{t.motif(motif)}{best && sanBest ? ` ${t.analysis.bestWas(sanBest)}.` : ''}</p>}
      {hint && <p className="text-small text-ink-3">{hint}</p>}
      {!motif && move.quality === 'brilliant' && <p className="text-small text-ink-2">{t.analysis.sacrificeNote}</p>}
      {!motif && move.critical && move.quality === 'best' && <p className="text-small text-ink-2">{t.analysis.critical}</p>}
      {onShow && <Button size="sm" icon={<Play size={13} />} onClick={onShow} className="justify-self-start">{move.explanation!.from === 'after' ? t.analysis.show : t.analysis.showBest}</Button>}
    </div>
  );
}
