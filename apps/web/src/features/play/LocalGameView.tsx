'use client';

import type { Move } from '@roque/chess-core';
import { PERSONAS } from '@roque/chess-engine';
import { Box, ChevronsUpDown, Copy, Flag, Handshake, Lightbulb, Maximize2, MoreHorizontal, RotateCcw, Settings2, Square, Undo2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Premove, Shape } from '@roque/ui/board';
import { Button, ButtonLink, IconButton } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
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
import { toggleFullscreen, useFocusMode } from '@/features/game/useFocusMode';
import { useHistoryKeys } from '@/features/game/useHistoryKeys';
import { useT } from '@/i18n';
import { resetEngine, engine } from '@/lib/engine';
import { useLocalGame } from '@/stores/localGame';
import { useSettings } from '@/stores/settings';

const icon = { size: 17, strokeWidth: 1.6 } as const;

export function LocalGameView() {
  const t = useT();
  const router = useRouter();
  const state = useLocalGame();
  const { game, config, clock, outcome, thinking, revision, engineError, mood } = state;
  const settings = useSettings();
  const [ready, setReady] = useState(false);
  const [viewPly, setViewPly] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [premove, setPremove] = useState<Premove | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [quick, setQuick] = useState(false);
  const [hint, setHint] = useState<{ revision: number; shape: Shape } | null>(null);
  const [focus, toggleFocus] = useFocusMode();

  useEffect(() => {
    const store = useLocalGame.getState();
    if (!store.restore()) { router.replace('/play'); return; }
    setReady(true);
    store.resume();
    const onLeave = () => useLocalGame.getState().pause();
    addEventListener('pagehide', onLeave);
    return () => { removeEventListener('pagehide', onLeave); onLeave(); };
  }, [router]);

  const last = game?.ply ?? 0;
  const ply = viewPly === null ? last : Math.min(viewPly, last);
  const live = ply === last;
  const go = useCallback((next: number) => setViewPly(next >= (useLocalGame.getState().game?.ply ?? 0) ? null : next), []);
  const flip = useCallback(() => setFlipped((v) => !v), []);
  useHistoryKeys({ ply, last, go, flip });

  // A premove is played the instant it becomes legal, or dropped.
  const turn = game?.turn;
  useEffect(() => {
    if (!premove || !game || game.outcome || !config?.you || turn !== config.you) return;
    const move = game.position.resolve(premove.from, premove.to, premove.promotion ?? (game.position.needsPromotion(premove.from, premove.to) ? 'q' : undefined));
    setPremove(null);
    if (move) state.move(move);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revision, premove]);

  const moves = useMemo(() => game?.history.map(({ san }) => ({ san })) ?? [], [game, revision]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready || !game || !config) return <div className="game-grid" aria-busy="true"><div className="game-board"><div className="h-12" /><div className="skeleton aspect-square w-full" /></div></div>;

  const persona = config.persona ? PERSONAS[config.persona] : null;
  const you = config.you;
  const base = you ?? (config.autoFlip && !outcome ? game.turn : 'w');
  const orientation = flipped ? (base === 'w' ? 'b' : 'w') : base;
  const position = game.positionAt(ply);
  const shownMove = ply > 0 ? game.history[ply - 1]!.move : null;
  const sides = orientation === 'w' ? (['b', 'w'] as const) : (['w', 'b'] as const);
  const verdict = outcome && resultText(t, outcome, you);
  const canClaim = !outcome && (!you || game.turn === you) && game.claimableDraw() !== null;
  const canTakeBack = !outcome && game.ply > (persona && game.turn === you ? 1 : 0) && !clock;

  const onMove = (move: Move) => { setHint(null); state.move(move); };
  const resign = () => (settings.confirmResign ? setConfirming(true) : state.resign());
  const askHint = async () => {
    const at = revision;
    const { best } = await engine().search({ fen: game.position.toFen(), depth: 14, chess960: game.chess960 }).result;
    const move = best && game.position.resolve((best.charCodeAt(0) - 97) + (best.charCodeAt(1) - 49) * 8, (best.charCodeAt(2) - 97) + (best.charCodeAt(3) - 49) * 8, best[4] as 'q' | undefined);
    if (move && useLocalGame.getState().revision === at) setHint({ revision: at, shape: { from: move.from, to: move.to } });
  };
  const copy = async (text: string) => { await navigator.clipboard.writeText(text); toast(t.common.copied); };
  const again = () => {
    const next = { ...config, you: you ? (you === 'w' ? 'b' : 'w') as 'w' | 'b' : null };
    const me = t.common.you;
    state.begin(next, { you: me, white: persona ? (next.you === 'w' ? me : persona.name) : t.common.white, black: persona ? (next.you === 'b' ? me : persona.name) : t.common.black });
    setViewPly(null); setFlipped(false); setPremove(null);
  };

  const strip = (color: 'w' | 'b') => {
    const isPersona = persona && color !== you;
    const name = isPersona ? persona.name : persona ? t.common.you : color === 'w' ? t.common.white : t.common.black;
    return (
      <PlayerStrip
        color={color} name={name} persona={isPersona ? persona.id : null} position={position}
        note={isPersona ? (thinking ? t.computer.thinking : settings.reactions && mood ? t.reactions[mood][persona.id] : undefined) : undefined}
        clock={clock && <Clock clock={clock} color={color} name={name} warn={color === you} />}
      />
    );
  };

  const menu = (
    <Menu
      label={t.game.options}
      side="top"
      trigger={(props) => <IconButton label={t.game.options} side="end" {...props}><MoreHorizontal {...icon} /></IconButton>}
      items={[
        { label: t.board.flip, icon: <ChevronsUpDown {...icon} />, onSelect: flip },
        { label: settings.view === '3d' ? t.board.view2d : t.board.view3d, icon: settings.view === '3d' ? <Square {...icon} /> : <Box {...icon} />, onSelect: () => settings.set({ view: settings.view === '3d' ? '2d' : '3d' }) },
        { label: focus ? t.game.leaveFocus : t.game.focus, icon: <Maximize2 {...icon} />, onSelect: toggleFocus },
        { label: t.game.fullscreen, icon: <Maximize2 {...icon} />, onSelect: toggleFullscreen },
        { label: t.game.copyFen, icon: <Copy {...icon} />, onSelect: () => void copy(position.toFen()), separated: true },
        ...(persona ? [{ label: t.computer.reactions, icon: null, checked: settings.reactions, onSelect: () => settings.set({ reactions: !settings.reactions }) }] : []),
        { label: t.game.settings, icon: <Settings2 {...icon} />, onSelect: () => setQuick(true) },
      ]}
    />
  );
  const actions = outcome ? (
    <div className="flex flex-1 flex-wrap items-center gap-2">
      <Button variant="primary" onClick={again}>{t.game.rematch}</Button>
      {game.ply >= 2 && <ButtonLink href={`/analysis/game?id=${state.id}`}>{t.game.analyse}</ButtonLink>}
      <Button variant="quiet" onClick={() => { state.close(); router.push(persona ? '/play/computer' : '/play/local'); }}>{t.game.newGame}</Button>
      <span className="ml-auto">{menu}</span>
    </div>
  ) : (
    <div className="flex flex-1 items-center gap-0.5">
      <IconButton label={t.computer.takeback} disabled={!canTakeBack} onClick={state.takeBack}><Undo2 {...icon} /></IconButton>
      {persona && !clock && <IconButton label={t.computer.hint} disabled={game.turn !== you || thinking} onClick={() => void askHint()}><Lightbulb {...icon} /></IconButton>}
      {!persona && <IconButton label={t.game.offerDraw} disabled={game.ply < 2} onClick={state.agreeDraw}><Handshake {...icon} /></IconButton>}
      <IconButton label={t.game.resign} disabled={game.ply < 2} onClick={resign}><Flag {...icon} /></IconButton>
      <IconButton label={t.board.flip} onClick={flip} className="max-[899px]:hidden"><RotateCcw {...icon} /></IconButton>
      <span className="ml-auto">{menu}</span>
    </div>
  );
  const notice = engineError ? (
    <div role="alert" className="flex items-center justify-between gap-3 border-t border-line py-3">
      <span className="grid"><span className="text-body text-danger">{t.computer.engineFailed}</span><span className="text-small text-ink-3">{t.computer.engineFailedHint}</span></span>
      <Button size="sm" onClick={() => { resetEngine(); state.retryEngine(); }}>{t.common.retry}</Button>
    </div>
  ) : canClaim ? (
    <div className="flex items-center justify-between gap-3 border-t border-line py-3"><span className="text-body">{t.end[game.claimableDraw()!]}</span><Button size="sm" onClick={state.claimDraw}>{t.game.claimDraw}</Button></div>
  ) : null;
  const result = verdict && (
    <div role="status" className="grid gap-0.5"><p className="text-section font-medium">{verdict.title}</p><p className="text-small text-ink-3">{verdict.detail}</p></div>
  );

  return (
    <>
      <GameLayout
        top={strip(sides[0])}
        bottom={strip(sides[1])}
        board={
          <PlayBoard
            allow3d
            position={position}
            orientation={orientation}
            movable={outcome || !live ? null : (you ?? 'both')}
            onMove={onMove}
            lastMove={shownMove}
            premove={premove}
            onPremove={settings.premoves && you ? setPremove : undefined}
            shapes={hint && hint.revision === revision && live ? [hint.shape] : undefined}
            drawable
          />
        }
        strip={<MoveList layout="strip" moves={moves} current={ply} onSelect={go} startPly={startPly(game)} className="h-10" />}
        bar={<div className="grid gap-2 px-3 pb-2 pt-1">{result}{notice}<div className="flex">{actions}</div></div>}
        side={
          <div className="flex min-h-0 flex-1 flex-col max-[899px]:hidden">
            {result && <div className="pb-4">{result}</div>}
            <div className="flex items-center justify-between border-b border-line pb-1">
              <h2 className="text-body font-medium">{persona ? persona.name : t.local.title}</h2>
              <HistoryNav ply={ply} last={last} go={go} className="-mr-2" />
            </div>
            <MoveList moves={moves} current={ply} onSelect={go} startPly={startPly(game)} className="min-h-0 flex-1 py-2" />
            {notice}
            <div className="flex border-t border-line pt-3">{actions}</div>
          </div>
        }
      />
      <Dialog open={confirming} onClose={() => setConfirming(false)} title={t.game.resignTitle} footer={<><Button onClick={() => setConfirming(false)}>{t.common.cancel}</Button><Button variant="danger" onClick={() => { setConfirming(false); state.resign(); }}>{t.game.resign}</Button></>}>
        <p className="text-body text-ink-2">{t.game.resignText}</p>
      </Dialog>
      <QuickSettings open={quick} onClose={() => setQuick(false)} />
    </>
  );
}

const startPly = (game: { start: { fullmoves: number; turn: string } }) => (game.start.fullmoves - 1) * 2 + (game.start.turn === 'b' ? 1 : 0);
