'use client';

import { Game, parseUci, type Move } from '@roque/chess-core';
import { toCentipawns } from '@roque/chess-engine';
import { Check, RotateCcw, Undo2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Button, ButtonLink, IconButton } from '@/components/ui/Button';
import { Page, Section } from '@/components/ui/Page';
import { PlayBoard } from '@/features/game/PlayBoard';
import { useT } from '@/i18n';
import { engine } from '@/lib/engine';
import { play as playSound, playMove } from '@/lib/sound';
import { progress, recordAttempt } from '@/lib/training';
import { useStored } from '@/lib/useStored';
import { ENDGAME_GROUPS, ENDGAMES, type Endgame } from './content/endgames';
import { ExerciseLayout, TurnMark, useText } from './parts';

const HOLD = 30;

export function Endgames() {
  const id = useSearchParams().get('id');
  const endgame = ENDGAMES.find((e) => e.id === id);
  return endgame ? <Trainer key={endgame.id} endgame={endgame} /> : <List />;
}

function List() {
  const t = useT();
  const text = useText();
  const stats = useStored(progress);
  return (
    <Page title={t.training.endgames} lead={t.training.endgamesNote}>
      <div className="grid gap-8">
        {(Object.keys(ENDGAME_GROUPS) as Endgame['group'][]).map((group) => (
          <Section key={group} title={text(ENDGAME_GROUPS[group])}>
            <div className="grid gap-0.5">{ENDGAMES.filter((e) => e.group === group).map((e) => (
              <Link key={e.id} href={`/training/endgames?id=${e.id}`} className="flex min-h-12 items-center gap-4 rounded-md px-3 py-2.5 text-body transition-colors duration-100 hover:bg-raised">
                <span className="flex-1 font-medium text-ink">{text(e.title)}</span>
                <span className="text-small text-ink-3">{e.goal === 'win' ? t.training.win : t.training.holdDraw}</span>
                <span className="grid w-5 place-items-center text-emerald">{stats?.solved.has(`endgame:${e.id}`) && <Check size={16} strokeWidth={2} aria-label={t.training.step.done} />}</span>
              </Link>
            ))}</div>
          </Section>
        ))}
      </div>
    </Page>
  );
}

