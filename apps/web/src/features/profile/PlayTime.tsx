'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Segmented';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { playTime, type Personal } from '@/lib/personal';

/** Minutes per day for the running week or month, one bar a day. */
export function PlayTime({ time }: { time: Personal['time'] }) {
  const t = useT();
  const locale = useLocale();
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const [active, setActive] = useState<number | null>(null);
  const { days, total, previous } = playTime(time, period);
  const top = Math.max(...days.map((d) => d.seconds), 60);
  const minutes = (s: number) => t.you.duration(Math.round(s / 60));
  const now = Date.now();
  const change = total - previous;
  const shown = active === null ? null : days[active]!;
  const full = (at: number) => new Date(at).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <section>
      <h2 className="mb-3 pl-1 text-[1.3125rem] leading-7">{t.you.time}</h2>
      <Card className="grid gap-5">
        <Segmented label={t.you.time} value={period} onChange={(p) => { setPeriod(p); setActive(null); }} options={[{ value: 'week', label: t.you.week }, { value: 'month', label: t.you.month }]} />
        <dl className="grid gap-1">
          <div className="flex items-baseline justify-between gap-4"><dt className="text-ink-2 first-letter:uppercase">{shown ? full(shown.at) : period === 'week' ? t.you.totalWeek : t.you.totalMonth}</dt><dd className="tabular text-[1.5rem] font-bold leading-8">{minutes(shown ? shown.seconds : total)}</dd></div>
          {previous > 0 && <div className="flex items-baseline justify-between gap-4 text-small text-ink-2"><dt>{period === 'week' ? t.you.sinceWeek : t.you.sinceMonth}</dt><dd className="tabular">{change >= 0 ? '+' : '−'}{minutes(Math.abs(change))}</dd></div>}
        </dl>
        <div aria-hidden="true" onPointerLeave={() => setActive(null)} className="flex h-32 items-stretch">
          {days.map((d, i) => (
            <div key={d.at} onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <div className="flex w-full flex-1 items-end justify-center border-b border-line px-px">
                <span className={cx('w-full max-w-6 rounded-t-[4px] transition-[height,opacity] duration-200 ease-out', active !== null && active !== i && 'opacity-45', d.seconds ? 'bg-emerald' : 'bg-transparent')} style={{ height: d.seconds ? `max(3px, ${(d.seconds / top) * 100}%)` : 0 }} />
              </div>
              <span className={cx('h-4 whitespace-nowrap text-meta', new Date(d.at).toDateString() === new Date(now).toDateString() ? 'font-semibold text-ink' : 'text-ink-3')}>{period === 'week' ? new Date(d.at).toLocaleDateString(locale, { weekday: 'narrow' }) : i % 7 === 0 ? i + 1 : ''}</span>
            </div>
          ))}
        </div>
        <table className="sr-only"><caption>{t.you.time}</caption><tbody>{days.filter((d) => d.seconds).map((d) => <tr key={d.at}><th scope="row">{full(d.at)}</th><td>{minutes(d.seconds)}</td></tr>)}</tbody></table>
      </Card>
    </section>
  );
}
