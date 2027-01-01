'use client';

import type { PersonaId } from '@roque/chess-engine';
import { Portrait } from '@roque/ui/portraits';
import Link from 'next/link';
import { Avatar } from '@/features/game/PlayerStrip';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { ago } from '@/lib/time';
import type { GameRecord } from '@/lib/storage';

/** One finished game per row: outcome, opponent, how it ended, when. */
export function GameRows({ games }: { games: GameRecord[] }) {
  const t = useT();
  const locale = useLocale();
  return (
    <ul>
      {games.map((game) => {
        const opponent = game.you === 'w' ? game.black : game.you === 'b' ? game.white : null;
        const outcome = game.result === '1/2-1/2' ? 'draw' : game.result === '*' ? null : game.you === null ? null : (game.result === '1-0') === (game.you === 'w') ? 'win' : 'loss';
        return (
          <li key={game.id} className="border-t border-line">
            <Link href={`/analysis/game?id=${game.id}`} className="-mx-2 grid grid-cols-[28px_1fr_auto] items-center gap-x-3 rounded-md px-2 py-2.5 transition-colors duration-100 hover:bg-surface sm:grid-cols-[28px_minmax(0,1fr)_88px_120px_88px]">
              {opponent?.persona ? <Portrait id={opponent.persona as PersonaId} size={28} /> : <Avatar name={opponent?.name ?? game.white.name} size={28} />}
              <span className="truncate text-body">{opponent?.name ?? `${game.white.name}, ${game.black.name}`}</span>
              <span className={cx('text-body', outcome === 'win' ? 'text-emerald' : outcome === 'loss' ? 'text-ink' : 'text-ink-2')}>{outcome ? t.common[outcome] : game.result}</span>
              <span className="hidden text-small text-ink-3 sm:block">{game.reason && game.reason !== 'aborted' ? t.end[game.reason] : ''}</span>
              <span className="hidden text-right text-small text-ink-3 sm:block">{ago(t, locale, game.playedAt)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
