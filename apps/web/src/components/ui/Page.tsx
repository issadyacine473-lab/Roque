'use client';

import type { PieceType } from '@roque/chess-core';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { BigPiece, Stage } from './Stage';

/** Title of a page. Pages below one of the five places lead back to it. */
export function PageHead({ title, back, root, lead, actions, className }: { title: string; back?: string; /** Listed in the sidebar: the way back is for the hand only. */ root?: boolean; lead?: ReactNode; actions?: ReactNode; className?: string }) {
  const t = useT();
  return (
    <header className={cx('mb-5 [@media(max-height:700px)]:hand:mb-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 desk:mb-8', className)}>
      <div className="grid min-w-0 gap-2">
        <div className="flex items-center gap-1">
          {back && <Link href={back} aria-label={t.common.back} className={cx('-ml-3 grid size-11 shrink-0 place-items-center rounded-full text-ink transition-colors duration-100 hover:bg-hover', root && 'desk:hidden')}><ArrowLeft size={24} /></Link>}
          <h1 className={cx('headline min-w-0 desk:text-display', back ? 'text-[1.875rem]' : 'text-[2.25rem]')}>{title}</h1>
        </div>
        {lead && <p className="max-w-prose text-body text-ink-2">{lead}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </header>
  );
}

/** Standard page column. Boards get their own layouts; this is for everything else. */
export function Page({ title, back, lead, actions, children, width = 'lg' }: { title: string; back?: string; lead?: ReactNode; actions?: ReactNode; children: ReactNode; width?: 'sm' | 'lg' }) {
  return (
    <div className="col pb-12 pt-5 desk:pt-10">
      <div className={width === 'sm' ? 'max-w-3xl' : undefined}>
        <PageHead title={title} back={back} lead={lead} actions={actions} />
        {children}
      </div>
    </div>
  );
}

/** A titled list. Rows inside it run edge to edge with `RowLink`. */
export function Section({ title, aside, children, className, bare }: { title: string; aside?: ReactNode; children: ReactNode; className?: string; bare?: boolean }) {
  return (
    <section className={className}>
      <div className="mb-2 flex min-h-9 items-center justify-between gap-4"><h2 className="headline text-[1.375rem] leading-7 desk:text-[1.5rem]">{title}</h2>{aside}</div>
      {bare ? children : <div className="sheet">{children}</div>}
    </section>
  );
}

export const rowClass = 'flex min-h-14 items-center gap-3 px-2 py-2.5 text-body transition-colors duration-100';

export function RowLink({ href, children, className, chevron }: { href: string; children: ReactNode; className?: string; chevron?: boolean }) {
  return <Link href={href} className={cx(rowClass, 'hover:bg-raised active:bg-hover focus-visible:outline-offset-[-2px]', className)}>{children}{chevron && <ChevronRight size={20} className="shrink-0 text-ink-3" />}</Link>;
}

/** A page with nothing in it yet: an object, the reason, and what to do. */
export function Blank({ piece, title, children, action }: { piece: PieceType; title: string; children?: ReactNode; action: ReactNode }) {
  return (
    <div className="duo">
      <Stage className="poster max-sm:[--tall:0.66]"><BigPiece type={piece} /><p aria-hidden="true" className="headline relative max-w-[10ch] p-5 text-[2rem] sm:hidden">{title}</p></Stage>
      <div className="grid content-center justify-items-start gap-3 desk:gap-4"><h2 className="headline max-w-[16ch] text-[2rem] max-sm:sr-only desk:text-display">{title}</h2>{children && <p className="max-w-[46ch] text-ink-2">{children}</p>}<div className="mt-3 flex flex-wrap gap-2 max-sm:w-full max-sm:flex-col">{action}</div></div>
    </div>
  );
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
