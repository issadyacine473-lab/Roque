'use client';

import { PROVISIONAL_DEVIATION } from '@roque/ratings';
import type { PlayerView } from '@roque/shared';
import { ThumbsUp } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { useLocale, useT } from '@/i18n';
import type { Messages } from '@/i18n/messages';
import { cx } from '@/lib/cx';
import { rpc } from '@/lib/supabase';
import { ago } from '@/lib/time';
import { useIdentity } from '@/stores/identity';
import type { GameCard, Scores } from './types';

export const playerHref = (name: string): string => `/player/${encodeURIComponent(name)}`;
export const nameOf = (t: Messages, player: Pick<PlayerView, 'name' | 'guest'>): string => (!player.name ? t.people.gone : player.guest ? t.online.guest(player.name) : player.name);
/** "≈" marks a rating that is still settling. */
export const ratingText = (s: Scores): string => `${s.deviation > PROVISIONAL_DEVIATION ? '≈ ' : ''}${Math.round(s.rating)}`;
export const controlText = (t: Messages, control: string): string => (control.endsWith('d') ? t.slow.days(Number(control.slice(0, -1))) : control);

/** Somebody, and what can be said or done about them. */
export function PersonRow({ name, avatar, note, aside, online, href = playerHref(name) }: { name: string; avatar?: string | null; note?: ReactNode; aside?: ReactNode; online?: boolean; href?: string }) {
  return (
    <li className="flex items-center gap-2">
      <Link href={href} className="rounded-md px-2 flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2.5 transition-colors duration-100 hover:bg-raised focus-visible:outline-offset-[-2px]">
        <PlayerAvatar name={name} avatar={avatar} size={44} online={online} />
        <span className="grid min-w-0 flex-1"><span className="truncate font-semibold">{name}</span>{note && <span className="truncate text-small text-ink-2">{note}</span>}</span>
      </Link>
      {aside && <span className="mr-2 grid shrink-0">{aside}</span>}
    </li>
  );
}

/** Finished or running games between people, each told as one sentence. */
export function GameCards({ games, subject, onLike }: { games: readonly GameCard[]; /** The player whose page this is: results are told from their side. */ subject?: string; onLike?: (game: GameCard) => void }) {
  const t = useT(), p = t.people, locale = useLocale(), me = useIdentity((s) => s.me);
  return (
    <ul className="sheet">{games.map((g) => {
      const side = subject ? (g.white.name.toLowerCase() === subject.toLowerCase() && !g.white.guest ? 'w' : 'b') : g.outcome?.winner ?? 'w';
      const first = side === 'w' ? g.white : g.black, second = side === 'w' ? g.black : g.white, shown = subject ? second : first;
      const result = !g.outcome ? null : !g.outcome.winner ? t.common.draw : g.outcome.winner === side ? t.common.win : t.common.loss, change = g.change?.[side], delta = change ? change.after - change.before : 0;
      const mine = me && [g.white.id, g.black.id].includes(me.id), at = g.outcome ? ago(t, locale, g.at) : null;
      return (
        <li key={g.id} className="flex items-center gap-1">
          <Link href={`/play/online?id=${g.id}`} className="rounded-md px-2 flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2.5 transition-colors duration-100 hover:bg-raised focus-visible:outline-offset-[-2px]">
            <PlayerAvatar name={shown.name} avatar={g.avatars[shown === g.white ? 'w' : 'b']} size={44} />
            <span className="grid min-w-0 flex-1">
              <span className="truncate font-semibold">{subject ? nameOf(t, second) : `${nameOf(t, first)} ${g.outcome?.winner ? p.beat : p.drew} ${nameOf(t, second)}`}</span>
              <span className="truncate text-small text-ink-2">{[t.time[g.category], controlText(t, g.timeControl), at].filter(Boolean).join(', ')}</span>
            </span>
            {subject && result && <span className="grid shrink-0 justify-items-end"><span className={cx('text-small font-semibold', g.outcome!.winner === side ? 'text-accent' : !g.outcome!.winner && 'text-ink-2')}>{result}</span>{change && <span className="tabular font-mono text-small text-ink-2">{delta > 0 ? '+' : delta < 0 ? '−' : '±'}{Math.abs(delta)}</span>}</span>}
          </Link>
          {onLike && mine && g.kudos > 0 && <span className="mr-3 flex items-center gap-2 text-small font-semibold"><ThumbsUp size={16} />{g.kudos}</span>}
          {onLike && !mine && <Button size="sm" variant={g.liked ? 'secondary' : 'quiet'} aria-pressed={g.liked} aria-label={g.liked ? p.applauded : p.applaud} icon={<ThumbsUp size={16} />} onClick={() => onLike(g)}>{g.kudos > 0 && g.kudos}</Button>}
        </li>
      );
    })}</ul>
  );
}
/** Applause shows at once, and is taken back if it did not get through. */
export function applaud(game: GameCard, apply: (change: (list: GameCard[]) => GameCard[]) => void): void {
  const flip = (yes: boolean) => apply((list) => list.map((g) => (g.id === game.id ? { ...g, liked: yes, kudos: g.kudos + (yes ? 1 : -1) } : g)));
  flip(!game.liked);
  rpc('applaud', { g: game.id, yes: !game.liked }).catch(() => flip(game.liked));
}
