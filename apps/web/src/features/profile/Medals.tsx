'use client';

import { Icon } from '@roque/ui/icons';
import { useId, useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { ChevronRight } from 'lucide-react';
import { useT } from '@/i18n';
import type { Medal } from '@/lib/personal';

/** A faceted disc cut by the brand diagonal; one notch per step reached. */
export function MedalArt({ medal, size = 64 }: { medal: Medal; size?: number }) {
  const id = useId();
  const got = medal.level > 0;
  return (
    <span aria-hidden="true" className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" className="absolute inset-0">
        <clipPath id={id}><path d="M0 50 64 30V64H0Z" /></clipPath>
        <path d="M20.1 3h23.8L61 20.1v23.8L43.9 61H20.1L3 43.9V20.1Z" fill={got ? '#d8b866' : 'var(--color-raised)'} />
        <path d="M20.1 3h23.8L61 20.1v23.8L43.9 61H20.1L3 43.9V20.1Z" fill={got ? '#b28f3c' : 'var(--color-hover)'} clipPath={`url(#${id})`} />
        {got && [0, 1, 2].map((i) => <circle key={i} cx={24 + i * 8} cy="53" r="2.4" fill={i < medal.level ? '#3a2c08' : '#3a2c0840'} />)}
      </svg>
      <span className={got ? 'relative -mt-[8%] text-[#3a2c08]' : 'relative text-ink-3'}><Icon name={medal.icon} size={Math.round(size * 0.42)} /></span>
    </span>
  );
}

function AllMedals({ medals }: { medals: Medal[] }) {
  const t = useT();
  return (
    <ul className="grid gap-4">
      {medals.map((m) => (
        <li key={m.id} className="flex items-center gap-4">
          <MedalArt medal={m} size={56} />
          <span className="grid min-w-0 flex-1 gap-1">
            <span className="flex items-baseline justify-between gap-3"><span className="font-semibold">{t.you.medalNames[m.id]}</span><span className="tabular text-small text-ink-2">{m.next === null ? t.you.medalDone : t.you.medalProgress(m.value, m.next)}</span></span>
            <span className="text-small text-ink-2">{t.you.medalText[m.id]}</span>
            <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-raised"><span className="block h-full rounded-full bg-[#c9a548]" style={{ width: `${m.next === null ? 100 : Math.min(100, (m.value / m.next) * 100)}%` }} /></span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Medals earned so far, all of them one tap away. */
export function MedalStrip({ medals }: { medals: Medal[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const earned = medals.filter((m) => m.level > 0).sort((a, b) => b.level - a.level);
  // The row is completed with the medals closest to being won.
  const ahead = medals.filter((m) => !m.level).sort((a, b) => b.value / b.next! - a.value / a.next!);
  const shown = [...earned, ...ahead].slice(0, earned.length > 3 ? 6 : 3);
  return (
    <section>
      <div className="mb-3 flex items-center justify-between pl-1">
        <h2 className="text-[1.3125rem] leading-7">{t.you.medals}</h2>
        <button type="button" onClick={() => setOpen(true)} className="flex h-9 items-center gap-0.5 rounded-md pl-2.5 pr-1 text-ink-2 transition-colors duration-100 hover:text-ink">{t.hub.all}<ChevronRight size={18} strokeWidth={1.8} /></button>
      </div>
      <Card>
        {earned.length ? <ul className="grid grid-cols-3 gap-x-2 gap-y-5">{shown.map((m) => <li key={m.id} className="grid justify-items-center gap-2 text-center"><MedalArt medal={m} size={72} /><span className="w-full"><span className="block truncate font-medium">{t.you.medalNames[m.id]}</span><span className="tabular block text-small text-ink-2">{m.next === null ? t.you.medalDone : t.you.medalProgress(m.value, m.next)}</span></span></li>)}</ul>
          : <div className="flex items-center gap-4"><MedalArt medal={medals[0]!} /><div><p className="font-semibold">{t.you.medalsNone}</p><p className="text-small text-ink-2">{t.you.medalsNoneHint}</p></div></div>}
      </Card>
      <Dialog open={open} onClose={() => setOpen(false)} title={t.you.medals} width={480}><AllMedals medals={medals} /></Dialog>
    </section>
  );
}
