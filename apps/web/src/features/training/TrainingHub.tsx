'use client';

import { isProvisional } from '@roque/ratings';
import { MiniBoard } from '@roque/ui/board';
import { Icon, type IconName } from '@roque/ui/icons';
import { Check, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { Bar } from '@/components/ui/Spark';
import { Stage } from '@/components/ui/Stage';
import { CoachList } from '@/features/profile/CoachList';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { insights } from '@/lib/insights';
import { dailyPuzzle, dayKey } from '@/lib/puzzles';
import { progress, type Progress } from '@/lib/training';
import { useStored } from '@/lib/useStored';
import { useSettings } from '@/stores/settings';
import { ENDGAMES } from './content/endgames';
import { CLASSICS } from './content/history';
import { LESSONS } from './content/lessons';
import { useText } from './parts';

const THEMES = ['mateIn1', 'mateIn2', 'fork', 'pin', 'skewer', 'discoveredAttack', 'sacrifice', 'backRankMate', 'hangingPiece', 'trappedPiece', 'deflection', 'defensiveMove', 'kingsideAttack', 'rookEndgame', 'pawnEndgame'];
type Level = 'beginner' | 'intermediate' | 'advanced';
interface Stop { id: string; title: string; href: string; done: boolean; fen: string }

/** Lessons, endgames and famous games in one order of difficulty. */
function useLevels(solved: ReadonlySet<string>): Record<Level, Stop[]> {
  const text = useText();
  const lesson = (branches: string[]) => LESSONS.filter((l) => branches.includes(l.branch)).map((l) => ({ id: `l${l.id}`, title: text(l.title), href: `/training/learn?id=${l.id}`, done: solved.has(`lesson:${l.id}`), fen: l.steps[0]!.fen }));
  const endgame = (test: (e: (typeof ENDGAMES)[number]) => boolean) => ENDGAMES.filter(test).map((e) => ({ id: `e${e.id}`, title: text(e.title), href: `/training/endgames?id=${e.id}`, done: solved.has(`endgame:${e.id}`), fen: e.fen }));
  const easy = (id: string) => id === 'queen' || id === 'rook';
  return {
    beginner: [...lesson(['base']), ...endgame((e) => easy(e.id))],
    intermediate: [...lesson(['tactics', 'strategy']), ...endgame((e) => e.group === 'pawns')],
    advanced: [...endgame((e) => e.group !== 'pawns' && !easy(e.id)), ...CLASSICS.map((c) => ({ id: `c${c.id}`, title: text(c.title), href: `/training/history?id=${c.id}`, done: solved.has(`history:${c.id}`), fen: '' }))],
  };
}

/** One thing to do now: today's puzzle, then what is due, then the next step of the path. */
function Now({ stats, next }: { stats: Progress; next: Stop | undefined }) {
  const t = useT(), l = t.learn;
  const look = useSettings((s) => s.pieces);
  const [fen, setFen] = useState<string | null>(null);
  const today = stats.attempts.some((a) => a.kind === 'daily' && a.ref === dayKey());
  useEffect(() => { if (!today) dailyPuzzle().then((p) => setFen(p.fen), () => undefined); }, [today]);
  const now = !today ? { title: t.training.daily, note: l.dailyNote, href: '/training/daily', go: t.hub.dailyGo, fen } : stats.due ? { title: l.mistakes, note: t.training.due(stats.due), href: '/training/review', go: l.go, fen: null } : next ? { title: next.title, note: t.front.lesson, href: next.href, go: stats.solved.size ? l.continue : l.go, fen: next.fen || null } : { title: l.tactics, note: l.tacticsNote, href: '/training/tactics', go: l.go, fen: null };
  return (
    <Stage as="section" className="-mx-4 min-[700px]:-mx-7 min-[900px]:mx-0 min-[900px]:rounded-xl">
      <div className={cx('grid items-center gap-6 p-4 py-6 min-[700px]:p-7 min-[900px]:p-10', Boolean(now.fen) && 'grid-cols-[minmax(0,1fr)_minmax(0,42%)] min-[700px]:grid-cols-[minmax(0,1fr)_280px]')}>
        <div className="grid justify-items-start gap-2"><p className="text-small font-medium text-ink-2">{l.now}</p><h2 className="headline text-[2rem] min-[700px]:text-[3.25rem]">{now.title}</h2><p className="text-ink-2">{now.note}</p><ButtonLink href={now.href} variant="primary" size="xl" className="mt-4">{now.go}</ButtonLink></div>
        {now.fen && <MiniBoard fen={now.fen} look={look} orientation="w" className="rounded-sm" />}
      </div>
    </Stage>
  );
}

function Mode({ href, icon, title, note, value, tone }: { href: string; icon: IconName; title: string; note: string; value?: string | number | null; tone?: 'apricot' }) {
  return <li className="border-b border-line"><Link href={href} className="flex min-h-[76px] items-center gap-4 py-3 transition-colors duration-100 hover:bg-raised min-[900px]:px-2"><Icon name={icon} size={26} className={cx('shrink-0', tone && 'text-apricot-text')} /><span className="grid min-w-0 flex-1"><span className="text-section font-semibold leading-6">{title}</span><span className="text-small text-ink-2">{note}</span></span>{value !== undefined && value !== null && <span className="figure text-[1.375rem]">{value}</span>}<ChevronRight size={18} className="shrink-0 text-ink-3" /></Link></li>;
}

function Path({ id, steps }: { id: Level; steps: Stop[] }) {
  const t = useT(), l = t.learn;
  const done = steps.filter((s) => s.done).length, current = steps.findIndex((s) => !s.done);
  const [all, setAll] = useState(false);
  const from = all ? 0 : Math.max(0, Math.min((current < 0 ? steps.length : current) - 1, steps.length - 5));
  return (
    <div>
      <div className="flex items-end justify-between gap-3"><h3 className="headline text-[1.375rem]">{l.levels[id]}</h3><span className="tabular font-mono text-small text-ink-2">{l.done(done, steps.length)}</span></div>
      <p className="mb-3 mt-1 text-small text-ink-2">{l.levelText[id]}</p>
      <Bar value={done / steps.length} tone="emerald" />
      <ol className="lines mt-1">
        {steps.slice(from, all ? undefined : from + 5).map((s, i) => {
          const here = from + i === current;
          return <li key={s.id}><Link href={s.href} aria-label={`${s.title}, ${s.done ? t.training.step.done : here ? t.training.step.current : t.training.step.next}`} className="flex min-h-12 items-center gap-3 transition-colors duration-100 hover:bg-raised min-[900px]:px-2"><span className={cx('grid size-5 shrink-0 place-items-center rounded-[4px]', s.done ? 'bg-emerald text-emerald-ink' : here ? 'border-2 border-ink' : 'border border-line-strong')}>{s.done && <Check size={13} strokeWidth={3.2} />}</span><span className={cx('min-w-0 flex-1 truncate', here ? 'font-semibold' : 'text-ink-2')}>{s.title}</span>{here && <ChevronRight size={17} />}</Link></li>;
        })}
      </ol>
      {steps.length > 5 && <button type="button" onClick={() => setAll(!all)} aria-expanded={all} className="mt-1 h-10 rounded-sm text-small font-medium text-ink-2 hover:text-ink min-[900px]:px-2">{all ? t.common.close : t.hub.all}</button>}
    </div>
  );
}

export function TrainingHub() {
  const t = useT(), l = t.learn;
  const stats = useStored(progress);
  return (
    <div className="page pt-5 min-[900px]:pt-10">
      <header className="mb-6 grid gap-2"><h1 className="headline text-[2rem] min-[900px]:text-display">{l.title}</h1><p className="text-ink-2">{l.lead}</p></header>
      {stats ? <Body stats={stats} /> : <div className="h-[900px]" aria-busy="true" />}
    </div>
  );
}

function Body({ stats }: { stats: Progress }) {
  const t = useT(), l = t.learn, locale = useLocale();
  const reviewed = useStored(insights);
  const levels = useLevels(stats.solved);
  const next = [...levels.beginner, ...levels.intermediate, ...levels.advanced].find((s) => !s.done);
  const rated = stats.attempts.some((a) => a.kind === 'tactic' && a.rating);
  const best = Math.max(0, ...Object.values(stats.best));
  const count = (kind: string) => [...stats.solved].filter((s) => s.startsWith(`${kind}:`)).length;
  const skills = [...stats.themes].filter(([theme, r]) => r.tried >= 4 && t.puzzleThemes[theme] && !['short', 'long', 'veryLong'].includes(theme)).sort(([, a], [, b]) => a.solved / a.tried - b.solved / b.tried).slice(0, 8);
  return (
    <div className="grid gap-12 min-[900px]:gap-16">
      <Now stats={stats} next={next} />
      <ul className="-mt-4 grid border-t border-line min-[800px]:grid-cols-2 min-[800px]:gap-x-12">
        <Mode href="/training/tactics" icon="puzzle" title={l.tactics} note={rated ? `${l.level}${isProvisional(stats.rating) ? `, ${t.compete.provisional.toLowerCase()}` : ''}` : l.tacticsNote} value={rated ? Math.round(stats.rating.rating) : null} />
        <Mode href="/training/review" icon="coach" title={l.mistakes} note={stats.due ? t.training.due(stats.due) : stats.nextDue ? t.training.nextDue(new Date(stats.nextDue).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })) : t.training.nothingDue} value={stats.due || null} />
        <li className="border-b border-line py-3 min-[900px]:px-2">
          <div className="flex items-center gap-4"><Icon name="blitz" size={26} className="shrink-0 text-apricot-text" /><span className="grid flex-1"><span className="text-section font-semibold leading-6">{l.rush}</span><span className="text-small text-ink-2">{l.rushNote}</span></span>{best > 0 && <span className="figure text-[1.375rem]">{best}</span>}</div>
          <div className="mt-3 grid grid-cols-3 gap-2">{([['3', 'three'], ['5', 'five'], ['survival', 'survival']] as const).map(([mode, label]) => <Link key={mode} href={`/training/rush?mode=${mode}`} className="grid h-11 place-items-center rounded-md border border-line text-small font-semibold transition-colors duration-100 hover:border-ink hover:bg-raised">{l.rushModes[label]}</Link>)}</div>
        </li>
        <Mode href="/openings" icon="openings" title={l.repertoire} note={l.repertoireNote} />
        <Mode href="/training/endgames" icon="training" title={l.endgames} note={l.endgamesNote} value={`${count('endgame')}/${ENDGAMES.length}`} />
        <Mode href="/training/history" icon="classical" title={l.famous} note={l.famousNote} value={`${count('history')}/${CLASSICS.length}`} />
      </ul>
      <section><Heading>{l.paths}</Heading><div className="grid gap-10 border-t border-line pt-5 min-[900px]:grid-cols-3 min-[900px]:gap-x-12">{(['beginner', 'intermediate', 'advanced'] as const).map((id) => <Path key={id} id={id} steps={levels[id]} />)}</div></section>
      <div className="grid gap-12 min-[900px]:grid-cols-2 min-[900px]:gap-x-14">
        <section>
          <Heading>{l.themes}</Heading>
          <ul className="flex flex-wrap gap-2">{THEMES.map((theme) => <li key={theme}><Link href={`/training/tactics?theme=${theme}`} className="grid h-11 place-items-center rounded-md border border-line px-3.5 text-small font-medium transition-colors duration-100 hover:border-ink hover:bg-raised">{t.puzzleThemes[theme]}</Link></li>)}</ul>
        </section>
        <div className="grid content-start gap-12">
          {skills.length > 0 && <section><Heading>{l.skills}</Heading><ul className="lines border-y border-line">{skills.map(([theme, r]) => { const rate = r.solved / r.tried; return <li key={theme}><Link href={`/training/tactics?theme=${theme}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-3 transition-colors duration-100 hover:bg-raised min-[900px]:px-2"><span className="font-medium">{t.puzzleThemes[theme]}</span><span className="tabular text-small text-ink-2">{l.success(Math.round(rate * 100))}</span><Bar value={rate} tone={rate >= 0.7 ? 'emerald' : 'ink'} className="col-span-2" /></Link></li>; })}</ul></section>}
          {reviewed && reviewed.analysed.length > 0 && <CoachList insights={reviewed.analysed} />}
        </div>
      </div>
    </div>
  );
}
