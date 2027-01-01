import Link from 'next/link';
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { cardClass } from './Card';

/** A square door to a mode: its name top left, its picture bottom right, air in between. */
export function Tile({ href, title, note, children }: { href: string; title: string; note?: string; children: ReactNode }) {
  return (
    <Link href={href} className={cx(cardClass, 'flex aspect-square flex-col justify-between p-4 transition-transform duration-100 hover:bg-raised active:scale-[0.98] sm:aspect-auto sm:h-56 sm:p-5')}>
      <span className="grid"><span className="text-section font-semibold tracking-[-0.01em]">{title}</span>{note && <span className="text-body text-ink-2">{note}</span>}</span>
      <span aria-hidden="true" className="size-[84px] self-end sm:size-[104px]">{children}</span>
    </Link>
  );
}
