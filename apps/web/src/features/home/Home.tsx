'use client';

import { Game, parseSan } from '@roque/chess-core';
import { PERSONA_ORDER, PERSONAS, type PersonaId } from '@roque/chess-engine';
import { parseTimeControl, speedOf } from '@roque/shared';
import { MiniBoard } from '@roque/ui/board';
import { Icon } from '@roque/ui/icons';
import { Portrait } from '@roque/ui/portraits';
import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { Emblem } from '@/components/ui/Emblem';
import { Spark } from '@/components/ui/Spark';
import { BigPiece, Stage } from '@/components/ui/Stage';
import { Goals, WeeklyChallenges } from '@/features/compete/Challenges';
import { strength } from '@/features/play/strength';
import { useStart } from '@/features/play/useStart';
import { CoachList } from '@/features/profile/CoachList';
import { ENDGAMES } from '@/features/training/content/endgames';
import { CLASSICS } from '@/features/training/content/history';
import { LESSONS } from '@/features/training/content/lessons';
import { useText } from '@/features/training/parts';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { weekStart } from '@/lib/challenges';
import { insights } from '@/lib/insights';
import { openingBook, openingName } from '@/lib/openings';
import { personal, type Personal } from '@/lib/personal';
import { dayKey } from '@/lib/puzzles';
import { placed, rivalry, scoreOf, settled, tierOf } from '@/lib/standing';
import { useStored } from '@/lib/useStored';
import { hasSavedGame } from '@/stores/localGame';
import { useSettings } from '@/stores/settings';
import { DailyPuzzle } from './DailyPuzzle';
import { Delta, GameRows } from './games';

const DAY = Math.floor(Date.now() / 86_400_000);
const QUICK = ['1+0', '3+2', '10+0'];

/** Who you are as a competitor, and the shortest way into a game. */
function Hero({ own, resume }: { own: Personal | undefined; resume: boolean }) {
  const t = useT();
  const start = useStart();
  const { control, opponent, set } = useSettings();
  const main = own?.standing.main ?? null, last = main?.points.at(-1);
  const tier = placed(main) ? tierOf(main.value) : null;
  return (
    <Stage as="section" className="min-[900px]:rounded-xl">
      <BigPiece type="n" className="-right-[8%] -top-[1%] w-[63%] max-w-[620px] min-[560px]:-right-[6%] min-[560px]:top-[-14%] min-[560px]:w-[66%] min-[900px]:-top-[22%] min-[900px]:right-[2%] min-[900px]:w-[46%]" />
      <div className="relative grid min-h-[500px] content-end gap-7 p-4 min-[560px]:min-h-[392px] min-[560px]:content-between min-[560px]:gap-10 min-[560px]:p-7 min-[900px]:min-h-[408px] min-[900px]:p-10">
        {!own ? <div className="h-32" aria-busy="true" /> : main ? (
          <div className="grid justify-items-start gap-1">
            <p className="text-body font-medium text-ink-2">{t.compete.rating} {t.time[main.id].toLowerCase()}</p>
            <Link href="/compete" aria-label={`${t.compete.rating} ${t.time[main.id]} ${main.value}`} className="flex items-end gap-4 rounded-sm"><span className="figure text-[5rem] min-[560px]:text-[6rem] min-[900px]:text-[8.5rem]">{main.value}</span><span className="mb-2 min-[900px]:mb-4">{last && <Delta change={own.standing.changes.get(last.id)} className="text-[1.125rem]" />}</span></Link>
            <div className="mt-2 flex items-center gap-3">{tier && <Emblem tier={tier.id} size={36} />}<span className="grid text-small"><span className="font-semibold text-ink">{tier ? t.compete.tier[tier.id] : t.compete.provisional}</span><span className="text-ink-2">{t.compete.estimated}</span></span>{main.points.length > 2 && <Spark values={settled(main).slice(-20).map((p) => p.value)} className="ml-3 h-9 w-28" />}</div>
          </div>
        ) : (
          <div className="grid gap-3"><h2 className="headline max-w-[9ch] text-[3rem] min-[560px]:text-[3.75rem] min-[900px]:max-w-[11ch] min-[900px]:text-[5.25rem]">{t.front.line}</h2><p className="max-w-[30ch] text-ink-2 min-[900px]:text-[1.0625rem]">{t.front.intro}</p></div>
        )}
        <div className="grid gap-3">
          <div className="flex flex-wrap gap-2">
            {resume ? <><ButtonLink href="/play/board" variant="primary" size="xl" className="max-[559px]:flex-1">{t.front.resume}</ButtonLink><Button variant="secondary" size="xl" onClick={() => start()}>{t.front.play}<span className="tabular font-mono text-body">{control}</span></Button></>
              : <Button variant="primary" size="xl" className="min-w-56 max-[559px]:flex-1" onClick={() => start()}>{t.front.play}<span className="tabular font-mono text-body opacity-70">{control}</span></Button>}
            <ButtonLink href="/play/computer" variant="secondary" size="xl" className="px-3 max-[359px]:hidden"><Portrait id={opponent} size={34} /><span className="max-[559px]:sr-only">{PERSONAS[opponent].name}</span></ButtonLink>
          </div>
          <ul className="grid grid-cols-4 overflow-hidden rounded-md border border-line-strong min-[560px]:max-w-[540px] [&>*+*]:border-l [&>*]:border-line-strong">
            {QUICK.map((c) => { const speed = speedOf(parseTimeControl(c)!); return <li key={c}><button type="button" aria-label={`${t.front.quick}, ${t.time[speed]} ${c}`} onClick={() => { set({ control: c }); start({ control: c }); }} className="grid h-16 w-full content-center justify-items-center gap-0.5 bg-stage/70 transition-colors duration-100 hover:bg-raised active:bg-hover"><span className="tabular font-display text-[1.125rem] font-bold leading-6">{c}</span><span className="text-meta text-ink-2">{t.time[speed]}</span></button></li>; })}
            <li><Link href="/play" className="grid h-16 content-center justify-items-center gap-1 bg-stage/70 transition-colors duration-100 hover:bg-raised active:bg-hover"><SlidersHorizontal size={19} strokeWidth={2} /><span className="max-w-full truncate px-1 text-meta text-ink-2">{t.front.custom}</span></Link></li>
          </ul>
        </div>
      </div>
    </Stage>
  );
}

