'use client';

import { Icon } from '@roque/ui/icons';
import { useId } from 'react';
import { Heading } from '@/components/ui/Card';
import { Bar } from '@/components/ui/Spark';
import { useT } from '@/i18n';
import type { Medal } from '@/lib/personal';

/** A plate parted by the brand cut. Its edge gains a tone with each step reached; an unearned one is only outlined. */
export function MedalArt({ medal, size = 64 }: { medal: Medal; size?: number }) {
  const id = useId(), got = medal.level > 0;
  const [hi, lo, foot, ink] = [['', '', '', ''], ['#85858d', '#5a5a62', '#35353a', '#f7f7f8'], ['#ffffff', '#c4c4cb', '#7d7d85', '#18181a'], ['#ffb9a9', '#f58772', '#8f3b2a', '#220b06']][medal.level]!;
  const shape = 'M10 4h44l6 6v44l-6 6H10l-6-6V10Z';
  return (
    <span aria-hidden="true" className={`relative grid shrink-0 place-items-center ${got ? 'drop-shadow-[0_8px_8px_rgb(0_0_0/0.45)]' : ''}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" className="hue absolute inset-0">
        {got ? <><defs><linearGradient id={`${id}g`} x1="8" y1="4" x2="48" y2="52" gradientUnits="userSpaceOnUse"><stop stopColor={hi} /><stop offset="1" stopColor={lo} /></linearGradient><clipPath id={`${id}a`}><path d="M0 0h64v38L0 54Z" /></clipPath><clipPath id={`${id}b`}><path d="M0 57 64 41v23H0Z" /></clipPath></defs><path d={shape} fill={`url(#${id}g)`} clipPath={`url(#${id}a)`} /><path d={shape} fill={foot} clipPath={`url(#${id}b)`} /></> : <path d={shape} fill="none" stroke="var(--color-line-strong)" strokeWidth="1.5" strokeDasharray="3 3" />}
      </svg>
      <span className={got ? 'relative -mt-[14%]' : 'relative text-ink-3'} style={got ? { color: ink } : undefined}><Icon name={medal.icon} size={Math.round(size * 0.42)} /></span>
    </span>
  );
}

/** Every medal, the ones earned first. */
export function Medals({ medals, wide, limit }: { medals: Medal[]; wide?: boolean; limit?: number }) {
  const t = useT();
  const share = (m: Medal) => (m.next === null ? 1 : m.value / m.next);
  const rows = [...medals].sort((a, b) => b.level - a.level || share(b) - share(a)).slice(0, limit);
  return (
    <section>
      <Heading note={t.goals.firstCount(medals.filter((m) => m.level > 0).length, medals.length)}>{t.me.distinctions}</Heading>
      <ul className={wide ? 'sheet grid min-[900px]:grid-cols-2 min-[900px]:gap-x-6' : 'sheet'}>
        {rows.map((m) => (
          <li key={m.id} className="flex items-center gap-4 px-3 py-3">
            <MedalArt medal={m} size={52} />
            <span className="grid min-w-0 flex-1 gap-1.5">
              <span className="flex items-baseline justify-between gap-3"><span className="font-semibold">{t.you.medalNames[m.id]}</span><span className="tabular text-small text-ink-2">{m.next === null ? t.you.medalDone : t.you.medalProgress(m.value, m.next)}</span></span>
              <span className="text-small text-ink-2">{t.you.medalText[m.id]}</span>
              <Bar value={share(m)} tone="salmon" />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
