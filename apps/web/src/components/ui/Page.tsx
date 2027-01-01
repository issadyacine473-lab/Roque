import type { ReactNode } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { cx } from '@/lib/cx';
import { cardClass } from './Card';

/** Standard page column. Boards get their own layouts; this is for reading and lists. */
export function Page({ title, lead, actions, children, width = 'md' }: { title: string; lead?: ReactNode; actions?: ReactNode; children: ReactNode; width?: 'sm' | 'md' | 'lg' }) {
  return (
    <div className={cx('mx-auto w-full px-4 pb-12 pt-4 min-[900px]:px-8 min-[900px]:pb-16 min-[900px]:pt-9', width === 'sm' ? 'max-w-2xl' : width === 'md' ? 'max-w-4xl' : 'max-w-6xl')}>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 px-1">
        <div className="grid gap-1">
          <h1 className="text-page min-[900px]:text-[2rem] min-[900px]:leading-10">{title}</h1>
          {lead && <p className="max-w-prose text-body text-ink-2">{lead}</p>}
        </div>
        {actions && <div className="flex gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}

/** A titled card. Rows inside it run edge to edge with `RowLink`. */
export function Section({ title, aside, children, className, bare }: { title: string; aside?: ReactNode; children: ReactNode; className?: string; bare?: boolean }) {
  return (
    <section className={className}>
      <div className="mb-2 flex min-h-9 items-center justify-between gap-4 px-1">
        <h2 className="text-section">{title}</h2>
        {aside}
      </div>
      {bare ? children : <div className={cx(cardClass, 'overflow-hidden px-2 py-2')}>{children}</div>}
    </section>
  );
}

export const rowClass = 'flex min-h-14 items-center gap-3 rounded-md px-3 py-2.5 text-body transition-colors duration-100';

export function RowLink({ href, children, className, chevron }: { href: string; children: ReactNode; className?: string; chevron?: boolean }) {
  return <Link href={href} className={cx(rowClass, 'hover:bg-raised active:bg-hover focus-visible:outline-offset-[-2px]', className)}>{children}{chevron && <ChevronRight size={18} strokeWidth={1.8} className="shrink-0 text-ink-3" />}</Link>;
}

/** What is missing, and the one thing to do about it. */
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid justify-items-start gap-1 px-3 py-4">
      <p className="text-body font-medium text-ink">{title}</p>
      {children && <p className="max-w-prose text-small text-ink-2">{children}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
