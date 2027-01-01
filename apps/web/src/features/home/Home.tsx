'use client';

import { Game, parseUci, Position } from '@roque/chess-core';
import { PERSONA_ORDER, PERSONAS, type PersonaId } from '@roque/chess-engine';
import { MiniBoard } from '@roque/ui/board';
import { Icon } from '@roque/ui/icons';
import { Check } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { Card, Heading, Inset } from '@/components/ui/Card';
import { Empty, RowLink, Section } from '@/components/ui/Page';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { strength } from '@/features/play/ComputerSetup';
import { CoachList } from '@/features/profile/CoachList';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { accuracyOf, insights } from '@/lib/insights';
import { personal } from '@/lib/personal';
import { dailyPuzzle, dayKey, type Puzzle } from '@/lib/puzzles';
import { database, type GameRecord } from '@/lib/storage';
import { ago } from '@/lib/time';
import { useStored } from '@/lib/useStored';
import { useIdentity } from '@/stores/identity';
import { hasSavedGame } from '@/stores/localGame';
import { useSettings } from '@/stores/settings';

type Saved = NonNullable<ReturnType<typeof hasSavedGame>>;

function ResumeCard({ saved }: { saved: Saved }) {
  const t = useT();
  const pieces = useSettings((s) => s.pieces);
  const game = useMemo(() => {
    try { return Game.fromUci(saved.moves, { fen: saved.config.fen ?? undefined, chess960: saved.config.chess960 }); }
    catch { return null; }
  }, [saved]);
  if (!game) return null;
  const { you, persona } = saved.config;
  const yours = !you || game.turn === you;
  const last = game.history.at(-1)?.move ?? null;
  const title = persona ? t.hub.against(PERSONAS[persona].name) : t.hub.solo;

  return (
    <section aria-labelledby="resume-heading">
      <Heading id="resume-heading">{t.hub.resume}</Heading>
      <Inset>
        <Card className="flex flex-wrap items-center gap-4 sm:flex-nowrap">
          <div className="w-24 shrink-0 overflow-hidden rounded-lg sm:w-28">
            <MiniBoard fen={game.position.toFen()} orientation={you ?? 'w'} last={last} look={pieces} />
          </div>
          <div className="grid min-w-0 flex-1 gap-1">
            <div className="flex items-center gap-2.5">
              {persona && <PlayerAvatar name={PERSONAS[persona].name} persona={persona} size={28} />}
              <p className="truncate text-section font-semibold">{title}</p>
            </div>
            <p className="text-body text-ink-2">{yours ? t.home.yourMove : t.home.theirMove}</p>
            <p className="text-small text-ink-3">{t.common.moves(Math.ceil(game.ply / 2))}{saved.config.control ? ` · ${saved.config.control}` : ''}</p>
            <div className="mt-2">
              <ButtonLink href="/play/board" variant="primary" size="sm">{t.home.resumeAction}</ButtonLink>
            </div>
          </div>
        </Card>
      </Inset>
    </section>
  );
}

