'use client';

import { Icon, type IconName } from '@roque/ui/icons';
import { Check, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { Relief } from '@/components/ui/Relief';
import { Segmented } from '@/components/ui/Segmented';
import { Stage } from '@/components/ui/Stage';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { remember } from '@/lib/known';
import { dayKey } from '@/lib/puzzles';
import { FRESH, progress, type Progress } from '@/lib/training';
import { useStored } from '@/lib/useStored';
import { ENDGAMES } from './content/endgames';
import { CLASSICS } from './content/history';
import { LESSONS } from './content/lessons';
import { useText } from './parts';

type Level = 'beginner' | 'intermediate' | 'advanced';
interface Stop { id: string; title: string; href: string; done: boolean }

/** Lessons, endgames and famous games in one order of difficulty. */
function useLevels(solved: ReadonlySet<string>): Record<Level, Stop[]> {
  const text = useText();
  const lesson = (branches: string[]) => LESSONS.filter((l) => branches.includes(l.branch)).map((l) => ({ id: `l${l.id}`, title: text(l.title), href: `/training/learn?id=${l.id}`, done: solved.has(`lesson:${l.id}`) }));
  const endgame = (test: (e: (typeof ENDGAMES)[number]) => boolean) => ENDGAMES.filter(test).map((e) => ({ id: `e${e.id}`, title: text(e.title), href: `/training/endgames?id=${e.id}`, done: solved.has(`endgame:${e.id}`) }));
  const easy = (id: string) => id === 'queen' || id === 'rook';
  return {
    beginner: [...lesson(['base']), ...endgame((e) => easy(e.id))],
    intermediate: [...lesson(['tactics', 'strategy']), ...endgame((e) => e.group === 'pawns')],
    advanced: [...endgame((e) => e.group !== 'pawns' && !easy(e.id)), ...CLASSICS.map((c) => ({ id: `c${c.id}`, title: text(c.title), href: `/training/history?id=${c.id}`, done: solved.has(`history:${c.id}`) }))],
  };
}

/** One thing to do now: today's puzzle, then what is due, then the next step of the path. */
function Now({ stats, next }: { stats: Progress; next: Stop | undefined }) {
  const t = useT(), l = t.learn;
  const today = stats.attempts.some((a) => a.kind === 'daily' && a.ref === dayKey());
  const now = !today ? { title: t.training.daily, note: l.dailyNote, href: '/training/daily', go: t.hub.dailyGo, piece: 'q' as const } : stats.due ? { title: l.mistakes, note: t.training.due(stats.due), href: '/training/review', go: l.go, piece: 'r' as const } : next ? { title: next.title, note: t.front.lesson, href: next.href, go: stats.solved.size ? l.continue : l.go, piece: 'b' as const } : { title: l.tactics, note: l.tacticsNote, href: '/training/tactics', go: l.go, piece: 'q' as const };
  return (
    <Stage as="section" cut={false} className="h-[300px] rounded-xl min-[900px]:h-[440px]">
      <Relief type={now.piece} className="absolute -bottom-[7%] right-[-17%] h-[92%] min-[560px]:right-[-2%] min-[900px]:right-[-9%] min-[900px]:h-[94%]" />
      <div className="relative flex h-full flex-col justify-between p-5 min-[900px]:p-8">
        <div className="grid max-w-[64%] gap-2"><h2 className="headline text-[2.25rem] min-[900px]:text-[3.25rem]">{now.title}</h2><p className="max-w-[15ch] text-ink-2 min-[900px]:max-w-[20ch]">{now.note}</p></div>
        <ButtonLink href={now.href} variant="primary" size="xl" className="self-start min-[900px]:min-w-48">{now.go}</ButtonLink>
      </div>
    </Stage>
  );
}

function Mode({ href, icon, title, value }: { href: string; icon: IconName; title: string; value?: string | number | null }) {
  return <li><Link href={href} className="flex h-14 items-center gap-4 transition-colors duration-100 hover:bg-raised min-[900px]:h-[71px]"><Icon name={icon} size={22} className="shrink-0 text-ink-2" /><span className="min-w-0 flex-1 truncate text-[1.0625rem] font-semibold">{title}</span>{value !== undefined && value !== null && <span className="figure text-[1.25rem]">{value}</span>}<ChevronRight size={18} className="shrink-0 text-ink-3" /></Link></li>;
}

const SHOWN = 6;
const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
/** One level at a time, opened where you are. */
function Path({ levels }: { levels: Record<Level, Stop[]> }) {
  const t = useT(), l = t.learn;
  const [id, setId] = useState<Level>(LEVELS.find((level) => levels[level].some((s) => !s.done)) ?? 'advanced');
  const [all, setAll] = useState(false);
  const steps = levels[id], done = steps.filter((s) => s.done).length, current = steps.findIndex((s) => !s.done);
  const from = all ? 0 : Math.max(0, Math.min((current < 0 ? steps.length : current) - 1, steps.length - SHOWN));
  return (
    <section>
      <Heading note={l.done(done, steps.length)}>{l.paths}</Heading>
      <Segmented label={l.paths} value={id} onChange={(next) => { setId(next); setAll(false); }} options={LEVELS.map((value) => ({ value, label: l.levels[value] }))} className="mb-4 min-[900px]:max-w-md" />
      <ol className="sheet min-[900px]:grid min-[900px]:grid-cols-2 min-[900px]:gap-x-4">
        {steps.slice(from, all ? undefined : from + SHOWN).map((s, i) => {
          const here = from + i === current;
          return <li key={s.id}><Link href={s.href} aria-label={`${s.title}, ${s.done ? t.training.step.done : here ? t.training.step.current : t.training.step.next}`} className="flex min-h-14 items-center gap-4 transition-colors duration-100 hover:bg-raised"><span className={cx('grid size-6 shrink-0 place-items-center rounded-full', s.done ? 'bg-emerald text-emerald-ink' : here ? 'border-2 border-ink' : 'border border-line-strong')}>{s.done && <Check size={14} strokeWidth={3.2} />}</span><span className={cx('min-w-0 flex-1 truncate', here ? 'font-semibold' : 'text-ink-2')}>{s.title}</span>{here && <ChevronRight size={18} className="text-ink-3" />}</Link></li>;
        })}
      </ol>
      {steps.length > SHOWN && <button type="button" onClick={() => setAll(!all)} aria-expanded={all} className="mx-auto mt-3 block h-11 rounded-full px-5 font-medium text-ink-2 hover:text-ink">{all ? l.less : l.allSteps(steps.length)}</button>}
    </section>
  );
}

export function TrainingHub() {
  const t = useT(), l = t.learn;
  const stats = useStored(progress);
  useEffect(() => { if (stats?.attempts.length) remember(); }, [stats]);
  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-12 pt-5 min-[900px]:px-10 min-[900px]:pt-10">
      <h1 className="headline mb-5 text-[2.25rem] min-[900px]:mb-8 min-[900px]:text-display">{l.title}</h1>
      <div key={stats ? 'own' : 'fresh'} className={stats ? undefined : 'first-visit'}><Body stats={stats ?? FRESH} /></div>
    </div>
  );
}

