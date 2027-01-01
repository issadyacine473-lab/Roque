'use client';

import { Game } from '@roque/chess-core';
import { PERSONA_ORDER, PERSONAS } from '@roque/chess-engine';
import { MiniBoard } from '@roque/ui/board';
import { Portrait } from '@roque/ui/portraits';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Card, cardClass, Heading, Inset } from '@/components/ui/Card';
import { Rail } from '@/components/ui/Rail';
import { CoachList } from '@/features/profile/CoachList';
import { QuickCard } from '@/features/play/QuickCard';
import { strength } from '@/features/play/ComputerSetup';
import { MedalStrip } from '@/features/profile/Medals';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { accuracyOf, insights } from '@/lib/insights';
import { recentGames } from '@/lib/storage';
import { personal } from '@/lib/personal';
import { useStored } from '@/lib/useStored';
import { hasSavedGame } from '@/stores/localGame';
import { useSettings } from '@/stores/settings';
import { DailyCard } from './DailyCard';
import { GameCard } from './GameCard';

type Saved = NonNullable<ReturnType<typeof hasSavedGame>>;

/** The game left open, as it stands. */
function Resume({ saved }: { saved: Saved }) {
  const t = useT();
  const look = useSettings((s) => s.pieces);
  const game = useMemo(() => Game.fromUci(saved.moves, { fen: saved.config.fen ?? undefined, chess960: saved.config.chess960 }), [saved]);
  const { you, persona } = saved.config;
  return (
    <section aria-labelledby="resume">
      <Heading id="resume">{t.hub.resume}</Heading>
      <Inset>
        <Card tight className="flex items-center gap-4">
          <MiniBoard fen={game.position.toFen()} last={game.history.at(-1)?.move} orientation={you ?? 'w'} look={look} className="w-32 shrink-0 rounded-lg" />
          <div className="grid min-w-0 flex-1 gap-3 pr-2">
            <div><p className="truncate text-section font-semibold">{persona ? t.hub.against(PERSONAS[persona].name) : t.hub.solo}</p><p className="text-ink-2">{!you || game.turn === you ? t.home.yourMove : t.home.theirMove}</p></div>
            <ButtonLink href="/play/board" variant="primary">{t.home.resumeAction}</ButtonLink>
          </div>
        </Card>
      </Inset>
    </section>
  );
}

/** Eight characters to play against, weakest first. */
function Opponents() {
  const t = useT();
  const router = useRouter();
  const set = useSettings((s) => s.set);
  return (
    <Rail title={t.hub.opponents} href="/play/computer" more={t.hub.opponentsMore}>
        {PERSONA_ORDER.map((id) => (
          <li key={id} className={cx(cardClass, 'grid w-40 justify-items-center gap-3 px-3 pb-3 pt-5 text-center')}>
            <Portrait id={id} size={84} />
            <span className="grid w-full"><span className="truncate text-section font-semibold">{PERSONAS[id].name}</span><span className="line-clamp-2 min-h-10 text-small text-ink-2">{t.personas[id].style}</span><span className="tabular text-small text-ink-3">{strength(t, id)}</span></span>
            <Button variant="soft" className="w-full" aria-label={`${t.hub.challenge} ${PERSONAS[id].name}`} onClick={() => { set({ opponent: id }); router.push('/play/computer'); }}>{t.hub.challenge}</Button>
          </li>
        ))}
    </Rail>
  );
}

export function Home() {
  const t = useT();
  const [saved, setSaved] = useState<Saved | null>(null);
  const games = useStored(() => recentGames(10));
  const reviewed = useStored(insights);
  const own = useStored(personal);
  useEffect(() => setSaved(hasSavedGame()), []);
  const accuracy = useMemo(() => new Map(reviewed?.analysed.map((i) => [i.record.id, accuracyOf(i)])), [reviewed]);
  return (
    <div className="feed">
      <h1 className="sr-only">{t.nav.home}</h1>
      <div className="feed-main">
        {saved && <Resume saved={saved} />}
        <DailyCard />
        {games && games.length > 0 && (
          <Rail title={t.hub.yourGames} href="/profile/games" more={t.hub.all}>
            {games.map((g) => <li key={g.id}><GameCard game={g} accuracy={accuracy.get(g.id) ?? null} /></li>)}
          </Rail>
        )}
        <Opponents />
      </div>
      <aside className="feed-rail">
        <QuickCard className="max-[1159px]:hidden" />
        {reviewed && reviewed.analysed.length > 0 && <CoachList insights={reviewed.analysed} />}
        {own && <MedalStrip medals={own.medals} />}
      </aside>
    </div>
  );
}
