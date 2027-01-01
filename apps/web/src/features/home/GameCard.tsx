'use client';

import { Game } from '@roque/chess-core';
import { MiniBoard } from '@roque/ui/board';
import Link from 'next/link';
import { useMemo } from 'react';
import { cardClass } from '@/components/ui/Card';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import type { GameRecord } from '@/lib/storage';
import { ago } from '@/lib/time';
import { useSettings } from '@/stores/settings';

export const opponentOf = (game: GameRecord) => (game.you === 'w' ? game.black : game.you === 'b' ? game.white : null);
export const outcomeOf = (game: GameRecord): 'win' | 'loss' | 'draw' | null => (game.result === '*' ? null : game.result === '1/2-1/2' ? 'draw' : game.you === null ? null : (game.result === '1-0') === (game.you === 'w') ? 'win' : 'loss');

/** Win, loss and draw differ by word and weight; colour only underlines a win. */
export function Outcome({ game, className }: { game: GameRecord; className?: string }) {
  const t = useT();
  const outcome = outcomeOf(game);
  return <span className={cx('rounded-full px-2.5 py-0.5 text-small font-semibold', outcome === 'win' ? 'bg-emerald-soft text-emerald' : 'bg-raised text-ink-2', className)}>{outcome ? t.common[outcome] : game.result}</span>;
}

/** A finished game as it ended. */
export function GameCard({ game, accuracy }: { game: GameRecord; accuracy: number | null }) {
  const t = useT();
  const locale = useLocale();
  const look = useSettings((s) => s.pieces);
  const end = useMemo(() => { try { const g = Game.fromUci(game.moves, { fen: game.startFen, chess960: game.chess960 }); return { fen: g.position.toFen(), last: g.history.at(-1)?.move ?? null }; } catch { return null; } }, [game]);
  const opponent = opponentOf(game);
  const name = opponent?.name ?? `${game.white.name}, ${game.black.name}`;
  return (
    <Link href={`/analysis/game?id=${game.id}`} className={cx(cardClass, 'grid w-[232px] gap-3 p-3 transition-transform duration-100 active:scale-[0.98]')}>
      {end && <MiniBoard fen={end.fen} last={end.last} orientation={game.you ?? 'w'} look={look} className="rounded-lg" />}
      <span className="grid gap-2 px-1 pb-1">
        <span className="flex items-center gap-2.5"><PlayerAvatar name={name} persona={opponent?.persona} size={30} /><span className="min-w-0 flex-1 truncate font-semibold">{name}</span></span>
        <span className="flex items-center justify-between gap-2"><Outcome game={game} /><span className="text-small text-ink-3">{accuracy !== null ? t.hub.accuracy(Math.round(accuracy)) : ago(t, locale, game.playedAt)}</span></span>
      </span>
    </Link>
  );
}
