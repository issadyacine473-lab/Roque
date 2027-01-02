'use client';

import type { Move } from '@roque/chess-core';
import { PERSONAS } from '@roque/chess-engine';
import { ChevronLeft, ChevronsUpDown, Copy, Flag, Handshake, Lightbulb, Maximize2, MessageSquare, MoreHorizontal, RotateCcw, Settings2, Undo2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Premove, Shape } from '@roque/ui/board';
import { Button, ButtonLink, IconButton } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Menu } from '@/components/ui/Menu';
import { toast } from '@/components/ui/Toast';
import { Clock } from '@/features/game/Clock';
import { GameLayout } from '@/features/game/GameLayout';
import { FeatScene } from '@/features/game/FeatScene';
import { HistoryNav } from '@/features/game/HistoryNav';
import { MoveList } from '@/features/game/MoveList';
import { PlayBoard } from '@/features/game/PlayBoard';
import { PlayerStrip } from '@/features/game/PlayerStrip';
import { QuickSettings } from '@/features/game/QuickSettings';
import { resultText } from '@/features/game/result';
import { ResultSheet } from '@/features/game/ResultSheet';
import { Versus } from '@/features/game/Versus';
import { toggleFullscreen, useFocusMode } from '@/features/game/useFocusMode';
import { ThumbBar } from '@/features/game/ThumbBar';
import { useHistoryKeys } from '@/features/game/useHistoryKeys';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { resetEngine, engine } from '@/lib/engine';
import { useEngineBlocked } from '@/lib/fairPlay';
import { featOf, type Feat } from '@/lib/feat';
import { flight } from '@/lib/flight';
import { personal } from '@/lib/personal';
import { rivalry } from '@/lib/standing';
import { useStored } from '@/lib/useStored';
import { useLocalGame } from '@/stores/localGame';
import { useSettings } from '@/stores/settings';
import { strength } from './strength';

