'use client';

import { Game, Position } from '@roque/chess-core';
import { PERSONA_ORDER, PERSONAS, type PersonaId } from '@roque/chess-engine';
import { MiniBoard } from '@roque/ui/board';
import { Icon, type IconName } from '@roque/ui/icons';
import { Portrait } from '@roque/ui/portraits';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { cardClass } from '@/components/ui/Card';
import { BigPiece, Cover, type ToneName } from '@/components/ui/Cover';
import { Rail } from '@/components/ui/Rail';
import { strength } from '@/features/play/ComputerSetup';
import { QuickCard } from '@/features/play/QuickCard';
import { CoachList } from '@/features/profile/CoachList';
import { MedalStrip } from '@/features/profile/Medals';
import { CLASSICS } from '@/features/training/content/history';
import { LESSONS } from '@/features/training/content/lessons';
import { useText } from '@/features/training/parts';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { accuracyOf, insights } from '@/lib/insights';
import { personal, type Personal } from '@/lib/personal';
import { dailyPuzzle, dayKey } from '@/lib/puzzles';
import { useStored } from '@/lib/useStored';
import { hasSavedGame } from '@/stores/localGame';
import { useSettings } from '@/stores/settings';
import { GameCard, opponentOf, outcomeOf } from './GameCard';

type Saved = NonNullable<ReturnType<typeof hasSavedGame>>;

interface FeatureProps { tone?: ToneName; persona?: string; icon: IconName; label: string; title: string; note: string; href: string; action: string; strong?: boolean; children: ReactNode }
/** A picture, what it is, and one button. */
function Feature({ tone, persona, icon, label, title, note, href, action, strong, children }: FeatureProps) {
  return (
    <li className={cx(cardClass, 'flex w-[286px] flex-col overflow-hidden min-[400px]:w-[304px]')}>
      <Link href={href} tabIndex={-1} aria-hidden="true"><Cover tone={tone} persona={persona} className="h-48">{children}</Cover></Link>
      <div className="flex flex-1 flex-col p-4">
        <p className="flex items-center gap-1.5 text-small font-semibold text-emerald"><Icon name={icon} size={19} />{label}</p>
        <h3 className="mt-1.5 truncate text-[1.25rem] leading-7">{title}</h3>
        <p className="truncate text-body text-ink-2">{note}</p>
        <ButtonLink href={href} variant={strong ? 'primary' : 'soft'} size="bar" className="mt-4">{action}</ButtonLink>
      </div>
    </li>
  );
}
const board = 'absolute left-1/2 top-1/2 w-[156px] -translate-x-1/2 -translate-y-1/2 rounded-lg';

/** The game left open, as it stands. */
function Resume({ saved }: { saved: Saved }) {
  const t = useT();
  const look = useSettings((s) => s.pieces);
  const game = useMemo(() => Game.fromUci(saved.moves, { fen: saved.config.fen ?? undefined, chess960: saved.config.chess960 }), [saved]);
  const { you, persona } = saved.config;
  return (
    <Feature strong tone="forest" persona={persona ?? undefined} icon="home" label={t.hub.resume} title={persona ? t.hub.against(PERSONAS[persona].name) : t.hub.solo} note={!you || game.turn === you ? t.home.yourMove : t.home.theirMove} href="/play/board" action={t.home.resumeAction}>
      <MiniBoard fen={game.position.toFen()} last={game.history.at(-1)?.move} orientation={you ?? 'w'} look={look} className={board} />
    </Feature>
  );
}

/** Today's puzzle, as the solver will find it. */
function Daily({ own, strong }: { own: Personal; strong: boolean }) {
  const t = useT();
  const look = useSettings((s) => s.pieces);
  const puzzle = useStored(() => dailyPuzzle().catch(() => null));
  const done = own.progress.attempts.find((a) => a.kind === 'daily' && a.ref === dayKey());
  const shown = useMemo(() => { if (!puzzle) return null; const g = Game.fromUci(puzzle.lead ? [puzzle.lead] : [], { fen: puzzle.fen }); return { fen: g.position.toFen(), last: g.history.at(-1)?.move ?? null, you: Position.fromFen(g.position.toFen()).turn }; }, [puzzle]);
  return (
    <Feature strong={strong && !done} tone="mint" icon="puzzle" label={t.hub.dailyLabel} title={done ? (done.solved ? t.hub.solved : t.hub.missed) : t.hub.find} note={done ? (done.solved ? t.training.dailyDone : t.training.dailyMissed) : shown ? t.training.turn[shown.you] : ' '} href={done ? '/training/tactics' : '/training/daily'} action={done ? t.hub.dailyAfter : t.hub.dailyGo}>
      {shown && <MiniBoard fen={shown.fen} last={shown.last} orientation={shown.you} look={look} className={board} />}
    </Feature>
  );
}

