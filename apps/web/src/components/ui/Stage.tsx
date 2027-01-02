import type { Color, PieceType } from '@roque/chess-core';
import type { CSSProperties, ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { Relief } from './Relief';

const GROUND = { '--portrait-ground': '#1b1b1e' } as CSSProperties;

/** A black field, in every theme, where one large piece or portrait stands. `cut` parts its ground with the brand diagonal. */
export function Stage({ children, className, cut, as: Tag = 'div', style }: { children?: ReactNode; className?: string; cut?: boolean; as?: 'div' | 'section' | 'span' | 'header'; style?: CSSProperties }) {
  return (
    <Tag className={cx('stage relative isolate overflow-hidden', cut && 'stage-cut', className)} style={{ ...GROUND, ...style }}>
      {children}
    </Tag>
  );
}

/** A piece in relief at poster size. Position it with classes. */
export const BigPiece = ({ color = 'w', type, className }: { color?: Color; type: PieceType; className?: string }) => <span aria-hidden="true" className={cx('pointer-events-none absolute block aspect-square select-none', className)}><Relief type={type} color={color} className="size-full" /></span>;