const icon = { size: 20 } as const;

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
  const [sheet, setSheet] = useState(false);
  /** The confrontation is shown once per game, before its first move. */
  const [intro, setIntro] = useState<string | null>(null);
  const [lifted, setLifted] = useState<'flown' | 'faded' | null>(null);
  const [feat, setFeat] = useState<Feat | null>(null);
  const [focus, toggleFocus] = useFocusMode();
  const own = useStored(personal), blocked = useEngineBlocked();

  useEffect(() => {
    const store = useLocalGame.getState();
    if (!store.restore()) { router.replace('/play'); return; }
    setReady(true);
    store.resume();
    const onLeave = () => useLocalGame.getState().pause();
    addEventListener('pagehide', onLeave);
    return () => { removeEventListener('pagehide', onLeave); onLeave(); };
  }, [router]);

  const gameId = state.id, fresh = Boolean(ready && config?.persona && game && game.ply === 0 && !outcome);
  useEffect(() => {
    if (!fresh) return;
    setIntro(gameId); setLifted(null);
    // The duel lifts while its opponent flies to the edge of the board, which answers all along.
    const lift = setTimeout(() => {
      const from = document.querySelector('.versus-foe')?.getBoundingClientRect(), to = document.querySelector<SVGElement>('.game-foe-art');
      setLifted(from && flight(from, to, to) ? 'flown' : 'faded');
    }, 1100), end = setTimeout(() => setIntro(null), 1360);
    return () => { clearTimeout(lift); clearTimeout(end); };
  }, [gameId, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  // The last move is seen first, then the result.
  const ended = Boolean(ready && outcome);
  useEffect(() => {
    if (!ended) { setSheet(false); setFeat(null); return; }
    let here = true;
    const id = setTimeout(() => void featOf(gameId).then((found) => { if (!here) return; if (found) setFeat(found); else setSheet(true); }), 700);
    return () => { here = false; clearTimeout(id); };
  }, [ended, gameId]);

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
    const me = settings.name || t.common.you;
    state.begin(next, { you: me, white: persona ? (next.you === 'w' ? me : persona.name) : t.common.white, black: persona ? (next.you === 'b' ? me : persona.name) : t.common.black });
    setViewPly(null); setFlipped(false); setPremove(null);
  };

  const strip = (color: 'w' | 'b') => {
    const isPersona = persona && color !== you;
    const name = isPersona ? persona.name : persona ? settings.name || t.common.you : color === 'w' ? t.common.white : t.common.black;
    return (
      <PlayerStrip
        color={color} name={name} avatar={persona && !isPersona ? settings.avatar : null} persona={isPersona ? persona.id : null} facing={Boolean(isPersona) && color === sides[0]} position={position} start={game.start}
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
        { label: focus ? t.game.leaveFocus : t.game.focus, icon: <Maximize2 {...icon} />, onSelect: toggleFocus },
        { label: t.game.fullscreen, icon: <Maximize2 {...icon} />, onSelect: toggleFullscreen },
        { label: t.game.copyFen, icon: <Copy {...icon} />, onSelect: () => void copy(position.toFen()), separated: true },
        ...(persona ? [{ label: t.computer.reactions, icon: <MessageSquare {...icon} />, checked: settings.reactions, onSelect: () => settings.set({ reactions: !settings.reactions }) }] : []),
        { label: t.game.settings, icon: <Settings2 {...icon} />, onSelect: () => setQuick(true) },
      ]}
    />
  );
  const openSetup = () => { state.close(); router.push(persona ? '/play/computer' : '/play/local'); };
  const actions = outcome ? (
    <div className="flex flex-1 flex-wrap items-center gap-2">
      <Button variant="primary" onClick={again}>{t.game.rematch}</Button>
      {game.ply >= 2 && <ButtonLink href={`/analysis/game?id=${state.id}`}>{t.game.analyse}</ButtonLink>}
      <Button variant="quiet" onClick={openSetup}>{t.game.newGame}</Button>
      <span className="ml-auto">{menu}</span>
    </div>
  ) : (
    <div className="flex flex-1 items-center gap-0.5">
      <IconButton label={t.computer.takeback} disabled={!canTakeBack} onClick={state.takeBack}><Undo2 {...icon} /></IconButton>
      {persona && !clock && <IconButton label={t.computer.hint} disabled={blocked || game.turn !== you || thinking} onClick={() => void askHint()}><Lightbulb {...icon} /></IconButton>}
      {!persona && <IconButton label={t.game.offerDraw} disabled={game.ply < 2} onClick={state.agreeDraw}><Handshake {...icon} /></IconButton>}
      <IconButton label={t.game.resign} disabled={game.ply < 2} onClick={resign}><Flag {...icon} /></IconButton>
      <IconButton label={t.board.flip} onClick={flip} className="hand:hidden"><RotateCcw {...icon} /></IconButton>
      <span className="ml-auto">{menu}</span>
    </div>
  );
  const thumb = outcome ? <div className="flex gap-2 p-1"><Button variant="primary" size="bar" className="flex-1" onClick={again}>{t.game.rematch}</Button>{game.ply >= 2 && <ButtonLink size="bar" className="flex-1" href={`/analysis/game?id=${state.id}`}>{t.game.analyse}</ButtonLink>}</div> : (
    <ThumbBar actions={[
      { label: t.computer.takeback, short: t.game.bar.takeback, icon: Undo2, run: state.takeBack, disabled: !canTakeBack },
      ...(!persona ? [{ label: t.game.offerDraw, short: t.game.bar.draw, icon: Handshake, run: state.agreeDraw, disabled: game.ply < 2 }] : clock ? [] : [{ label: t.computer.hint, short: t.game.bar.hint, icon: Lightbulb, run: () => void askHint(), disabled: blocked || game.turn !== you || thinking }]),
      { label: t.board.flip, short: t.game.bar.flip, icon: RotateCcw, run: flip },
      { label: t.game.resign, short: t.game.bar.resign, icon: Flag, run: resign, disabled: game.ply < 2 },
    ]} />
  );
  const head = (
    <div className="box-content flex h-14 items-center gap-2 px-2 pt-[env(safe-area-inset-top)]">
      <Link href="/home" aria-label={t.common.close} className="grid size-11 place-items-center rounded-md active:bg-hover"><ChevronLeft size={24} /></Link>
      <h1 className="tabular min-w-0 flex-1 truncate text-center text-section">{persona ? <><span className="sr-only">{t.hub.against(persona.name)}, </span>{config.control ?? t.time.unlimited}</> : t.local.title}</h1>
      <span className="grid size-11 place-items-center">{menu}</span>
    </div>
  );
  const notice = engineError ? (
    <div role="alert" className="flex items-center justify-between gap-3 rounded-lg bg-raised p-3">
      <span className="grid"><span className="text-body text-danger">{t.computer.engineFailed}</span><span className="text-small text-ink-3">{t.computer.engineFailedHint}</span></span>
      <Button size="sm" onClick={() => { resetEngine(); state.retryEngine(); }}>{t.common.retry}</Button>
    </div>
  ) : canClaim ? (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-raised p-3"><span className="text-body">{t.end[game.claimableDraw()!]}</span><Button size="sm" onClick={state.claimDraw}>{t.game.claimDraw}</Button></div>
  ) : null;
  const won = Boolean(you && outcome?.winner === you);
  const result = verdict && <button type="button" onClick={() => setSheet(true)} className="flex w-full items-center gap-3 rounded-md bg-raised px-4 py-3 text-left transition-colors duration-100 hover:bg-hover"><span className="grid flex-1"><span className={cx('headline text-[1.375rem]', won && 'text-accent')}>{verdict.title}</span><span className="text-small text-ink-2">{verdict.detail}</span></span><span className="text-small font-semibold">{t.after.open}</span></button>;

  return (
    <>
      <GameLayout
        head={head} mine={persona ? you : null}
        top={strip(sides[0])}
        bottom={strip(sides[1])}
        board={
          <PlayBoard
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
        bar={<div className="grid gap-1">{result && <div className="px-1 pt-1">{result}</div>}{notice}{thumb}</div>}
        side={
          <div className="flex min-h-0 flex-1 flex-col hand:hidden">
            {result && <div className="pb-4">{result}</div>}
            <div className="flex items-center justify-between pb-1">
              <h2 className="text-section">{t.game.moves}</h2>
              <HistoryNav ply={ply} last={last} go={go} className="-mr-2" />
            </div>
            <MoveList moves={moves} current={ply} onSelect={go} startPly={startPly(game)} className="min-h-0 flex-1 py-2" />
            {notice}
            <div className="flex pt-3">{actions}</div>
          </div>
        }
      />
      {intro && intro === gameId && persona && (
        <Versus
          lifted={lifted}
          label={t.versus.label(settings.name || t.common.you, persona.name)}
          you={{ name: settings.name || t.common.you, avatar: settings.avatar, note: own?.standing.main ? String(own.standing.main.value) : '' }}
          them={{ name: persona.name, persona: persona.id, note: strength(t, persona.id) }}
          control={config.control ?? t.versus.noClock} meeting={own ? t.versus.meetings(rivalry(own.games, persona.id).games) : ''}
        />
      )}
      {feat && <FeatScene feat={feat} onDone={() => { setFeat(null); setSheet(true); }} />}
      {verdict && <ResultSheet open={sheet} onClose={() => setSheet(false)} id={game.ply >= 2 ? state.id : null} title={verdict.title} detail={verdict.detail} won={won} persona={config.persona} onRematch={() => { setSheet(false); again(); }} onNew={openSetup} />}
      <Dialog open={confirming} onClose={() => setConfirming(false)} title={t.game.resignTitle} footer={<><Button onClick={() => setConfirming(false)}>{t.common.cancel}</Button><Button variant="danger" onClick={() => { setConfirming(false); state.resign(); }}>{t.game.resign}</Button></>}>
        <p className="text-body text-ink-2">{t.game.resignText}</p>
      </Dialog>
      <QuickSettings open={quick} onClose={() => setQuick(false)} />
    </>
  );
}

const startPly = (game: { start: { fullmoves: number; turn: string } }) => (game.start.fullmoves - 1) * 2 + (game.start.turn === 'b' ? 1 : 0);
