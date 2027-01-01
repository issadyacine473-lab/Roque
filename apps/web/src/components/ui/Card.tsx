import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

/** A surface, for groups that need one. Most sections are told apart by space and type alone. */
export const cardClass = 'on-card rounded-lg border border-line bg-deep';

export function Card({ children, className, tight, as: Tag = 'div' }: { children: ReactNode; className?: string; /** Less padding, for boards and media. */ tight?: boolean; as?: 'div' | 'section' | 'article' | 'li' }) {
  return <Tag className={cx(cardClass, tight ? 'p-3' : 'p-4 min-[900px]:p-5', className)}>{children}</Tag>;
}

/** Title of a section, with an optional way to see the rest. */
export function Heading({ children, href, more, id, note, className }: { children: ReactNode; href?: string; more?: string; id?: string; /** Short fact on the right when there is no link. */ note?: ReactNode; className?: string }) {
  return (
    <div className={cx('mb-3 flex min-h-8 items-end justify-between gap-4', className)}>
      <h2 id={id} className="headline text-[1.375rem] leading-7 min-[900px]:text-[1.5rem]">{children}</h2>
      {href ? <Link href={href} className="-mr-1 flex h-8 shrink-0 items-center gap-0.5 rounded-sm pl-2 text-small font-medium text-ink-2 transition-colors duration-100 hover:text-ink">{more}<ChevronRight size={16} strokeWidth={2} /></Link> : note && <span className="tabular pb-1 text-small text-ink-2">{note}</span>}
    </div>
  );
}
