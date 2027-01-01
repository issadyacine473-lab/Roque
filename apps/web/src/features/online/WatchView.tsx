'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { BigPiece, Stage } from '@/components/ui/Stage';
import { nameOf } from '@/features/online/keep';
import { useT } from '@/i18n';
import { features } from '@/lib/env';
import { online, useOnline } from '@/stores/online';

/** Live games directory for spectators. */
export function WatchView() {
  const t = useT(), w = t.watch;
  const status = useOnline((s) => s.status);
  const games = useOnline((s) => s.liveGames);

  useEffect(() => {
    if (!features.online) return;
    online.watchLive();
    return () => online.unwatchLive();
  }, []);

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-12 pt-5 min-[900px]:px-10 min-[900px]:pt-10">
      <header className="mb-6 min-[900px]:mb-8">
        <h1 className="headline text-[2.25rem] min-[900px]:text-display">{w.title}</h1>
        <p className="mt-2 max-w-prose text-ink-2">{w.lead}</p>
      </header>
      {games.length === 0 ? (
        <div className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-10">
          <Stage cut={false} className="h-[240px] rounded-xl min-[900px]:h-[360px]">
            <BigPiece type="q" className="-bottom-[6%] right-[-2%] h-[90%]" />
          </Stage>
          <div className="flex flex-col justify-center gap-4">
            <h2 className="headline text-[1.75rem]">{features.online && status === 'offline' ? w.offline : w.empty}</h2>
            <p className="text-ink-2">{w.emptyHint}</p>
            <ButtonLink variant="primary" size="xl" href="/play">{t.front.play}</ButtonLink>
          </div>
        </div>
      ) : (
        <ul className="sheet">
          {games.map((g) => (
            <li key={g.id}>
              <Link href={`/play/online?id=${g.id}`} className="flex min-h-16 items-center gap-4 py-3 transition-colors duration-100 hover:bg-raised min-[900px]:px-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{nameOf(t, g.white)} – {nameOf(t, g.black)}</p>
                  <p className="mt-0.5 text-small text-ink-2">
                    <span className="font-mono">{g.timeControl}</span>
                    {' · '}{g.rated ? t.game.rated : t.game.casual}
                    {' · '}{w.moves(Math.ceil(g.plies / 2))}
                    {g.spectators > 0 && ` · ${w.spectators(g.spectators)}`}
                  </p>
                </div>
                <span className="text-small font-semibold text-ink-2">{w.open}</span>
                <ChevronRight size={18} className="shrink-0 text-ink-3" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