type Result = 'achieved' | 'lost';
type Verdict = 'playing' | Result;
function Trainer({ endgame }: { endgame: Endgame }) {
  const t = useT();
  const text = useText();
  const router = useRouter();
  const [game, setGame] = useState(() => new Game({ fen: endgame.fen }));
  const [ply, setPly] = useState(0);
  const [verdict, setVerdict] = useState<Verdict>('playing');
  const [thinking, setThinking] = useState(false);
  const [broken, setBroken] = useState(false);
  const since = useRef(Date.now());
  const counted = useRef(false);
  const you = game.start.turn;
  const colorName = you === 'w' ? t.common.white : t.common.black;

  const settle = (v: Result) => {
    setVerdict(v);
    playSound(v === 'achieved' ? 'success' : 'low');
    if (!counted.current) { counted.current = true; void recordAttempt({ kind: 'endgame', ref: endgame.id, solved: v === 'achieved', seconds: Math.round((Date.now() - since.current) / 1000) }); }
    else if (v === 'achieved') void recordAttempt({ kind: 'endgame', ref: endgame.id, solved: true, seconds: Math.round((Date.now() - since.current) / 1000) });
  };
  /** The result when the game is over, else null. */
  const over = (): Result | null => {
    const draw = game.outcome ? game.outcome.winner === null : game.claimableDraw() !== null;
    if (endgame.goal === 'win') return game.outcome?.winner === you ? 'achieved' : draw || game.outcome ? 'lost' : null;
    return draw ? 'achieved' : game.outcome ? 'lost' : game.ply >= HOLD * 2 ? 'achieved' : null;
  };
  const sound = (move: Move) => { const before = game.positionAt(game.ply - 1); playMove({ capture: before.isCapture(move), castle: false, check: game.position.inCheck(), promotion: move.promotion !== undefined }); };

  // The engine answers, and its evaluation tells whether the goal can still be reached.
  useEffect(() => {
    if (verdict !== 'playing' || game.turn === you || game.outcome) return;
    let live = true;
    setThinking(true);
    const search = engine().search({ fen: game.position.toFen(), depth: 24, movetime: 700 });
    search.result.then(({ best, lines }) => {
      if (!live) return;
      setThinking(false);
      const yours = -toCentipawns(lines[0]!.score);
      const gone = endgame.goal === 'win' ? yours < 40 : yours < -250;
      const move = parseUci(game.position, best!)!;
      game.play(move); sound(move); setPly(game.ply);
      const end = over();
      if (end) settle(end); else if (gone) settle('lost');
    }, () => live && (setThinking(false), setBroken(true)));
    return () => { live = false; search.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ply, verdict, game]);

  const onMove = (move: Move) => { game.play(move); sound(move); setPly(game.ply); const end = over(); if (end) settle(end); };
  const restart = () => { setGame(new Game({ fen: endgame.fen })); setPly(0); setVerdict('playing'); since.current = Date.now(); };
  const back = () => { game.undo(game.turn === you ? 2 : 1); setPly(game.ply); setVerdict('playing'); };
  const next = ENDGAMES[ENDGAMES.indexOf(endgame) + 1];
  const last = game.history.at(-1)?.move ?? null;
  return (
    <ExerciseLayout
      title={text(endgame.title)} back="/training/endgames"
      board={<PlayBoard position={game.position} orientation={you} movable={verdict === 'playing' && game.turn === you && !game.outcome ? you : null} onMove={onMove} lastMove={last} drawable />}
      status={
        broken ? <p role="alert" className="text-body text-danger">{t.computer.engineFailed}. {t.computer.engineFailedHint}</p>
          : verdict === 'achieved' ? <><span className="flex flex-1 items-center gap-2.5 text-body text-emerald"><Check size={17} strokeWidth={2} />{t.training.achieved}{endgame.goal === 'draw' && !game.outcome && !game.claimableDraw() && <span className="text-ink-3">{t.training.drawHeld(HOLD)}</span>}</span>{next && <Button variant="primary" onClick={() => router.push(`/training/endgames?id=${next.id}`)}>{t.training.next}</Button>}</>
            : verdict === 'lost' ? <><span className="flex-1 text-body"><span className="text-danger">{t.training.lost}</span><span className="ml-2 text-ink-3 max-sm:hidden">{t.training.lostHint}</span></span><Button variant="primary" onClick={restart}>{t.training.again}</Button></>
              : <><span className="flex flex-1 items-center gap-2.5 text-body"><TurnMark color={game.turn} />{thinking ? t.training.thinking : t.training.turn[game.turn]}</span><IconButton label={t.training.stepBack} disabled={ply < 1 || thinking} onClick={back}><Undo2 size={17} strokeWidth={1.6} /></IconButton><IconButton label={t.training.again} side="end" disabled={ply === 0} onClick={restart}><RotateCcw size={17} strokeWidth={1.6} /></IconButton></>
      }
      panel={<>
        <div><p className="text-body">{endgame.goal === 'win' ? t.training.goalWin(colorName) : t.training.goalDraw(colorName)}</p></div>
        <div className="border-t border-line pt-3"><h2 className="mb-1 text-small text-ink-3">{t.training.idea}</h2><p className="text-body leading-relaxed text-ink-2">{text(endgame.idea)}</p></div>
        {verdict === 'lost' && <div className="flex gap-2"><Button size="sm" onClick={back}>{t.training.stepBack}</Button><ButtonLink size="sm" href={`/analysis?fen=${encodeURIComponent(game.position.toFen())}`}>{t.training.analyse}</ButtonLink></div>}
      </>}
    />
  );
}
