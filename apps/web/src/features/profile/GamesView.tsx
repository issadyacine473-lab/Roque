'use client';

import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button, ButtonLink, IconButton } from '@/components/ui/Button';
import { Empty, Page } from '@/components/ui/Page';
import { Segmented } from '@/components/ui/Segmented';
import { toast } from '@/components/ui/Toast';
import { GameRows } from '@/features/home/games';
import { useT } from '@/i18n';
import { features } from '@/lib/env';
import { deleteGame, recentGames, saveGame, type GameRecord } from '@/lib/storage';
import { personal } from '@/lib/personal';
import { useStored } from '@/lib/useStored';

const STEP = 50;
type Filter = 'all' | 'computer' | 'online' | 'import';

export function GamesView() {
  const t = useT();
  const [filter, setFilter] = useState<Filter>('all');
  const [limit, setLimit] = useState(STEP);
  const own = useStored(personal);
  const games = useStored(() => recentGames(5000));
  const list = (games ?? []).filter((g) => filter === 'all' || (filter === 'computer' ? g.source === 'computer' || g.source === 'local' : g.source === filter));
  const remove = async (game: GameRecord) => {
    await deleteGame(game.id);
    toast(t.you.removed, { action: { label: t.common.cancel, run: () => void saveGame(game) } });
  };
  const filters: Filter[] = ['all', 'computer', ...(features.online ? ['online' as const] : []), 'import'];
  return (
    <Page title={t.you.historyAll} width="sm">
      <div className="mb-4"><Segmented label={t.you.history} value={filter} onChange={(f) => { setFilter(f); setLimit(STEP); }} options={filters.map((value) => ({ value, label: t.you.filter[value] }))} /></div>
      {games && (
        <div>
          {list.length ? <GameRows boards changes={own?.standing.changes} accuracy={own?.accuracy} games={list.slice(0, limit)} action={(g) => <IconButton label={t.you.remove} side="end" onClick={() => void remove(g)}><Trash2 size={18} strokeWidth={1.8} /></IconButton>} />
            : <Empty title={t.you.none} action={<ButtonLink href="/play" variant="primary">{t.nav.play}</ButtonLink>}>{t.you.noneHint}</Empty>}
        </div>
      )}
      {list.length > limit && <Button className="mt-4 w-full" onClick={() => setLimit(limit + STEP)}>{t.common.more}</Button>}
    </Page>
  );
}
