'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';

const arrow = 'grid size-9 place-items-center rounded-full bg-surface text-ink transition-[background-color,opacity] duration-100 hover:bg-hover disabled:opacity-40';

/** A titled row of cards that scrolls sideways: by swipe on touch screens, by arrows with a mouse. */
export function Rail({ title, href, more, children }: { title: string; href?: string; more?: string; children: ReactNode }) {
  const t = useT();
  const id = useId();
  const row = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  const measure = () => { const el = row.current; if (el) setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 }); };
  useEffect(() => { measure(); const o = new ResizeObserver(measure); o.observe(row.current!); return () => o.disconnect(); }, [children]);
  const go = (way: 1 | -1) => row.current?.scrollBy({ left: way * row.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <section aria-labelledby={id}>
      <div className="mb-3 flex min-h-9 items-center gap-2 px-5 min-[900px]:px-1">
        <h2 id={id} className="flex-1 text-[1.3125rem] leading-7">{title}</h2>
        {href && <Link href={href} className="-mr-2 flex h-9 items-center gap-0.5 rounded-md pl-2.5 pr-1 text-body text-ink-2 transition-colors duration-100 hover:text-ink [@media(hover:hover)]:mr-1">{more}<ChevronRight size={18} strokeWidth={1.8} className="[@media(hover:hover)]:hidden" /></Link>}
        {!(edge.start && edge.end) && <span className="hidden gap-1.5 [@media(hover:hover)]:flex"><button type="button" aria-label={t.common.previous} disabled={edge.start} onClick={() => go(-1)} className={arrow}><ChevronLeft size={19} strokeWidth={2} /></button><button type="button" aria-label={t.common.next} disabled={edge.end} onClick={() => go(1)} className={arrow}><ChevronRight size={19} strokeWidth={2} /></button></span>}
      </div>
      <ul ref={row} onScroll={measure} className={cx('rail-row', !edge.end && 'rail-more')}>{children}</ul>
    </section>
  );
}