/** Someone to beat: the next step on the ladder, or a different face each day once all have fallen. */
function Rival({ own }: { own: Personal }) {
  const t = useT();
  const beaten = new Set(own.games.filter((g) => scoreOf(g) === 1).map((g) => (g.you === 'w' ? g.black : g.white).persona));
  const id: PersonaId = PERSONA_ORDER.find((p) => !beaten.has(p)) ?? PERSONA_ORDER[DAY % PERSONA_ORDER.length]!;
  const past = rivalry(own.games, id);
  return (
    <section>
      <Heading href="/play/computer" more={t.hub.opponentsMore}>{t.front.opponent}</Heading>
      <Link href={`/play/computer?opponent=${id}`} className="group block">
        <Stage className="h-64 rounded-lg min-[900px]:h-72 min-[1160px]:h-[404px]">
          <Portrait id={id} size="100%" bare className="absolute -right-[7%] bottom-0 !h-full !w-auto min-[1160px]:!h-[80%]" />
          <span className="absolute inset-y-0 left-0 grid w-[46%] content-between p-4"><span className="grid gap-1"><span className="headline text-[1.75rem]">{PERSONAS[id].name}</span><span className="text-small text-ink-2">{t.personas[id].style}</span></span><span className="grid gap-1"><span className="figure text-[2.25rem]">{strength(t, id).replace('≈ ', '')}</span><span className="text-small text-ink-2">{past.games ? t.front.headToHead(past.wins, past.draws, past.losses) : t.front.firstTime}</span></span></span>
        </Stage>
        <span className="flex h-12 items-center justify-between font-semibold">{t.hub.challenge} {PERSONAS[id].name}<ArrowRight size={18} className="transition-transform duration-150 group-hover:translate-x-1" /></span>
      </Link>
    </section>
  );
}

