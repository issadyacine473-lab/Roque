'use client';

import { Check, ChevronRight, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { isProvisional } from '@roque/ratings';
import { EndgameArt, HistoryArt, PuzzleArt, RushArt } from '@/components/ui/Art';
import { ButtonLink } from '@/components/ui/Button';
import { Card, cardClass } from '@/components/ui/Card';
import { BigPiece, Cover } from '@/components/ui/Cover';
import { RowLink, Section } from '@/components/ui/Page';
import { Tile } from '@/components/ui/Tile';
import { CoachList } from '@/features/profile/CoachList';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { insights } from '@/lib/insights';
import { dayKey } from '@/lib/puzzles';
import { progress, type Progress } from '@/lib/training';
import { useStored } from '@/lib/useStored';
import { ENDGAMES } from './content/endgames';
import { CLASSICS } from './content/history';
import { LESSONS } from './content/lessons';
import { useText } from './parts';

/** Steps in order, each branch on its own line. Nothing is locked: the path only says what comes next. */
function Path({ solved }: { solved: Progress['solved'] }) {
  const t = useT();
  const text = useText();
  const branches = [
    ...(['base', 'tactics', 'strategy'] as const).map((id) => ({ id, steps: LESSONS.filter((l) => l.branch === id).map((l) => ({ id: l.id, title: text(l.title), href: `/training/learn?id=${l.id}`, done: solved.has(`lesson:${l.id}`) })) })),
    { id: 'endgames' as const, steps: ENDGAMES.map((e) => ({ id: e.id, title: text(e.title), href: `/training/endgames?id=${e.id}`, done: solved.has(`endgame:${e.id}`) })) },
  ];
  return (
    <section>
      <div className="mb-3 px-1"><h2 className="text-[1.3125rem] leading-7">{t.training.path}</h2><p className="text-small text-ink-2">{t.training.pathNote}</p></div>
      <div className="grid gap-3 sm:grid-cols-2">
        {branches.map(({ id, steps }) => {
          const done = steps.filter((s) => s.done).length;
          const current = steps.findIndex((s) => !s.done);
          const from = Math.max(0, Math.min(current < 0 ? steps.length - 4 : current - 1, steps.length - 4));
          return (
            <Card key={id} tight>
              <div className="flex items-baseline justify-between px-2 pb-1 pt-1"><h3 className="text-section">{t.training.branches[id]}</h3><span className="tabular text-small text-ink-2">{t.training.pathCount(done, steps.length)}</span></div>
              <div aria-hidden="true" className="mx-2 mb-2 flex gap-1">{steps.map((s) => <span key={s.id} className={cx('h-1.5 flex-1 rounded-full', s.done ? 'bg-emerald' : 'bg-hover')} />)}</div>
              <ol>
                {steps.slice(from, from + 4).map((s, i) => {
                  const here = from + i === current;
                  return (
                    <li key={s.id}>
                      <Link href={s.href} aria-label={`${s.title}, ${s.done ? t.training.step.done : here ? t.training.step.current : t.training.step.next}`} className="flex min-h-12 items-center gap-3 rounded-md px-2 transition-colors duration-100 hover:bg-raised">
                        <span className={cx('grid size-7 shrink-0 place-items-center rounded-full', s.done ? 'bg-emerald text-emerald-ink' : here ? 'border-2 border-emerald' : 'bg-raised')}>{s.done && <Check size={16} strokeWidth={2.6} />}</span>
                        <span className={cx('min-w-0 flex-1 truncate', here ? 'font-semibold' : s.done ? 'text-ink-2' : '')}>{s.title}</span>
                        {here && <ChevronRight size={18} strokeWidth={2} className="text-emerald" />}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

export function TrainingHub() {
  const t = useT();
  const locale = useLocale();
  const stats = useStored(progress);
  const reviewed = useStored(insights);
  const l = t.training;
  const today = stats?.attempts.find((a) => a.kind === 'daily' && a.ref === dayKey());
  const best = Math.max(0, ...Object.values(stats?.best ?? {}));
  const rated = stats?.attempts.some((a) => a.kind === 'tactic' && a.rating);
  const weakest = [...(stats?.themes ?? [])].filter(([theme, r]) => r.tried >= 4 && t.puzzleThemes[theme] && r.solved / r.tried < 0.7).sort(([, a], [, b]) => a.solved / a.tried - b.solved / b.tried).slice(0, 4);
  const count = (kind: string) => [...(stats?.solved ?? [])].filter((s) => s.startsWith(`${kind}:`)).length;
  return (
    <div className="feed">
      <div className="feed-main px-4 min-[900px]:px-0">
        <h1 className="-mb-4 px-1 text-[1.75rem] leading-9 min-[900px]:text-[2rem] min-[900px]:leading-10">{t.nav.training}</h1>
        <section className="grid gap-3">
          <Card className="flex items-center gap-4">
            <div className="grid min-w-0 flex-1 justify-items-start gap-4"><div><h2 className="text-[1.25rem] leading-7">{l.daily}</h2><p className="text-body text-ink-2">{today ? (today.solved ? l.dailyDone : l.dailyMissed) : l.dailyNote}</p></div><ButtonLink href="/training/daily" size="bar" variant={today ? 'secondary' : 'primary'}>{today ? t.common.open : t.hub.dailyGo}</ButtonLink></div>
            <Cover tone="mint" className="size-32 shrink-0 rounded-lg"><BigPiece color="b" type="n" className="-bottom-3 -right-3 w-32" /></Cover>
          </Card>
          <Link href="/training/review" className={cx(cardClass, 'flex items-center gap-4 p-4 pr-5 transition-colors duration-100 hover:bg-raised')}>
            <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-emerald-soft text-emerald"><RotateCcw size={24} strokeWidth={2.2} /></span>
            <span className="grid min-w-0 flex-1"><span className="text-[1.0625rem] font-semibold">{l.review}</span><span className="text-small text-ink-2">{stats?.due ? l.due(stats.due) : stats?.nextDue ? l.nextDue(new Date(stats.nextDue).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })) : l.nothingDue}</span></span>
            {stats?.due ? <span className="tabular grid h-7 min-w-7 place-items-center rounded-full bg-brand px-2 text-small font-bold text-brand-ink">{stats.due}</span> : <ChevronRight size={22} strokeWidth={2} className="shrink-0" />}
          </Link>
          <div className="grid grid-cols-2 gap-3">
            <Tile href="/training/tactics" title={l.tactics} note={stats && rated ? t.playSheet.level(`${Math.round(stats.rating.rating)}${isProvisional(stats.rating) ? '?' : ''}`) : undefined}><PuzzleArt /></Tile>
            <Tile href="/training/rush" title={l.rush} note={best ? t.playSheet.rushBest(best) : undefined}><RushArt /></Tile>
            <Tile href="/training/endgames" title={l.endgames} note={count('endgame') ? l.pathCount(count('endgame'), ENDGAMES.length) : undefined}><EndgameArt /></Tile>
            <Tile href="/training/history" title={l.history} note={count('history') ? l.pathCount(count('history'), CLASSICS.length) : undefined}><HistoryArt /></Tile>
          </div>
        </section>
        {stats && <Path solved={stats.solved} />}
      </div>
      <aside className="feed-rail">
        {reviewed && reviewed.analysed.length > 0 && <CoachList insights={reviewed.analysed} />}
        {weakest.length > 0 && <Section title={l.weakest}>{weakest.map(([theme, r]) => <RowLink key={theme} href={`/training/tactics?theme=${theme}`} chevron><span className="grid flex-1"><span className="font-semibold">{t.puzzleThemes[theme]}</span><span className="text-small text-ink-2">{l.successRate(Math.round((r.solved / r.tried) * 100), r.tried)}</span></span></RowLink>)}</Section>}
      </aside>
    </div>
  );
}
