'use client';

import { playLine, turningPoints, type Review, type ReviewedMove } from '@roque/analysis';
import { mainline, Game, nodeAt, parseSan, parseUci, pathTo, toSan, type Color, type Move, type Position } from '@roque/chess-core';
import { formatScore, winPercent, type Score } from '@roque/chess-engine';
import type { PersonaId } from '@roque/chess-engine';
import { Cpu, Download, MoreHorizontal, Pencil, Play, RotateCcw, Save, Trash2, Upload } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Shape } from '@roque/ui/board';
import { Button, ButtonLink, IconButton } from '@/components/ui/Button';
import { cardClass } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { Menu } from '@/components/ui/Menu';
import { Segmented } from '@/components/ui/Segmented';
import { toast } from '@/components/ui/Toast';
import { GameLayout } from '@/features/game/GameLayout';
import { HistoryNav } from '@/features/game/HistoryNav';
import { PlayBoard } from '@/features/game/PlayBoard';
import { PlayerStrip } from '@/features/game/PlayerStrip';
import { useHistoryKeys } from '@/features/game/useHistoryKeys';
import { CLASSICS } from '@/features/training/content/history';
import { useText } from '@/features/training/parts';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { identify, openingBook, openingName } from '@/lib/openings';
import { localSan } from '@/lib/san';
import { playMove } from '@/lib/sound';
import { useLineBlocked } from '@/lib/fairPlay';
import { useSettings } from '@/stores/settings';
import { AdvantageChart } from './AdvantageChart';
import { EvalBar } from './EvalBar';
import { ImportDialog } from './ImportDialog';
import { NOTABLE, QualityMark } from './quality';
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
  const [demo, setDemo] = useState<{ base: string; line: string[]; step: number } | null>(null);

  const id = params.get('id');
  const fen = params.get('fen');
  const studyId = params.get('study');
  const wantsImport = params.get('import');
  const startPly = params.get('ply');
  const classic = CLASSICS.find((c) => c.id === params.get('classic')) ?? null;
  useEffect(() => {
    let live = true;
    void (async () => {
      if (mode === 'game') { const ok = id !== null && await analysis.openGame(id); if (live) setMissing(!ok); if (ok && startPly) { const s = useAnalysis.getState(); let n = s.tree.root; for (let i = 0; i < Number(startPly) && n.children[0]; i++) n = n.children[0]; analysis.go(n.id); } }
      else if (studyId) { const ok = await analysis.openStudy(studyId); if (live) setMissing(!ok); }
      else if (classic) { analysis.reset(); const g = new Game(); for (const san of classic.moves.split(' ')) g.play(parseSan(g.position, san)!); analysis.insert('', g.history.map((h) => h.uci)); }
      else if (fen || useAnalysis.getState().game || useAnalysis.getState().study) { try { analysis.reset(fen ?? undefined); } catch { analysis.reset(); } }
      if (live && wantsImport) setImporting(true);
    })();
    return () => { live = false; };
  }, [mode, id, fen, studyId, wantsImport, startPly, classic]);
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
  const go = useCallback((next: number) => { setDemo(null); analysis.go(next <= 0 ? '' : (line[Math.min(next, line.length) - 1]?.id ?? '')); }, [line]);
  const flip = useCallback(() => setFlipped((v) => !v), []);
  useHistoryKeys({ ply, last: line.length, go, flip });

  const uciPath = path.map((n) => n.uci).join(' ');
  useEffect(() => {
    if (!uciPath || tree.chess960 || tree.headers.FEN) { setOpening(''); return; }
    void openingBook().then((b) => { const { opening: o } = identify(b, uciPath.split(' ')); if (o) setOpening(`${openingName(o.name, locale)}`); }).catch(() => undefined);
  }, [uciPath, tree, locale]);

  const judged = review && onMain && ply > 0 ? review.moves[ply - 1]! : null;
  const evaluated = review && onMain ? review.evaluations[ply] : null;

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

  const position: Position = demo && demoLine && demo.step ? demoLine.positions[demo.step - 1]! : demo && demoBase ? demoBase.position : node.position;
  const shownMove: Move | null = demo ? (demo.step ? demoLine!.moves[demo.step - 1]! : null) : node.move;
  const { live, failed: engineFailed, retry } = useEngineLines(position, { enabled: engineOn && !busy && !running, depth: engineDepth, count: engineLines, chess960: tree.chess960 });
  const score: Score | null = live?.lines[0]?.score ?? (demo ? null : (evaluated?.score ?? null));
  const mated = position.isCheckmate() ? position.turn : null;
  const orientation: Color = (game?.you === 'b') !== flipped ? 'b' : 'w';

  const values = useMemo(() => review?.evaluations.map((e, i) => { const p = i ? pathPosition(tree.root, i) : tree.root.position; return p.isCheckmate() ? (p.turn === 'w' ? 0 : 100) : winPercent(e.score); }) ?? [], [review, tree]);

  const best = !demo && engineOn && live?.lines[0]?.pv[0] ? parseUci(position, live.lines[0].pv[0]) : null;
  const betterMove = !demo && judged?.explanation && evaluatedBest(review!, ply);
  const shapes: Shape[] = best ? [{ from: best.from, to: best.to }] : [];

  const onMove = (move: Move) => {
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
  const note = demo ? (
    <div className="flex items-center justify-between gap-3">
      <p className="flex min-w-0 flex-wrap gap-x-1.5 text-small text-ink-2">{demoLine?.moves.map((m, i) => <span key={i} className={i < demo.step ? 'text-ink' : 'text-ink-3'}>{localSan(toSan(i ? demoLine.positions[i - 1]! : demoBase!.position, m), locale)}</span>)}</p>
      <Button size="sm" className="shrink-0" onClick={() => setDemo(null)}>{t.analysis.backToGame}</Button>
    </div>
  ) : judged ? <MoveNote move={judged} best={betterMove || null} sanBest={betterMove ? localSan(toSan(path.at(-2)?.position ?? tree.root.position, betterMove), locale) : null} onShow={judged.explanation?.line.length ? () => startDemo(judged) : undefined} /> : null;

  const enginePanel = (
    <section aria-label={t.analysis.engine} className="pb-2">
      <div className="flex h-9 items-center gap-2">
        <button type="button" role="switch" aria-checked={engineOn && !busy} disabled={busy} onClick={() => set({ engineOn: !engineOn })} className={cx('-ml-1.5 flex h-7 items-center gap-2 rounded-sm px-1.5 text-small transition-colors duration-100 hover:bg-raised disabled:opacity-60', engineOn && !busy ? 'text-ink' : 'text-ink-3')}><Cpu size={15} className={engineOn && !busy ? 'text-accent' : ''} />{engineOn ? t.analysis.engine : t.analysis.engineOn}</button>
        {engineOn && !busy && <span className="tabular font-mono text-meta text-ink-3">{live ? t.analysis.depthOf(live.depth) : position.hasLegalMove() ? t.analysis.waiting : t.analysis.terminal}</span>}
        {engineOn && !busy && (
          <span className="ml-auto flex gap-1">
            <Menu label={t.analysis.depth} trigger={(p) => <button type="button" {...p} className="h-7 rounded-sm px-2 text-small text-ink-3 hover:bg-raised hover:text-ink">{t.analysis.lineCount(engineLines)}</button>}
              items={[...[1, 2, 3, 5].map((count) => ({ label: t.analysis.lineCount(count), icon: null, checked: engineLines === count, onSelect: () => set({ engineLines: count }) })), ...[16, 20, 24, 30].map((d, i) => ({ label: t.analysis.depthOf(d), icon: null, checked: engineDepth === d, separated: i === 0, onSelect: () => set({ engineDepth: d }) }))]} />
          </span>
        )}
      </div>
      {busy ? <p className="text-small text-ink-3">{t.analysis.locked} {t.analysis.lockedHint}</p> : engineFailed ? <div className="flex items-center justify-between gap-3"><p role="alert" className="text-small text-danger">{t.computer.engineFailed}. {t.computer.engineFailedHint}</p><Button size="sm" onClick={retry}>{t.common.retry}</Button></div> : engineOn && (
        <ol style={{ minHeight: position.hasLegalMove() ? engineLines * 28 : 0 }}>
          {live?.lines.map((l, i) => <EngineLine key={i} position={position} score={l.score} pv={l.pv} onPick={(index) => { if (demo) return; const end = analysis.insert(at, l.pv.slice(0, index + 1)); analysis.go(end); }} />)}
        </ol>
      )}
    </section>
  );

  const reviewPanel = game && (running ? (
    <div className="grid gap-2 py-3" role="status">
      <div className="flex items-center justify-between text-small"><span>{t.analysis.running} <span className="tabular ml-1 font-mono text-ink-3">{t.analysis.progress(running.done, running.total)}</span></span><Button size="sm" variant="quiet" onClick={analysis.stop}>{t.analysis.stop}</Button></div>
      <div className="h-1 overflow-hidden rounded-[2px] bg-hover"><div className="h-full bg-accent transition-[width] duration-200" style={{ width: `${(running.done / running.total) * 100}%` }} /></div>
    </div>
  ) : review ? (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 py-3">
      <AdvantageChart review={review} values={values} ply={onMain ? ply : 0} go={go} />
      <Summary review={review} white={game.white.name} black={game.black.name} />
    </div>
  ) : (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
      <Segmented label={t.analysis.depth} value={String(reviewDepth)} onChange={(v) => set({ reviewDepth: Number(v) })} options={[12, 16, 20].map((d) => ({ value: String(d), label: t.analysis.depths[d]! }))} />
      <Button variant="primary" disabled={busy} onClick={() => void analysis.run(reviewDepth)}>{t.analysis.run}</Button>
      {failed && <p role="alert" className="w-full text-small text-danger">{t.computer.engineFailed}. {t.computer.engineFailedHint}</p>}
    </div>
  ));

  const menu = (
    <Menu label={t.common.more} side="top" trigger={(p) => <IconButton label={t.common.more} side="end" {...p}><MoreHorizontal {...icon} /></IconButton>} items={[
      { label: t.analysis.importTitle, icon: <Upload {...icon} />, onSelect: () => setImporting(true) },
      { label: t.analysis.editor, icon: <Pencil {...icon} />, onSelect: () => router.push(`/analysis/editor?fen=${encodeURIComponent(position.toFen())}`) },
      { label: t.analysis.copyPgn, icon: <Save {...icon} />, separated: true, onSelect: () => void copy(analysis.pgn()) },
      { label: t.analysis.downloadPgn, icon: <Download {...icon} />, onSelect: download },
      { label: t.analysis.copyFen, icon: <Save {...icon} />, onSelect: () => void copy(position.toFen()) },
      ...(review && !running ? [{ label: t.analysis.again, icon: <RotateCcw {...icon} />, separated: true, onSelect: () => void analysis.run(20) }] : []),
      ...(at ? [...(onMain ? [] : [{ label: t.analysis.promote, icon: null, separated: true, onSelect: () => analysis.promote(at) }]), { label: t.analysis.deleteLine, icon: <Trash2 {...icon} />, separated: onMain, onSelect: () => analysis.remove(at) }] : []),
    ]} />
  );
  const footer = (
    <div className="flex items-center gap-0.5">
      <IconButton label={t.board.flip} onClick={flip}><RotateCcw {...icon} /></IconButton>
      <IconButton label={t.analysis.note} disabled={!at} active={noting && Boolean(at)} onClick={() => setNoting((v) => !v)}><Pencil {...icon} /></IconButton>
      <Button size="sm" variant="quiet" onClick={() => { setTitle(study?.title ?? (game ? `${game.white.name}, ${game.black.name}` : opening || '')); setSaving(true); }}>{t.common.save}</Button>
      <span className="ml-auto">{menu}</span>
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
  const heading = (
    <div className="min-w-0 flex-1"><h1 className="truncate text-section">{study?.title ?? (game ? (game.title && game.source === 'import' ? game.title : t.analysis.title) : classic ? text(classic.title) : t.analysis.free)}</h1>{opening && <p className="truncate text-small text-ink-3">{opening}</p>}</div>
  );

  return (
    <>
      <GameLayout
        mine={game?.you ?? null}
        top={top ?? <div className="desk:h-12" />}
        bottom={bottom ?? <div className="desk:h-12" />}
        board={<div className="with-eval"><EvalBar score={score} orientation={orientation} mated={mated} /><PlayBoard position={position} orientation={orientation} movable={position.hasLegalMove() ? 'both' : null} onMove={onMove} lastMove={shownMove} shapes={shapes} drawable badge={!demo && judged && shownMove && (NOTABLE.has(judged.quality) || judged.quality === 'best') ? { square: shownMove.to, node: <QualityMark quality={judged.quality} size={22} /> } : null} /></div>}
        bar={
          <div className="grid grid-cols-[minmax(0,1fr)] gap-1 p-3">
            <div className="flex items-center gap-2">{heading}<HistoryNav ply={ply} last={line.length} go={go} className="-mr-2" /></div>
            {note && <div className="my-2 rounded-lg bg-raised p-3">{note}</div>}
            {reviewPanel}{enginePanel}{empty}
            {moves && <TreeView root={tree.root} at={at} review={review} revision={revision} className="max-h-72 py-2" />}
            {annotations}{footer}
          </div>
        }
        side={
          <div className="flex min-h-0 flex-1 flex-col hand:hidden">
            <div className="flex items-center gap-2 pb-1">{heading}<HistoryNav ply={ply} last={line.length} go={go} className="-mr-2" /></div>
            {enginePanel}{reviewPanel}
            {note && <div className="my-2 rounded-lg bg-raised p-3">{note}</div>}
            {empty}
            {moves ? <TreeView root={tree.root} at={at} review={review} revision={revision} className="min-h-24 flex-1 py-2" /> : <div className="flex-1" />}
            {annotations}
            <div className="pt-2">{footer}</div>
          </div>
        }
      />
      {review && game && <Turning review={review} go={(p) => { go(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
      <ImportDialog open={importing} onClose={() => setImporting(false)} onTree={(made) => void analysis.importTree(made).then((gameId) => router.replace(gameId ? `/analysis/game?id=${gameId}` : '/analysis', { scroll: false }))} />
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

function Summary({ review, white, black }: { review: Review; white: string; black: string }) {
  const t = useT();
  const pct = (v: number | null) => (v === null ? '–' : `${v.toFixed(1).replace('.', ',')}`);
  return (
    <table className="w-full text-small">
      <thead className="sr-only"><tr><th>{t.analysis.summary}</th><th>{white}</th><th>{black}</th></tr></thead>
      <tbody className="[&_td]:py-0.5 [&_td]:text-right [&_td]:font-semibold [&_td]:tabular-nums [&_th]:py-0.5 [&_th]:text-left [&_th]:font-normal [&_th]:text-ink-3">
        <tr><th scope="row">{t.analysis.accuracy}</th><td className="w-20 text-body text-ink">{pct(review.white.accuracy)}</td><td className="w-20 text-body text-ink">{pct(review.black.accuracy)}</td></tr>
        <tr title={t.analysis.acplUnit}><th scope="row">{t.analysis.acpl}</th><td className="text-ink-2">{review.white.acpl === null ? '–' : Math.round(review.white.acpl)}</td><td className="text-ink-2">{review.black.acpl === null ? '–' : Math.round(review.black.acpl)}</td></tr>
      </tbody>
    </table>
  );
}

/** Under the board: the full tally, and the moments that decided the game. */
function Turning({ review, go }: { review: Review; go: (ply: number) => void }) {
  const t = useT();
  const locale = useLocale();
  const moments = turningPoints(review);
  const rows = (['brilliant', 'best', 'excellent', 'good', 'inaccuracy', 'miss', 'mistake', 'blunder'] as const).filter((q) => review.white.counts[q] + review.black.counts[q] > 0);
  const phase = (v: { accuracy: number | null }) => (v.accuracy === null ? '–' : Math.round(v.accuracy));
  return (
    <div className="mx-auto grid max-w-6xl gap-x-6 gap-y-8 px-4 pb-16 pt-6 desk:grid-cols-2 desk:px-8">
      <section aria-labelledby="turning"><h2 id="turning" className="headline mb-3 text-[1.375rem] leading-7 desk:text-[1.5rem]">{t.analysis.turning}</h2><div className={cx(cardClass, 'p-2')}>
        {moments.length === 0 && <p className="p-3 text-ink-2">{t.analysis.turningNone}</p>}
        <ol>{moments.map((m) => (
          <li key={m.ply}><button type="button" onClick={() => go(m.ply)} className="grid w-full grid-cols-[24px_6rem_1fr] items-start gap-3 rounded-md px-3 py-3 text-left transition-colors duration-100 hover:bg-raised">
            <QualityMark quality={m.quality} size={22} label={t.analysis.quality[m.quality]} />
            <span className="font-semibold"><span className="tabular mr-1 text-small font-normal text-ink-3">{Math.ceil(m.ply / 2)}{m.ply % 2 ? '.' : '…'}</span>{localSan(m.san, locale)}</span>
            <span className="text-small text-ink-2">{m.explanation ? t.motif(m.explanation.motif) : m.quality === 'brilliant' ? t.analysis.sacrificeNote : ''}</span>
          </button></li>
        ))}</ol></div>
      </section>
      <section aria-labelledby="tally"><h2 id="tally" className="headline mb-3 text-[1.375rem] leading-7 desk:text-[1.5rem]">{t.analysis.moves}</h2><div className={cx(cardClass, 'px-5 py-3')}>
        <table className="w-full text-body">
          <thead className="text-small text-ink-3"><tr><th className="py-2 text-left font-normal" /><th className="w-20 py-2 text-right font-normal">{t.common.white}</th><th className="w-20 py-2 text-right font-normal">{t.common.black}</th></tr></thead>
          <tbody className="[&_td]:text-right [&_td]:font-semibold [&_td]:tabular-nums [&_th]:text-left [&_th]:font-normal">
            {rows.map((q) => <tr key={q}><th scope="row" className="flex items-center gap-3 py-2"><QualityMark quality={q} size={20} />{t.analysis.quality[q]}</th><td>{review.white.counts[q]}</td><td>{review.black.counts[q]}</td></tr>)}
            {(['opening', 'middlegame', 'endgame'] as const).filter((p) => review.white.phases[p].moves + review.black.phases[p].moves > 0).map((p) => <tr key={p} className="border-t border-line text-ink-2"><th scope="row" className="py-2">{t.analysis.accuracy}, {t.analysis.phase[p].toLowerCase()}</th><td>{phase(review.white.phases[p])}</td><td>{phase(review.black.phases[p])}</td></tr>)}
          </tbody>
        </table>
        <p className="mt-4 text-small"><Link href="/method" className="text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink">{t.analysis.method}</Link></p></div>
      </section>
    </div>
  );
}