/** The running week, in four figures. */
function Week({ own }: { own: Personal }) {
  const t = useT();
  const from = weekStart(), games = own.games.filter((g) => g.playedAt >= from && scoreOf(g) !== null);
  const solved = new Set(own.progress.attempts.filter((a) => a.at >= from && a.solved && ['tactic', 'rush', 'daily'].includes(a.kind)).map((a) => a.ref)).size;
  const seconds = [...own.time].reduce((n, [at, s]) => (at >= from ? n + s : n), 0);
  const cells: [string, ReactNode][] = [[t.front.played, games.length], [t.front.win, games.filter((g) => scoreOf(g) === 1).length], [t.front.solved, solved], [t.front.time, t.you.duration(Math.round(seconds / 60))]];
  return (
    <section>
      <Heading note={own.progress.streak > 0 && <span className="flex items-center gap-1 font-semibold text-apricot-text"><Icon name="flame" size={16} />{t.hub.streakLabel(own.progress.streak)}</span>}>{t.front.week}</Heading>
      <dl className="grid grid-cols-[1fr_1fr_1fr_auto] gap-x-2 border-y border-line py-4">{cells.map(([label, value]) => <div key={label} className="grid content-end gap-1.5"><dd className="figure order-first whitespace-nowrap text-[1.625rem]">{value}</dd><dt className="text-small text-ink-2">{label}</dt></div>)}</dl>
    </section>
  );
}

const OPENINGS = ['Italian Game', 'Ruy Lopez', 'Sicilian Defense', 'French Defense', 'Caro-Kann Defense', "Queen's Gambit", "King's Indian Defense", 'Nimzo-Indian Defense', 'English Opening', 'Scotch Game', 'Slav Defense', 'Vienna Game', "King's Gambit", 'Scandinavian Defense'];

