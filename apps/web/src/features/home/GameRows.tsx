'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { rowClass } from '@/components/ui/Page';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { ago } from '@/lib/time';
import type { GameRecord } from '@/lib/storage';
import { opponentOf, Outcome } from './GameCard';

/** One finished game per row: opponent, how it ended, when, and the outcome. */
export function GameRows({ games, action }: { games: GameRecord[]; action?: (game: GameRecord) => ReactNode }) {
  const t = useT();
  const locale = useLocale();
  return (
    <ul>
      {games.map((game) => {
        const opponent = opponentOf(game);
        const name = opponent?.name ?? `${game.white.name}, ${game.black.name}`;
        const details = [game.timeControl, game.reason && game.reason !== 'aborted' ? t.end[game.reason] : null, ago(t, locale, game.playedAt)].filter(Boolean);
        return (
          <li key={game.id} className="flex items-center">
            <Link href={`/analysis/game?id=${game.id}`} className={cx(rowClass, 'min-w-0 flex-1 hover:bg-raised')}>
              <PlayerAvatar name={name} persona={opponent?.persona} size={42} />
              <span className="grid min-w-0 flex-1"><span className="truncate font-semibold">{name}</span><span className="truncate text-small text-ink-3">{details.join(', ')}</span></span>
              <Outcome game={game} className="shrink-0" />
            </Link>
            {action?.(game)}
          </li>
        );
      })}
    </ul>
  );
}