/** What to do next, in pictures. */
function Today({ own, saved }: { own: Personal; saved: Saved | null }) {
  const t = useT();
  const text = useText();
  const beaten = new Set(own.games.filter((g) => outcomeOf(g) === 'win').map((g) => opponentOf(g)?.persona));
  const next = PERSONA_ORDER.find((id) => !beaten.has(id));
  const rival: PersonaId = next ?? 'architect';
  const classic = CLASSICS[Math.floor(Date.now() / 86_400_000) % CLASSICS.length]!;
  const lesson = LESSONS.find((l) => !own.progress.solved.has(`lesson:${l.id}`));
  return (
    <Rail title={t.hub.today}>
      {saved && <Resume saved={saved} />}
      <Daily own={own} strong={!saved} />
      <Feature persona={rival} icon="trophy" label={next ? t.hub.nextOpponent : t.hub.rematchOpponent} title={PERSONAS[rival].name} note={`${t.personas[rival].style}, ${strength(t, rival)}`} href={`/play/computer?opponent=${rival}`} action={t.hub.challenge}>
        <Portrait id={rival} size={184} bare className="absolute bottom-0 left-1/2 -translate-x-1/2" />
      </Feature>
      <Feature tone="forest" icon="classical" label={t.hub.legend} title={text(classic.title)} note={`${classic.white}, ${classic.year}`} href={`/training/history?id=${classic.id}`} action={t.hub.relive}>
        <BigPiece color="b" type="k" className="-bottom-5 right-3 w-44" /><BigPiece color="w" type="q" className="-bottom-4 left-4 w-44" />
      </Feature>
      {lesson && (
        <Feature tone="sun" icon="openings" label={t.hub.lesson} title={text(lesson.title)} note={t.training.branches[lesson.branch]} href={`/training/learn?id=${lesson.id}`} action={t.hub.lessonGo}>
          <BigPiece color="w" type="b" className="-bottom-5 right-2 w-40" /><BigPiece color="b" type="n" className="-bottom-5 left-4 w-48" />
        </Feature>
      )}
    </Rail>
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
        <li key={id} className={cx(cardClass, 'flex w-[166px] flex-col overflow-hidden')}>
          <Cover persona={id} className="h-32"><Portrait id={id} size={126} bare className="absolute bottom-0 left-1/2 -translate-x-1/2" /></Cover>
          <div className="flex flex-1 flex-col p-3 text-center">
            <h3 className="truncate text-[1.0625rem] leading-6">{PERSONAS[id].name}</h3>
            <p className="line-clamp-2 min-h-10 text-small text-ink-2">{t.personas[id].style}</p>
            <p className="tabular mb-3 mt-0.5 text-small text-ink-3">{strength(t, id)}</p>
            <Button variant="soft" className="mt-auto" aria-label={`${t.hub.challenge} ${PERSONAS[id].name}`} onClick={() => { set({ opponent: id }); router.push('/play/computer'); }}>{t.hub.challenge}</Button>
          </div>
        </li>
      ))}
    </Rail>
  );
}

export function Home() {
  const t = useT();
  const [saved, setSaved] = useState<Saved | null>(null);
  const reviewed = useStored(insights);
  const own = useStored(personal);
  useEffect(() => setSaved(hasSavedGame()), []);
  const accuracy = useMemo(() => new Map(reviewed?.analysed.map((i) => [i.record.id, accuracyOf(i)])), [reviewed]);
  return (
    <div className="feed">
      <h1 className="sr-only">{t.nav.home}</h1>
      <div className="feed-main">
        {own ? <Today own={own} saved={saved} /> : <div aria-busy="true" className="h-[416px]" />}
        {own && own.games.length > 0 && (
          <Rail title={t.hub.yourGames} href="/profile/games" more={t.hub.all}>
            {own.games.slice(0, 10).map((g) => <li key={g.id}><GameCard game={g} accuracy={accuracy.get(g.id) ?? null} /></li>)}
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