/** Things worth a look, each with its position. */
function Discover({ own }: { own: Personal }) {
  const t = useT(), text = useText(), locale = useLocale();
  const look = useSettings((s) => s.pieces);
  const book = useStored(openingBook);
  const classic = CLASSICS[DAY % CLASSICS.length]!;
  const lesson = LESSONS.find((l) => !own.progress.solved.has(`lesson:${l.id}`)) ?? LESSONS[DAY % LESSONS.length]!;
  const endgame = ENDGAMES.find((e) => !own.progress.solved.has(`endgame:${e.id}`)) ?? ENDGAMES[DAY % ENDGAMES.length]!;
  const opening = book?.list.find((o) => o.name === OPENINGS[DAY % OPENINGS.length]);
  const mate = useMemo(() => finalOf(classic.moves), [classic]);
  const items = [
    opening && { id: 'opening', label: t.front.opening, title: openingName(opening.name, locale), note: opening.eco, href: `/openings?line=${encodeURIComponent(opening.moves.join(' '))}`, go: t.front.openingGo, fen: Game.fromUci(opening.moves).position.toFen(), side: 'w' as const },
    { id: 'legend', label: t.front.legend, title: text(classic.title), note: `${classic.white}, ${classic.year}`, href: `/training/history?id=${classic.id}`, go: t.front.legendGo, fen: mate, side: classic.side },
    { id: 'lesson', label: t.front.lesson, title: text(lesson.title), note: t.training.branches[lesson.branch], href: `/training/learn?id=${lesson.id}`, go: t.front.lessonGo, fen: lesson.steps[0]!.fen, side: 'w' as const },
    { id: 'endgame', label: t.front.endgame, title: text(endgame.title), note: endgame.goal === 'win' ? t.common.win : t.common.draw, href: `/training/endgames?id=${endgame.id}`, go: t.front.endgameGo, fen: endgame.fen, side: (endgame.fen.split(' ')[1] as 'w' | 'b') },
  ].filter((i) => Boolean(i)) as { id: string; label: string; title: string; note: string; href: string; go: string; fen: string; side: 'w' | 'b' }[];
  return (
    <section>
      <Heading href="/training" more={t.hub.all}>{t.front.path}</Heading>
      <ul className="grid gap-x-6 border-t border-line min-[700px]:grid-cols-2 min-[700px]:gap-y-8 min-[700px]:border-0 min-[1100px]:grid-cols-4">
        {items.map((i) => (
          <li key={i.id} className="max-[699px]:border-b max-[699px]:border-line">
            <Link href={i.href} className="group grid grid-cols-[104px_1fr] items-center gap-4 py-3 min-[700px]:grid-cols-1 min-[700px]:py-0">
              <MiniBoard fen={i.fen} orientation={i.side} look={look} className="rounded-sm" />
              <span className="grid min-w-0 gap-0.5"><span className="text-small text-ink-2">{i.label}</span><span className="text-section font-semibold leading-6">{i.title}</span><span className="text-small text-ink-2">{i.note}</span><span className="mt-1.5 flex items-center gap-1 text-small font-semibold">{i.go}<ArrowRight size={15} className="transition-transform duration-150 group-hover:translate-x-1" /></span></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
/** SAN move list to its last position. */
function finalOf(moves: string): string {
  const g = new Game();
  for (const san of moves.split(' ')) { const move = parseSan(g.position, san); if (!move) break; g.play(move); }
  return g.position.toFen();
}

export function Home() {
  const t = useT();
  const [resume, setResume] = useState(false);
  const own = useStored(personal), reviewed = useStored(insights);
  useEffect(() => setResume(hasSavedGame() !== null), []);
  const daily = own?.progress.attempts.find((a) => a.kind === 'daily' && a.ref === dayKey());
  const played = Boolean(own?.games.length);
  return (
    <div className="page min-[900px]:pt-6">
      <h1 className="sr-only">{t.nav.home}</h1>
      <div className="-mx-4 min-[700px]:-mx-7 min-[900px]:mx-0"><Hero own={own} resume={resume} /></div>
      {own ? (
        <div className="grid gap-12 pt-9 min-[900px]:gap-16 min-[900px]:pt-12">
          <div className="grid gap-12 min-[900px]:grid-cols-2 min-[900px]:gap-x-10 min-[1160px]:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,4fr)]">
            <section><Heading>{t.hub.dailyLabel}</Heading><DailyPuzzle key={dayKey()} done={daily ? daily.solved : null} /></section>
            <div className={cx('grid content-start gap-12', 'min-[900px]:gap-10')}><Goals own={own} />{played && <Week own={own} />}</div>
            <div className="min-[900px]:max-[1159px]:col-span-2"><Rival own={own} /></div>
          </div>
          <div className="grid gap-12 min-[900px]:grid-cols-[minmax(0,7fr)_minmax(0,6fr)] min-[900px]:gap-x-14">
            {played ? <section><Heading href="/profile/games" more={reviewed?.pending.length ? t.front.waiting(reviewed.pending.length) : t.front.recentAll}>{t.front.recent}</Heading><GameRows boards games={own.games.slice(0, 6)} changes={own.standing.changes} accuracy={own.accuracy} /></section> : <Ladder />}
            <div className="grid content-start gap-12"><WeeklyChallenges own={own} more />{reviewed && reviewed.analysed.length > 0 && <CoachList insights={reviewed.analysed} />}</div>
          </div>
          <Discover own={own} />
        </div>
      ) : <div className="h-[900px]" aria-busy="true" />}
    </div>
  );
}

/** Before the first game: the eight to beat, in order. */
function Ladder() {
  const t = useT();
  return (
    <section>
      <Heading href="/play/computer" more={t.hub.all}>{t.rivals.title}</Heading>
      <ol className="lines border-y border-line">
        {PERSONA_ORDER.slice(0, 5).map((id) => <li key={id}><Link href={`/play/computer?opponent=${id}`} className="flex items-center gap-3 py-2.5 transition-colors duration-100 hover:bg-raised min-[900px]:px-2"><Portrait id={id} size={44} /><span className="grid min-w-0 flex-1"><span className="font-semibold">{PERSONAS[id].name}</span><span className="truncate text-small text-ink-2">{t.personas[id].style}</span></span><span className="figure text-[1.375rem]">{strength(t, id).replace('≈ ', '')}</span></Link></li>)}
      </ol>
    </section>
  );
}
