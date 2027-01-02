'use client';

import type { Color } from '@roque/chess-core';
import { useEffect, useRef } from 'react';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { play } from '@/lib/sound';
import { formatClock } from '@/lib/time';
import type { ClockState } from '@/stores/localGame';

const LOW = 10_000;

/** Writes its own text on each frame so that a ticking clock never re-renders the page. */
export function Clock({ clock, color, name, warn = false, offset = 0, size = 'lg' }: { clock: ClockState; color: Color; name: string; warn?: boolean; /** Server time minus local time. */ offset?: number; size?: 'md' | 'lg' }) {
  const t = useT();
  const node = useRef<HTMLDivElement>(null);
  const warned = useRef(false);
  const running = clock.running === color;
  useEffect(() => {
    const element = node.current;
    if (!element) return;
    let frame = 0;
    let shown = '';
    const paint = () => {
      const ms = running ? clock[color] - (Date.now() + offset - clock.at) : clock[color];
      const text = formatClock(ms);
      if (text !== shown) { element.textContent = text; shown = text; }
      const low = ms < LOW && ms > 0;
      element.dataset.low = String(low || ms <= 0);
      if (low && running && warn && !warned.current) { warned.current = true; play('low'); }
      if (ms > LOW * 1.5) warned.current = false;
      if (running && ms > 0) frame = requestAnimationFrame(paint);
    };
    paint();
    return () => cancelAnimationFrame(frame);
  }, [clock, color, running, warn, offset]);
  return (
    <div
      ref={node}
      role="timer"
      aria-label={t.game.clock(name)}
      suppressHydrationWarning
      className={cx(
        'tabular rounded-md font-bold leading-none tracking-[-0.03em] transition-colors duration-150 data-[low=true]:text-danger',
        size === 'lg' ? 'px-3 py-2 text-[1.875rem] min-[900px]:text-[2.125rem]' : 'px-2 py-1 text-[1.125rem]',
        running ? 'bg-brand text-brand-ink data-[low=true]:bg-danger data-[low=true]:text-black' : 'text-ink-2',
      )}
    />
  );
}
