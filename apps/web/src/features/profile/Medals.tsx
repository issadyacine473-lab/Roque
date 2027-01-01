'use client';

import { Icon } from '@roque/ui/icons';
import { useId, useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { Bar } from '@/components/ui/Spark';
import { ChevronRight } from 'lucide-react';
import { useT } from '@/i18n';
import type { Medal } from '@/lib/personal';

/** A plate parted by the brand cut. Its edge gains a tone with each step reached; an unearned one is only outlined. */
export function MedalArt({ medal, size = 64 }: { medal: Medal; size?: number }) {
  const id = useId(), got = medal.level > 0;
  const [hi, lo, foot, ink] = [['', '', '', ''], ['#85858d', '#5a5a62', '#35353a', '#f7f7f8'], ['#ffffff', '#c4c4cb', '#7d7d85', '#18181a'], ['#6fe6b8', '#1f9a6b', '#064a31', '#04170f']][medal.level]!;
  const shape = 'M10 4h44l6 6v44l-6 6H10l-6-6V10Z';
  return (
    <span aria-hidden="true" className={`relative grid shrink-0 place-items-center ${got ? 'drop-shadow-[0_8px_8px_rgb(0_0_0/0.45)]' : ''}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" className="absolute inset-0">
        {got ? <><defs><linearGradient id={`${id}g`} x1="8" y1="4" x2="48" y2="52" gradientUnits="userSpaceOnUse"><stop stopColor={hi} /><stop offset="1" stopColor={lo} /></linearGradient><clipPath id={`${id}a`}><path d="M0 0h64v38L0 54Z" /></clipPath><clipPath id={`${id}b`}><path d="M0 57 64 41v23H0Z" /></clipPath></defs><path d={shape} fill={`url(#${id}g)`} clipPath={`url(#${id}a)`} /><path d={shape} fill={foot} clipPath={`url(#${id}b)`} /></> : <path d={shape} fill="none" stroke="var(--color-line-strong)" strokeWidth="1.5" strokeDasharray="3 3" />}
      </svg>
      <span className={got ? 'relative -mt-[14%]' : 'relative text-ink-3'} style={got ? { color: ink } : undefined}><Icon name={medal.icon} size={Math.round(size * 0.42)} /></span>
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
            <Bar value={m.next === null ? 1 : m.value / m.next} tone="emerald" />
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
  const ahead = medals.filter((m) => !m.level).sort((a, b) => b.value / b.next! - a.value / a.next!);
  const next = ahead[0] ?? [...earned].filter((m) => m.next !== null).sort((a, b) => b.value / b.next! - a.value / a.next!)[0];
  return (
    <section>
      <div className="mb-3 flex items-end justify-between"><h2 className="headline text-[1.375rem] leading-7 min-[900px]:text-[1.5rem]">{t.me.distinctions}</h2><button type="button" onClick={() => setOpen(true)} className="-mr-1 flex h-8 items-center gap-0.5 rounded-sm pl-2 text-small font-medium text-ink-2 transition-colors duration-100 hover:text-ink">{t.hub.all}<ChevronRight size={16} strokeWidth={2} /></button></div>
      <div className="sheet !px-2 !py-5">
        {earned.length > 0 && <ul className="mb-4 grid grid-cols-4 gap-x-2 gap-y-4 min-[480px]:grid-cols-5 min-[1000px]:grid-cols-4">{earned.slice(0, 8).map((m) => <li key={m.id} className="grid min-w-0 justify-items-center gap-1.5 text-center"><MedalArt medal={m} size={60} /><span className="w-full truncate text-small font-medium">{t.you.medalNames[m.id]}</span></li>)}</ul>}
        {next && <div className="flex items-center gap-3"><MedalArt medal={{ ...next, level: 0 }} size={44} /><span className="grid min-w-0 flex-1 gap-1.5"><span className="flex justify-between gap-3 text-small"><span className="truncate"><span className="text-ink-2">{t.me.distinctionsNext} </span><span className="font-semibold">{t.you.medalNames[next.id]}</span></span><span className="tabular font-mono text-ink-2">{next.value}/{next.next}</span></span><Bar value={next.value / next.next!} tone="emerald" /></span></div>}
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} title={t.me.distinctions} width={480}><AllMedals medals={medals} /></Dialog>
    </section>
  );
}
