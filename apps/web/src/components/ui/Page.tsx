import type { ReactNode } from 'react';
import Link from 'next/link';
import { cx } from '@/lib/cx';

/** Standard page column. Boards get their own layouts; this is for reading and lists. */
export function Page({ title, lead, actions, children, width = 'md' }: { title: string; lead?: ReactNode; actions?: ReactNode; children: ReactNode; width?: 'sm' | 'md' | 'lg' }) {
  return (
    <div className={cx('mx-auto w-full px-4 pb-16 pt-6 sm:px-8 sm:pt-10', width === 'sm' ? 'max-w-2xl' : width === 'md' ? 'max-w-4xl' : 'max-w-6xl')}>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="grid gap-1">
          <h1 className="text-page tracking-[-0.015em]">{title}</h1>
          {lead && <p className="max-w-prose text-body text-ink-2">{lead}</p>}
        </div>
        {actions && <div className="flex gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}

export function Section({ title, aside, children, className }: { title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={className}>
      <div className="mb-1 flex min-h-8 items-center justify-between gap-4">
        <h2 className="text-body font-medium text-ink">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export const rowClass = 'flex min-h-12 items-center gap-3 border-t border-line py-2.5 text-body transition-colors duration-100';

export function RowLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return <Link href={href} className={cx(rowClass, '-mx-2 px-2 hover:bg-surface focus-visible:outline-offset-[-2px]', className)}>{children}</Link>;
}

/** What is missing, and the one thing to do about it. */
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid justify-items-start gap-1 border-t border-line py-6">
      <p className="text-body text-ink">{title}</p>
      {children && <p className="max-w-prose text-small text-ink-3">{children}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