function DailyCard() {
  const t = useT();
  const pieces = useSettings((s) => s.pieces);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const done = useStored(async () => (await (await database()).getAll('attempts')).find((a) => a.kind === 'daily' && a.ref === dayKey()));

  useEffect(() => {
    let live = true;
    void dailyPuzzle().then((p) => { if (live) setPuzzle(p); }).catch(() => undefined);
    return () => { live = false; };
  }, []);

  const preview = useMemo(() => {
    if (!puzzle) return null;
    const base = Position.tryFen(puzzle.fen);
    if (!base) return null;
    const lead = puzzle.lead ? parseUci(base, puzzle.lead) : null;
    const after = lead ? base.play(lead) : base;
    return { fen: after.toFen(), turn: after.turn, last: lead };
  }, [puzzle]);

  return (
    <section aria-labelledby="daily-heading">
      <Heading id="daily-heading" href="/training/daily" more={done ? t.hub.dailyAfter : undefined}>{t.hub.dailyTitle}</Heading>
      <Inset>
        <Card className="flex items-center gap-4 sm:gap-5">
          <div className="w-28 shrink-0 overflow-hidden rounded-lg sm:w-40">
            {preview ? (
              <MiniBoard fen={preview.fen} orientation={preview.turn} last={preview.last} look={pieces} />
            ) : (
              <div className="skeleton aspect-square w-full rounded-lg" />
            )}
          </div>
          <div className="grid min-w-0 flex-1 gap-1.5">
            {done ? (
              <p className={cx('flex items-center gap-1.5 text-small font-semibold', done.solved ? 'text-emerald' : 'text-ink-2')}>
                {done.solved && <Check size={16} strokeWidth={2.2} />}
                {done.solved ? t.training.dailyDone : t.training.dailyMissed}
              </p>
            ) : preview ? (
              <p className="flex items-center gap-2 text-small font-medium text-ink-2">
                <span aria-hidden="true" className={cx('inline-block size-2.5 shrink-0 rounded-full border', preview.turn === 'w' ? 'border-ink bg-white' : 'border-ink-3 bg-ink')} />
                {t.home.dailyTask(preview.turn === 'w' ? t.common.white : t.common.black)}
              </p>
            ) : null}
            <p className="text-section font-semibold">{done ? t.hub.dailyAfter : t.home.yourTurn}</p>
            <p className="text-small text-ink-2">{t.training.dailyNote}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <ButtonLink href={done ? '/training/tactics' : '/training/daily'} variant="primary" size="sm">
                {done ? t.training.tactics : t.training.start}
              </ButtonLink>
              {done && <ButtonLink href="/training/daily" variant="secondary" size="sm">{t.common.open}</ButtonLink>}
            </div>
          </div>
        </Card>
      </Inset>
    </section>
  );
}

function GameCard({ game, accuracy }: { game: GameRecord; accuracy: number | null }) {
  const t = useT();
  const locale = useLocale();
  const pieces = useSettings((s) => s.pieces);
  const opponent = game.you === 'w' ? game.black : game.you === 'b' ? game.white : null;
  const outcome = game.result === '1/2-1/2' ? 'draw' : game.result === '*' ? null : game.you === null ? null : (game.result === '1-0') === (game.you === 'w') ? 'win' : 'loss';
  const final = useMemo(() => {
    try {
      const g = Game.fromUci(game.moves, { fen: game.startFen, chess960: game.chess960 });
      return { fen: g.position.toFen(), last: g.history.at(-1)?.move ?? null };
    } catch {
      return { fen: game.startFen, last: null };
    }
  }, [game]);

  return (
    <Link href={`/analysis/game?id=${game.id}`} className="group grid w-[224px] gap-3 rounded-xl bg-surface p-4 transition-colors duration-100 hover:bg-raised">
      <div className="overflow-hidden rounded-lg">
        <MiniBoard fen={final.fen} orientation={game.you ?? 'w'} last={final.last} look={pieces} />
      </div>
      <div className="flex items-center gap-2.5">
        <PlayerAvatar name={opponent?.name ?? game.white.name} persona={opponent?.persona ?? null} size={32} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-body font-semibold text-ink">{opponent?.name ?? `${game.white.name}, ${game.black.name}`}</p>
          <p className="truncate text-meta text-ink-3">{ago(t, locale, game.playedAt)}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 text-small">
        <span className={cx('font-semibold', outcome === 'win' ? 'text-emerald' : outcome === 'loss' ? 'text-ink' : 'text-ink-2')}>
          {outcome ? t.common[outcome] : game.result}
        </span>
        <span className="truncate text-meta text-ink-3">
          {accuracy !== null ? t.hub.accuracy(Math.round(accuracy)) : t.hub.toAnalyse}
        </span>
      </div>
    </Link>
  );
}

