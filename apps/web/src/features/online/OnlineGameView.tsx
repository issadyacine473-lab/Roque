'use client';

import { Game, parseUci, toUci, type Color, type Move } from '@roque/chess-core';
import type { Premove } from '@roque/ui/board';
import { ChevronLeft, ChevronsUpDown, Copy, Flag, Handshake, Maximize2, MoreHorizontal, RotateCcw, Settings2, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, ButtonLink, IconButton } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Lost } from '@/components/ui/Lost';
import { Menu } from '@/components/ui/Menu';
import { toast } from '@/components/ui/Toast';
import { Clock } from '@/features/game/Clock';
import { GameLayout } from '@/features/game/GameLayout';
import { HistoryNav } from '@/features/game/HistoryNav';
import { MoveList } from '@/features/game/MoveList';
import { PlayBoard } from '@/features/game/PlayBoard';
import { PlayerStrip } from '@/features/game/PlayerStrip';
import { QuickSettings } from '@/features/game/QuickSettings';
import { resultText } from '@/features/game/result';
import { ResultSheet } from '@/features/game/ResultSheet';
import { toggleFullscreen, useFocusMode } from '@/features/game/useFocusMode';
import { ThumbBar } from '@/features/game/ThumbBar';
import { useHistoryKeys } from '@/features/game/useHistoryKeys';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { play as sound, playMove } from '@/lib/sound';
import { claimAt, online, slow, useOnline, type OnlineGame } from '@/stores/online';
import { useSettings } from '@/stores/settings';
import { nameOf, playerHref } from '@/features/people/parts';
import { keepOnline } from './keep';

const icon = { size: 20 } as const;

