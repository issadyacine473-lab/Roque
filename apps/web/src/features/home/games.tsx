'use client';

import { Game } from '@roque/chess-core';
import { MiniBoard } from '@roque/ui/board';
import Link from 'next/link';
import { useMemo, type ReactNode } from 'react';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import type { Change } from '@/lib/standing';
import type { GameRecord } from '@/lib/storage';
import { ago } from '@/lib/time';
import { useSettings } from '@/stores/settings';

export const opponentOf = (game: GameRecord) => (game.you === 'w' ? game.black : game.you === 'b' ? game.white : null);
export const outcomeOf = (game: GameRecord): 'win' | 'loss' | 'draw' | null => (game.result === '*' ? null : game.result === '1/2-1/2' ? 'draw' : game.you === null ? null : (game.result === '1-0') === (game.you === 'w') ? 'win' : 'loss');

/** Win, loss and draw differ by word; colour only underlines a win. */
export function Outcome({ game, className }: { game: GameRecord; className?: string }) {
  const t = useT();
  const outcome = outcomeOf(game);
  return <span className={cx('text-small font-semibold', outcome === 'win' ? 'text-emerald' : outcome === 'loss' ? 'text-ink' : 'text-ink-2', className)}>{outcome ? t.common[outcome] : game.result}</span>;
}
/** Rating points won or lost, signed. */
export function Delta({ change, className }: { change: Change | undefined; className?: string }) {
  if (!change || change.placing) return null;
  const d = change.after - change.before;
  return <span className={cx('tabular font-mono text-small font-medium', d > 0 ? 'text-emerald' : 'text-ink-2', className)}>{d > 0 ? '+' : d < 0 ? '−' : '±'}{Math.abs(d)}</span>;
}
/** The board as the game left it. */
export function FinalBoard({ game, className }: { game: GameRecord; className?: string }) {
  const look = useSettings((s) => s.pieces);
  const end = useMemo(() => { try { const g = Game.fromUci(game.moves, { fen: game.startFen, chess960: game.chess960 }); return { fen: g.position.toFen(), last: g.history.at(-1)?.move ?? null }; } catch { return null; } }, [game]);
  return end && <MiniBoard fen={end.fen} last={end.last} orientation={game.you ?? 'w'} look={look} className={className} />;
}

/** One finished game per row: how it stood, against whom, how it ended, and what it was worth. */
export function GameRows({ games, changes, accuracy, boards, action }: { games: readonly GameRecord[]; changes?: ReadonlyMap<string, Change>; accuracy?: ReadonlyMap<string, number>; /** Final positions instead of portraits. */ boards?: boolean; action?: (game: GameRecord) => ReactNode }) {
  const t = useT();
  const locale = useLocale();
  return (
    <ul className="lines border-t border-line">
      {games.map((game) => {
        const opponent = opponentOf(game), name = opponent?.name ?? `${game.white.name}, ${game.black.name}`, precision = accuracy?.get(game.id);
        const details = [game.timeControl, game.reason && game.reason !== 'aborted' ? t.end[game.reason] : null, ago(t, locale, game.playedAt)].filter(Boolean);
        return (
          <li key={game.id} className="flex items-center">
            <Link href={`/analysis/game?id=${game.id}`} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2.5 transition-colors duration-100 hover:bg-raised focus-visible:outline-offset-[-2px] min-[900px]:px-2">
              {boards ? <FinalBoard game={game} className="size-14 rounded-sm" /> : <PlayerAvatar name={name} persona={opponent?.persona} size={40} />}
              <span className="grid min-w-0 flex-1"><span className="truncate font-semibold">{name}</span><span className="truncate text-small text-ink-2">{details.join(', ')}</span></span>
              <span className="grid shrink-0 justify-items-end"><Outcome game={game} />{changes?.get(game.id)?.placing === false ? <Delta change={changes.get(game.id)} /> : precision !== undefined ? <span className="tabular text-small text-ink-2">{Math.round(precision)} %</span> : null}</span>
            </Link>
            {action?.(game)}
          </li>
        );
      })}
    </ul>
  );
}
