'use client';

import { Game } from '@roque/chess-core';
import { PERSONAS } from '@roque/chess-engine';
import { MiniBoard } from '@roque/ui/board';
import { Icon, type IconName } from '@roque/ui/icons';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Page } from '@/components/ui/Page';
import { useT } from '@/i18n';
import { features } from '@/lib/env';
import { progress } from '@/lib/training';
import { useStored } from '@/lib/useStored';
import { hasSavedGame } from '@/stores/localGame';
import { useSettings } from '@/stores/settings';
import { QuickPlay } from './QuickPlay';

type Saved = NonNullable<ReturnType<typeof hasSavedGame>>;

interface Tile { href: string; icon: IconName; title: string; note: string; accent?: boolean }

function ResumeBanner({ saved }: { saved: Saved }) {
  const t = useT();
  const pieces = useSettings((s) => s.pieces);
  const game = useMemo(() => {
    try { return Game.fromUci(saved.moves, { fen: saved.config.fen ?? undefined, chess960: saved.config.chess960 }); }
    catch { return null; }
  }, [saved]);
  if (!game) return null;
  const { you, persona } = saved.config;
  const title = persona ? t.hub.against(PERSONAS[persona].name) : t.hub.solo;

  return (
    <Card className="flex items-center gap-4">
      <div className="size-16 shrink-0 overflow-hidden rounded-md">
        <MiniBoard fen={game.position.toFen()} orientation={you ?? 'w'} last={game.history.at(-1)?.move ?? null} look={pieces} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-meta font-medium text-ink-3">{t.hub.resume}</p>
        <p className="truncate text-body font-semibold text-ink">{title}</p>
      </div>
      <ButtonLink href="/play/board" variant="primary" size="sm">{t.home.resumeAction}</ButtonLink>
    </Card>
  );
}

export function PlayHub() {
  const t = useT();
  const [saved, setSaved] = useState<Saved | null>(null);
  const stats = useStored(progress);
  useEffect(() => setSaved(hasSavedGame()), []);

  const bestRush = stats ? Math.max(0, ...Object.values(stats.best)) : 0;
  const tiles: Tile[] = [
    { href: '/play/computer', icon: 'coach', title: t.playSheet.bots, note: t.playSheet.botsNote, accent: true },
    { href: '/training/tactics', icon: 'puzzle', title: t.playSheet.puzzles, note: stats ? t.playSheet.level(String(Math.round(stats.rating.rating))) : t.training.tactics },
    features.online
      ? { href: '/play/friend', icon: 'community', title: t.playSheet.friends, note: t.playSheet.friendsNote }
      : { href: '/play/local', icon: 'community', title: t.playSheet.local, note: t.playSheet.localNote },
    { href: '/training/rush', icon: 'blitz', title: t.playSheet.rush, note: bestRush > 0 ? t.playSheet.rushBest(bestRush) : t.playSheet.rushNote },
  ];

  return (
    <Page title={t.playSheet.title} width="sm">
      <div className="grid gap-6">
        {saved && <ResumeBanner saved={saved} />}

        <div className="grid grid-cols-2 gap-3">
          {tiles.map((tile) => (
            <Link key={tile.href} href={tile.href} className="group flex flex-col justify-between gap-4 rounded-xl bg-surface p-5 transition-[background-color,transform] duration-100 hover:bg-raised active:scale-[0.99]">
              <Icon name={tile.icon} size={32} className={tile.accent ? 'text-emerald' : 'text-ink'} />
              <div className="grid gap-0.5">
                <span className="text-section font-semibold text-ink">{tile.title}</span>
                <span className="text-small text-ink-2">{tile.note}</span>
              </div>
            </Link>
          ))}
        </div>

        <section aria-labelledby="quick-play-heading">
          <h2 id="quick-play-heading" className="mb-3 px-1 text-section">
            {features.online ? t.playSheet.random : t.playSheet.quick}
          </h2>
          <Card>
            <QuickPlay />
          </Card>
        </section>
      </div>
    </Page>
  );
}
