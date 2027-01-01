'use client';

import { Icon } from '@roque/ui/icons';
import { Check, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { Heading } from '@/components/ui/Card';
import { Bar } from '@/components/ui/Spark';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { firstSteps, today, weekly } from '@/lib/challenges';
import type { Personal } from '@/lib/personal';
import { DEFAULTS, useSettings } from '@/stores/settings';

/** Three a week, counted from what was actually played. */
export function WeeklyChallenges({ own, more }: { own: Personal; more?: boolean }) {
  const t = useT();
  const { ends, list } = weekly(own.history);
  return (
    <section>
      <Heading href={more ? '/compete' : undefined} more={t.hub.all} note={t.challenges.ends(Math.ceil((ends - Date.now()) / 86_400_000))}>{t.challenges.title}</Heading>
      <ul className="lines border-y border-line">
        {list.map((c) => (
          <li key={c.id}>
            <Link href={c.href} className="grid grid-cols-[40px_1fr_auto] items-center gap-x-3 gap-y-2 py-3.5 transition-colors duration-100 hover:bg-raised min-[900px]:px-2">
              <span className={cx('grid size-10 place-items-center rounded-md', c.done ? 'bg-apricot text-apricot-ink' : 'bg-apricot-soft text-apricot-text')}><Icon name={c.icon} size={20} /></span>
              <span className="grid min-w-0"><span className="truncate font-semibold">{t.challenges.name[c.id]}</span><span className="text-small text-ink-2">{t.challenges.text[c.id]}</span></span>
              <span className="tabular text-right font-mono text-small text-ink-2">{c.done ? <span className="flex items-center gap-1 font-sans font-semibold text-apricot-text"><Check size={15} strokeWidth={2.8} />{t.challenges.done}</span> : `${c.value}/${c.goal}`}</span>
              {!c.done && c.value > 0 && <Bar value={c.value / c.goal} tone="apricot" className="col-span-2 col-start-2" />}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const Mark = ({ done }: { done: boolean }) => <span className={cx('grid size-6 shrink-0 place-items-center rounded-sm border', done ? 'border-emerald bg-emerald text-emerald-ink' : 'border-line-strong')}>{done && <Check size={15} strokeWidth={3} />}</span>;

/** First steps while the profile is young, then the three goals of the day. */
export function Goals({ own }: { own: Personal }) {
  const t = useT();
  const { theme, tones, avatar } = useSettings();
  const steps = firstSteps(own.history, theme !== DEFAULTS.theme || tones !== DEFAULTS.tones || avatar !== DEFAULTS.avatar), open = steps.filter((s) => !s.done);
  if (open.length > 0 && steps.length - open.length < 4) {
    return (
      <section>
        <Heading note={t.goals.firstCount(steps.length - open.length, steps.length)}>{t.goals.first}</Heading>
        <ul className="lines border-y border-line">
          {steps.map((s) => (
            <li key={s.id}><Link href={s.href} className="flex items-center gap-3 py-3 transition-colors duration-100 hover:bg-raised min-[900px]:px-2"><Mark done={s.done} /><span className="grid min-w-0 flex-1"><span className={cx('font-semibold', s.done && 'text-ink-3')}>{t.goals.step[s.id]}</span>{!s.done && <span className="text-small text-ink-2">{t.goals.stepText[s.id]}</span>}</span>{!s.done && <ChevronRight size={17} className="shrink-0 text-ink-3" />}</Link></li>
          ))}
        </ul>
      </section>
    );
  }
  const goals = today(own.history), count = goals.filter((g) => g.done).length;
  return (
    <section>
      <Heading note={count === goals.length ? t.goals.all : t.goals.firstCount(count, goals.length)}>{t.goals.title}</Heading>
      <ul className="lines border-y border-line">
        {goals.map((g) => <li key={g.id}><Link href={g.href} className="flex min-h-13 items-center gap-3 py-2.5 transition-colors duration-100 hover:bg-raised min-[900px]:px-2"><Mark done={g.done} /><span className={cx('flex-1 font-semibold', g.done && 'text-ink-3')}>{t.goals.name[g.id]}</span>{g.goal > 1 && !g.done && <span className="tabular font-mono text-small text-ink-2">{g.value}/{g.goal}</span>}{!g.done && <ChevronRight size={17} className="shrink-0 text-ink-3" />}</Link></li>)}
      </ul>
    </section>
  );
}