export function Home() {
  const t = useT();
  const me = useIdentity((s) => s.me);
  const name = useSettings((s) => s.name);
  const avatar = useSettings((s) => s.avatar);
  const [saved, setSaved] = useState<Saved | null>(null);
  const data = useStored(personal);
  const insightData = useStored(insights);

  useEffect(() => {
    setSaved(hasSavedGame());
    document.cookie = 'roque_home=1; path=/; max-age=31536000; samesite=lax';
  }, []);

  const accuracyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of insightData?.analysed ?? []) {
      const v = accuracyOf(item);
      if (v !== null) map.set(item.record.id, v);
    }
    return map;
  }, [insightData]);

  const games = data?.games.slice(0, 8);
  const earnedMedals = data?.medals.filter((m) => m.level > 0).length ?? 0;
  const streak = data?.progress.streak ?? 0;
  const displayName = me && !me.guest ? me.name : name || t.you.anonymous;

  return (
    <div className="feed">
      <h1 className="sr-only">{t.nav.home}</h1>

      <div className="feed-main">
        {saved && <ResumeCard saved={saved} />}
        <DailyCard />

        <section aria-labelledby="games-heading">
          <Heading id="games-heading" href="/profile" more={games && games.length > 0 ? t.hub.all : undefined}>{t.hub.yourGames}</Heading>
          {games === undefined ? (
            <Inset><Card><div className="h-32" /></Card></Inset>
          ) : games.length > 0 ? (
            <div className="rail-row">
              {games.map((game) => <GameCard key={game.id} game={game} accuracy={accuracyById.get(game.id) ?? null} />)}
            </div>
          ) : (
            <Inset>
              <Card>
                <Empty title={t.home.recentEmpty} action={<ButtonLink href="/play" variant="primary" size="sm">{t.nav.play}</ButtonLink>}>
                  {t.home.recentEmptyHint}
                </Empty>
              </Card>
            </Inset>
          )}
        </section>

        <section aria-labelledby="opponents-heading">
          <Heading id="opponents-heading" href="/play/computer" more={t.hub.opponentsMore}>{t.hub.opponents}</Heading>
          <div className="rail-row">
            {PERSONA_ORDER.map((id: PersonaId) => (
              <Card key={id} className="flex w-[172px] flex-col items-center gap-2.5 p-4 text-center">
                <PlayerAvatar name={PERSONAS[id].name} persona={id} size={56} />
                <div className="grid gap-0.5">
                  <p className="text-body font-semibold text-ink">{PERSONAS[id].name}</p>
                  <p className="line-clamp-1 text-meta text-ink-2">{t.personas[id].style}</p>
                  <p className="tabular font-mono text-meta text-ink-3">{strength(t, id)}</p>
                </div>
                <ButtonLink href={`/play/computer?opponent=${id}`} variant="soft" size="sm" className="mt-auto w-full">
                  {t.hub.challenge}
                </ButtonLink>
              </Card>
            ))}
          </div>
        </section>
      </div>

      <aside className="feed-rail">
        <Card className="grid gap-4">
          <Link href="/profile" className="flex items-center gap-3.5 rounded-lg transition-colors duration-100 hover:opacity-90">
            <PlayerAvatar name={displayName} avatar={avatar} size={48} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-section font-semibold text-ink">{displayName}</p>
              <p className="truncate text-small text-ink-3">{me && !me.guest ? me.name : t.you.local}</p>
            </div>
          </Link>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center gap-2 rounded-lg bg-raised px-2.5 py-2.5">
              <Icon name="flame" size={18} className={cx('shrink-0', streak > 0 ? 'text-emerald' : 'text-ink-3')} />
              <span className="truncate text-meta font-medium text-ink">{t.hub.streakLabel(streak)}</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-raised px-2.5 py-2.5">
              <Icon name="medal" size={18} className={cx('shrink-0', earnedMedals > 0 ? 'text-gold' : 'text-ink-3')} />
              <span className="truncate text-meta font-medium text-ink">{t.hub.medalsLabel(earnedMedals)}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <ButtonLink href="/play" variant="primary" className="w-full">{t.tabs.play}</ButtonLink>
            <ButtonLink href="/analysis" variant="secondary" className="w-full">{t.tabs.analysis}</ButtonLink>
          </div>
        </Card>

        {insightData && insightData.analysed.length > 0 && <CoachList insights={insightData.analysed} />}

        <Section title={t.hub.explore}>
          <RowLink href="/training/tactics" chevron>
            <Icon name="puzzle" size={20} className="shrink-0 text-emerald" />
            <span className="flex-1 font-medium">{t.training.tactics}</span>
          </RowLink>
          <RowLink href="/training/rush" chevron>
            <Icon name="blitz" size={20} className="shrink-0 text-ink-2" />
            <span className="flex-1 font-medium">{t.training.rush}</span>
          </RowLink>
          <RowLink href="/training/endgames" chevron>
            <Icon name="training" size={20} className="shrink-0 text-ink-2" />
            <span className="flex-1 font-medium">{t.training.endgames}</span>
          </RowLink>
          <RowLink href="/profile/dna" chevron>
            <Icon name="analysis" size={20} className="shrink-0 text-ink-2" />
            <span className="flex-1 font-medium">{t.dna.title}</span>
          </RowLink>
        </Section>
      </aside>
    </div>
  );
}
