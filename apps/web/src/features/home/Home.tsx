'use client';

import { Game, type Move } from '@roque/chess-core';
import { PERSONAS } from '@roque/chess-engine';
import { RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ButtonLink, IconButton } from '@/components/ui/Button';
import { Empty, Section } from '@/components/ui/Page';
import { PlayBoard } from '@/features/game/PlayBoard';
import { QuickPlay } from '@/features/play/QuickPlay';
import { useT } from '@/i18n';
import { recentGames } from '@/lib/storage';
import { useStored } from '@/lib/useStored';
import { playMove } from '@/lib/sound';
import { hasSavedGame } from '@/stores/localGame';
import { GameRows } from './GameRows';

type Saved = NonNullable<ReturnType<typeof hasSavedGame>>;

/** The game left open, as it stands. */
function ResumeBoard({ saved }: { saved: Saved }) {
  const t = useT();
  const game = useMemo(() => Game.fromUci(saved.moves, { fen: saved.config.fen ?? undefined, chess960: saved.config.chess960 }), [saved]);
  const { you, persona } = saved.config;
  const yours = !you || game.turn === you;
  return (
    <>
      <PlayBoard position={game.position} orientation={you ?? 'w'} lastMove={game.history.at(-1)?.move} />
      <Caption title={persona ? PERSONAS[persona].name : t.local.title} note={yours ? t.home.yourMove : t.home.theirMove}>
        <ButtonLink href="/play/board" variant="primary">{t.home.resumeAction}</ButtonLink>
      </Caption>
    </>
  );
}

/** A board to think on: both sides move, nothing is recorded. */
function FreeBoard() {
  const t = useT();
  const [game] = useState(() => new Game());
  const [ply, setPly] = useState(0);
  const move = (m: Move) => {
    const before = game.position;
    const { position } = game.play(m);
    playMove({ capture: before.isCapture(m), castle: m.castle !== undefined, check: position.inCheck(), promotion: m.promotion !== undefined });
    setPly(game.ply);
  };
  const last = game.history.at(-1);
  return (
    <>
      <PlayBoard position={game.position} movable={game.outcome ? null : 'both'} onMove={move} lastMove={last?.move ?? null} drawable />
      <Caption title={ply ? game.history.slice(-6).map(({ san }, i, list) => { const n = ply - list.length + i; return `${n % 2 === 0 ? `${n / 2 + 1}. ` : ''}${san}`; }).join(' ') : t.home.free} mono={ply > 0}>
        {ply > 0 && <IconButton label={t.home.free} onClick={() => { game.undo(game.ply); setPly(0); }}><RotateCcw size={17} strokeWidth={1.6} /></IconButton>}
        <ButtonLink href={ply ? `/analysis?fen=${encodeURIComponent(game.position.toFen())}` : '/analysis'} size="sm">{t.home.analyse}</ButtonLink>
      </Caption>
    </>
  );
}

function Caption({ title, note, mono, children }: { title: string; note?: string; mono?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex min-h-14 items-center gap-2 px-4 pt-2 min-[900px]:px-0">
      <div className="min-w-0 flex-1">
        <p className={mono ? 'truncate font-mono text-small text-ink-2' : 'truncate text-body'}>{title}</p>
        {note && <p className="text-small text-ink-3">{note}</p>}
      </div>
      {children}
    </div>
  );
}

export function Home() {
  const t = useT();
  const [saved, setSaved] = useState<Saved | null>(null);
  const games = useStored(() => recentGames(6));
  useEffect(() => {
    setSaved(hasSavedGame());
    document.cookie = 'roque_home=1; path=/; max-age=31536000; samesite=lax';
  }, []);
  return (
    <div className="home">
      <h1 className="sr-only">{t.nav.home}</h1>
      <div className="home-board">{saved ? <ResumeBoard saved={saved} /> : <FreeBoard />}</div>
      <section className="home-side" aria-labelledby="quick-title">
        <h2 id="quick-title" className="mb-4 text-section">{t.quick.title}</h2>
        <QuickPlay />
      </section>
      <div className="home-lists">
        <Section title={t.home.recent} aside={games && games.length > 5 ? <ButtonLink href="/profile" size="sm" variant="quiet">{t.common.seeAll}</ButtonLink> : undefined}>
          {games === undefined ? <div className="h-32" /> : games.length ? <GameRows games={games.slice(0, 5)} /> : <Empty title={t.home.recentEmpty}>{t.home.recentEmptyHint}</Empty>}
        </Section>
      </div>
    </div>
  );
}
