'use client';

import Link from 'next/link';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { ago } from '@/lib/time';
import type { GameRecord } from '@/lib/storage';

/** One finished game per row: opponent avatar, outcome, how it ended, when. */
export function GameRows({ games }: { games: GameRecord[] }) {
  const t = useT();
  const locale = useLocale();
  return (
    <ul className="grid gap-0.5">
      {games.map((game) => {
        const opponent = game.you === 'w' ? game.black : game.you === 'b' ? game.white : null;
        const outcome = game.result === '1/2-1/2' ? 'draw' : game.result === '*' ? null : game.you === null ? null : (game.result === '1-0') === (game.you === 'w') ? 'win' : 'loss';
        return (
          <li key={game.id}>
            <Link href={`/analysis/game?id=${game.id}`} className="grid min-h-14 grid-cols-[36px_1fr_auto] items-center gap-x-3 rounded-md px-3 py-2 transition-colors duration-100 hover:bg-raised sm:grid-cols-[36px_minmax(0,1fr)_88px_132px_88px]">
              <PlayerAvatar name={opponent?.name ?? game.white.name} persona={opponent?.persona ?? null} size={36} />
              <span className="truncate text-body font-medium text-ink">{opponent?.name ?? `${game.white.name}, ${game.black.name}`}</span>
              <span className={cx('text-body font-semibold', outcome === 'win' ? 'text-emerald' : outcome === 'loss' ? 'text-ink' : 'text-ink-2')}>{outcome ? t.common[outcome] : game.result}</span>
              <span className="hidden truncate text-small text-ink-3 sm:block">{game.reason && game.reason !== 'aborted' ? t.end[game.reason] : ''}</span>
              <span className="hidden text-right text-small text-ink-3 sm:block">{ago(t, locale, game.playedAt)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
