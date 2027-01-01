import type { ReactNode } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { cx } from '@/lib/cx';

/** Standard page column. Boards get their own layouts; this is for reading and lists. */
export function Page({ title, lead, actions, children, width = 'md' }: { title: string; lead?: ReactNode; actions?: ReactNode; children: ReactNode; width?: 'sm' | 'md' | 'lg' }) {
  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 pb-12 pt-5 min-[900px]:px-10 min-[900px]:pt-10">
      <div className={cx(width === 'sm' ? 'mx-auto max-w-2xl' : width === 'md' ? 'max-w-4xl' : '')}>
        <header className="mb-5 flex min-[900px]:mb-8 flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div className="grid gap-2">
            <h1 className="headline text-[2.25rem] min-[900px]:text-display">{title}</h1>
            {lead && <p className="max-w-prose text-body text-ink-2">{lead}</p>}
          </div>
          {actions && <div className="flex gap-2">{actions}</div>}
        </header>
        {children}
      </div>
    </div>
  );
}

/** A titled list. Rows inside it run edge to edge with `RowLink`. */
export function Section({ title, aside, children, className, bare }: { title: string; aside?: ReactNode; children: ReactNode; className?: string; bare?: boolean }) {
  return (
    <section className={className}>
      <div className="mb-2 flex min-h-9 items-center justify-between gap-4"><h2 className="headline text-[1.375rem] leading-7 min-[900px]:text-[1.5rem]">{title}</h2>{aside}</div>
      {bare ? children : <div className="sheet lines">{children}</div>}
    </section>
  );
}

export const rowClass = 'flex min-h-14 items-center gap-3 px-2 py-2.5 text-body transition-colors duration-100';

export function RowLink({ href, children, className, chevron }: { href: string; children: ReactNode; className?: string; chevron?: boolean }) {
  return <Link href={href} className={cx(rowClass, 'hover:bg-raised active:bg-hover focus-visible:outline-offset-[-2px]', className)}>{children}{chevron && <ChevronRight size={18} strokeWidth={1.8} className="shrink-0 text-ink-3" />}</Link>;
}

/** What is missing, and the one thing to do about it. */
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid justify-items-start gap-1 py-4">
      <p className="text-body font-medium text-ink">{title}</p>
      {children && <p className="max-w-prose text-small text-ink-2">{children}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