/** A game held by the server. This screen shows what it says and asks; it decides nothing. */
export function OnlineGameView() {
  const t = useT(), router = useRouter(), id = useSearchParams().get('id') ?? '';
  const held = useOnline((s) => s.games[id]), missing = useOnline((s) => s.missing[id]), status = useOnline((s) => s.status), offset = useOnline((s) => s.offset);
  const settings = useSettings();
  const [viewPly, setViewPly] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [premove, setPremove] = useState<Premove | null>(null);
  const [confirming, setConfirming] = useState(false), [quick, setQuick] = useState(false), [sheet, setSheet] = useState(false);
  const [focus, toggleFocus] = useFocusMode();

  useEffect(() => { if (!id) return; online.join(id); return () => online.leave(id); }, [id]);
  useEffect(() => { setViewPly(null); setFlipped(false); setPremove(null); setSheet(false); }, [id]);

  const view = held?.view, pending = held?.pending ?? null;
  const key = view ? `${view.id}:${view.moves.length}:${pending?.uci ?? ''}` : '';
  // Replayed from the server's moves, with the one just played here shown at once.
  const game = useMemo(() => {
    if (!view) return null;
    const replay = Game.fromUci(view.moves, { fen: view.startFen, chess960: view.variant === 'chess960' });
    const own = pending && pending.ply === view.moves.length ? parseUci(replay.position, pending.uci) : null;
    if (own) replay.play(own);
    return replay;
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const last = game?.ply ?? 0, lastRef = useRef(last);
  lastRef.current = last;
  const ply = viewPly === null ? last : Math.min(viewPly, last), atEnd = ply === last;
  const go = useCallback((next: number) => setViewPly(next >= lastRef.current ? null : next), []);
  const flip = useCallback(() => setFlipped((v) => !v), []);
  useHistoryKeys({ ply, last, go, flip });

  // Sounds follow the board, not the messages: a move played here is heard once.
  const heard = useRef<{ id: string; ply: number } | null>(null);
  useEffect(() => {
    if (!game || !id) return;
    const before = heard.current;
    heard.current = { id, ply: last };
    if (before?.id !== id || last !== before.ply + 1) return;
    const { move } = game.history[last - 1]!, from = game.positionAt(last - 1);
    playMove({ capture: from.isCapture(move), castle: move.castle !== undefined, check: game.position.inCheck(), promotion: move.promotion !== undefined });
  }, [game, id, last]);

  const over = view?.status === 'ended', you = held?.you ?? null, turn = game?.turn;
  const wasLive = useRef(false), loaded = Boolean(view);
  useEffect(() => {
    if (loaded && !over) { wasLive.current = true; return; }
    if (!over || !you || !wasLive.current) return;
    wasLive.current = false;
    sound('end');
    const timer = setTimeout(() => setSheet(true), 700);
    return () => clearTimeout(timer);
  }, [over, you, loaded]);

  const canMove = Boolean(view && !over && you && !pending && turn === you);
  useEffect(() => {
    if (!premove || !game || !canMove) return;
    const move = game.position.resolve(premove.from, premove.to, premove.promotion ?? (game.position.needsPromotion(premove.from, premove.to) ? 'q' : undefined));
    setPremove(null);
    if (move) online.move(id, toUci(move, game.chess960));
  }, [premove, game, canMove, id]);

  const moves = useMemo(() => game?.history.map(({ san }) => ({ san })) ?? [], [game]);
  const claimSeconds = useClaim(held ?? null);

  if (!id || missing) return <Lost title={t.game.notFound} />;
  if (!view || !game) return <div className="game-grid" aria-busy="true"><div className="game-board"><div className="h-12" /><div className="skeleton aspect-square w-full" /></div></div>;

  const other: Color | null = you && (you === 'w' ? 'b' : 'w');
  const base = you ?? 'w', orientation: Color = flipped ? (base === 'w' ? 'b' : 'w') : base;
  const position = game.positionAt(ply), sides: Color[] = orientation === 'w' ? ['b', 'w'] : ['w', 'b'];
  const sideOf = (color: Color) => (color === 'w' ? view.white : view.black);
  const nameFor = (color: Color) => (color === you && sideOf(color).guest ? settings.name || t.common.you : nameOf(t, sideOf(color)));
  const title = other ? t.hub.against(nameFor(other)) : `${nameFor('w')}, ${nameFor('b')}`;
  const verdict = over && view.outcome ? resultText(t, view.outcome as { result: string; winner: Color | null; reason: string | null }, you) : null;
  const won = Boolean(you && view.outcome?.winner === you);
  const early = view.moves.length < 2, offered = Boolean(other && view.drawOffer === other), mine = Boolean(you && view.drawOffer === you);
  const claimable = !over && you && turn === you && !pending ? game.claimableDraw() : null;
  const rematchAsked = Boolean(you && view.rematchOffer === you), rematchWanted = Boolean(other && view.rematchOffer === other);

  const onMove = (move: Move) => online.move(id, toUci(move, game.chess960));
  const act = (message: Parameters<typeof online.act>[0]) => void online.act(message);
  const resign = () => (settings.confirmResign ? setConfirming(true) : act({ t: 'resign', game: id }));
  const draw = () => act({ t: 'offerDraw', game: id });
  const rematch = () => act({ t: 'rematch', game: id, accept: true });
  const copy = async () => { await navigator.clipboard.writeText(position.toFen()); toast(t.common.copied); };
  const rematchLabel = rematchWanted ? t.game.rematchAccept : rematchAsked ? t.game.rematchOffered : t.game.rematch;
  const kept = view.moves.length >= 2 && you;
  const analyse = async () => { if (await keepOnline(t, nameFor(you ?? 'w'), held)) router.push(`/analysis/game?id=${id}`); };

  const strip = (color: Color) => {
    const player = sideOf(color), here = !held.seen || Date.now() + offset - held.seen[color] < 20_000, change = view.ratingChange?.[color];
    return (
      <PlayerStrip
        color={color} name={nameFor(color)} avatar={color === you ? settings.avatar : player.avatar ?? null} rating={change?.after ?? player.rating} provisional={player.provisional} position={position}
        online={color === you || over || (!you && !held.seen) ? undefined : here}
        note={color === you && status !== 'online' ? t.game.reconnecting : change ? `${change.after >= change.before ? '+' : '−'}${Math.abs(change.after - change.before)}` : !over && !here && you && color !== you && !slow(view.timeControl) ? (claimSeconds ? t.game.claimIn(claimSeconds) : t.game.opponentAway) : undefined}
        clock={<Clock clock={view.clock} color={color} name={nameFor(color)} warn={color === you} offset={offset} />}
      />
    );
  };
  const menu = (
    <Menu
      label={t.game.options} side="top"
      trigger={(props) => <IconButton label={t.game.options} side="end" {...props}><MoreHorizontal {...icon} /></IconButton>}
      items={[
        { label: t.board.flip, icon: <ChevronsUpDown {...icon} />, onSelect: flip },
        { label: focus ? t.game.leaveFocus : t.game.focus, icon: <Maximize2 {...icon} />, onSelect: toggleFocus },
        { label: t.game.fullscreen, icon: <Maximize2 {...icon} />, onSelect: toggleFullscreen },
        ...(over || !you ? [{ label: t.game.copyFen, icon: <Copy {...icon} />, onSelect: () => void copy(), separated: true }] : []),
        { label: t.game.settings, icon: <Settings2 {...icon} />, onSelect: () => setQuick(true) },
        ...(other && !sideOf(other).guest && sideOf(other).name ? [{ label: t.people.report, icon: <Flag {...icon} />, onSelect: () => router.push(playerHref(sideOf(other).name)), separated: true }] : []),
      ]}
    />
  );
  const leave = early ? { label: t.game.abort, glyph: X, run: () => act({ t: 'abort', game: id }) } : { label: t.game.resign, glyph: Flag, run: resign };
  const actions = over || !you ? (
    <div className="flex flex-1 flex-wrap items-center gap-2">
      {you && <Button variant="primary" disabled={rematchAsked || Boolean(view.rematchId)} onClick={rematch}>{rematchLabel}</Button>}
      {kept && over && <ButtonLink href={`/analysis/game?id=${id}`}>{t.game.analyse}</ButtonLink>}
      {over && !you && view.moves.length >= 2 && <Button onClick={() => void analyse()}>{t.game.analyse}</Button>}
      <ButtonLink variant="quiet" href="/play">{t.game.newGame}</ButtonLink>
      <span className="ml-auto">{menu}</span>
    </div>
  ) : (
    <div className="flex flex-1 items-center gap-0.5">
      <IconButton label={t.game.offerDraw} disabled={early || mine} onClick={draw}><Handshake {...icon} /></IconButton>
      <IconButton label={leave.label} onClick={leave.run}><leave.glyph {...icon} /></IconButton>
      <IconButton label={t.board.flip} onClick={flip}><RotateCcw {...icon} /></IconButton>
      <span className="ml-auto">{menu}</span>
    </div>
  );
  const thumb = over || !you ? (
    <div className="flex gap-2 p-1">
      {you ? <Button variant="primary" size="bar" className="flex-1" disabled={rematchAsked || Boolean(view.rematchId)} onClick={rematch}>{rematchLabel}</Button> : <ButtonLink variant="primary" size="bar" className="flex-1" href="/play">{t.front.play}</ButtonLink>}
      {over && !you && view.moves.length >= 2 && <Button size="bar" className="flex-1" onClick={() => void analyse()}>{t.game.analyse}</Button>}
      {kept && over && <ButtonLink size="bar" className="flex-1" href={`/analysis/game?id=${id}`}>{t.game.analyse}</ButtonLink>}
    </div>
  ) : (
    <ThumbBar actions={[
      { label: mine ? t.game.drawOffered : t.game.offerDraw, short: t.game.bar.draw, icon: Handshake, run: draw, disabled: early || mine, on: mine },
      { label: t.board.flip, short: t.game.bar.flip, icon: RotateCcw, run: flip },
      { label: leave.label, short: early ? t.game.bar.abort : t.game.bar.resign, icon: leave.glyph, run: leave.run },
    ]} />
  );
  const ask = (text: string, yes: [string, () => void], no?: [string, () => void]) => <div role="status" className="flex items-center justify-between gap-3 rounded-lg bg-raised p-3"><span className="text-body">{text}</span><span className="flex shrink-0 gap-2">{no && <Button size="sm" variant="quiet" onClick={no[1]}>{no[0]}</Button>}<Button size="sm" variant="primary" onClick={yes[1]}>{yes[0]}</Button></span></div>;
  const answer = (accept: boolean) => act({ t: 'answerDraw', game: id, accept });
  const notice = over ? (rematchWanted ? ask(t.game.rematchIncoming, [t.game.accept, rematch], [t.game.decline, () => act({ t: 'rematch', game: id, accept: false })]) : null)
    : offered ? ask(t.game.drawIncoming, [t.game.accept, () => answer(true)], [t.game.decline, () => answer(false)])
    : claimSeconds === 0 && you ? ask(t.game.opponentAway, [t.game.claimWin, () => act({ t: 'claimAbandon', game: id })])
    : claimable ? ask(t.end[claimable], [t.game.claimDraw, () => act({ t: 'claimDraw', game: id })])
    : early && you && !slow(view.timeControl) ? <p className="px-1 text-small text-ink-2">{t.game.firstMove}</p> : null;
  const result = verdict && <button type="button" onClick={() => setSheet(true)} className="flex w-full items-center gap-3 rounded-md bg-raised px-4 py-3 text-left transition-colors duration-100 hover:bg-hover"><span className="grid flex-1"><span className={cx('headline text-[1.375rem]', won && 'text-accent')}>{verdict.title}</span><span className="text-small text-ink-2">{verdict.detail}</span></span>{you && <span className="text-small font-semibold">{t.after.open}</span>}</button>;

  return (
    <>
      <GameLayout
        mine={you}
        head={
          <div className="box-content flex h-14 items-center gap-2 px-2 pt-[env(safe-area-inset-top)]">
            <Link href="/play" aria-label={t.common.close} className="grid size-11 place-items-center rounded-md active:bg-hover"><ChevronLeft size={24} /></Link>
            <h1 className="min-w-0 flex-1 truncate text-center text-section">{title}</h1>
            <span className="grid size-11 place-items-center">{menu}</span>
          </div>
        }
        top={strip(sides[0]!)}
        bottom={strip(sides[1]!)}
        board={
          <PlayBoard
            position={position} orientation={orientation} movable={over || !atEnd || !you || pending ? null : you} onMove={onMove}
            lastMove={ply > 0 ? game.history[ply - 1]!.move : null} premove={premove} onPremove={settings.premoves && you && !over ? setPremove : undefined} drawable
          />
        }
        strip={<MoveList layout="strip" moves={moves} current={ply} onSelect={go} startPly={0} className="h-10" />}
        bar={<div className="grid gap-1">{result && <div className="px-1 pt-1">{result}</div>}{notice}{thumb}</div>}
        side={
          <div className="flex min-h-0 flex-1 flex-col hand:hidden">
            {result && <div className="pb-4">{result}</div>}
            <div className="flex items-center justify-between pb-1"><h2 className="min-w-0 truncate text-section">{title}</h2><HistoryNav ply={ply} last={last} go={go} className="-mr-2" /></div>
            <MoveList moves={moves} current={ply} onSelect={go} startPly={0} className="min-h-0 flex-1 py-2" />
            {notice}
            <div className="flex pt-3">{actions}</div>
          </div>
        }
      />
      {verdict && you && <ResultSheet open={sheet} onClose={() => setSheet(false)} id={kept ? id : null} title={verdict.title} detail={verdict.detail} won={won} persona={null} rematch={rematchLabel} rematchDisabled={rematchAsked || Boolean(view.rematchId)} onRematch={rematch} newHref="/play" />}
      <Dialog open={confirming && !over} onClose={() => setConfirming(false)} title={t.game.resignTitle} footer={<><Button onClick={() => setConfirming(false)}>{t.common.cancel}</Button><Button variant="danger" onClick={() => { setConfirming(false); act({ t: 'resign', game: id }); }}>{t.game.resign}</Button></>}>
        <p className="text-body text-ink-2">{t.game.resignText}</p>
      </Dialog>
      <QuickSettings open={quick} onClose={() => setQuick(false)} />
    </>
  );
}

/** Whole seconds before an absent opponent's game can be claimed; null while they are here. */
function useClaim(game: OnlineGame | null): number | null {
  const offset = useOnline((s) => s.offset), [now, setNow] = useState(() => Date.now());
  const at = game && claimAt(game, now + offset);
  useEffect(() => { if (!game || game.view.status === 'ended') return; const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, [game]);
  return at === null ? null : Math.max(0, Math.ceil((at - now - offset) / 1000));
}
