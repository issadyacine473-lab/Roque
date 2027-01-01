import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

export const cardClass = 'on-card rounded-xl bg-surface';

/** One subject per card. Cards never contain cards: inner groups use `bg-raised` wells. */
export function Card({ children, className, tight, as: Tag = 'div' }: { children: ReactNode; className?: string; /** Less padding, for boards and media. */ tight?: boolean; as?: 'div' | 'section' | 'article' | 'li' }) {
  return <Tag className={cx(cardClass, tight ? 'p-3' : 'p-5', className)}>{children}</Tag>;
}

/** Heading above a card or a row of cards, with an optional way to see the rest. */
export function Heading({ children, href, more, id, className }: { children: ReactNode; href?: string; more?: string; id?: string; className?: string }) {
  return (
    <div className={cx('mb-3 flex items-center justify-between gap-4 px-5 min-[900px]:px-1', className)}>
      <h2 id={id} className="text-[1.3125rem] leading-7">{children}</h2>
      {href && <Link href={href} className="-mr-2 flex h-9 items-center gap-0.5 rounded-md pl-2.5 pr-1 text-body text-ink-2 transition-colors duration-100 hover:text-ink">{more}<ChevronRight size={18} strokeWidth={1.8} /></Link>}
    </div>
  );
}
/** Phones keep 16 px around single cards; rows of cards handle their own edges. */
export const Inset = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cx('px-4 min-[900px]:px-0', className)}>{children}</div>;