function Body({ stats }: { stats: Progress }) {
  const l = useT().learn;
  const levels = useLevels(stats.solved);
  const next = LEVELS.flatMap((level) => levels[level]).find((s) => !s.done);
  const rated = stats.attempts.some((a) => a.kind === 'tactic' && a.rating);
  const best = Math.max(0, ...Object.values(stats.best));
  const count = (kind: string) => [...stats.solved].filter((s) => s.startsWith(`${kind}:`)).length;
  return (
    <>
      <div className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-10">
        <Now stats={stats} next={next} />
        <ul className="sheet self-center">
          <Mode href="/training/tactics" icon="puzzle" title={l.tactics} value={rated ? Math.round(stats.rating.rating) : null} />
          <Mode href="/training/rush" icon="blitz" title={l.rush} value={best || null} />
          <Mode href="/training/review" icon="coach" title={l.mistakes} value={stats.due || null} />
          <Mode href="/training/endgames" icon="training" title={l.endgames} value={`${count('endgame')}/${ENDGAMES.length}`} />
          <Mode href="/training/history" icon="classical" title={l.famous} value={`${count('history')}/${CLASSICS.length}`} />
          <Mode href="/openings" icon="openings" title={l.repertoire} />
        </ul>
      </div>
      <div className="mt-9 min-[900px]:mt-12"><Path levels={levels} /></div>
    </>
  );
}
