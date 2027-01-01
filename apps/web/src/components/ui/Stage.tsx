import type { Color, PieceType } from '@roque/chess-core';
import type { CSSProperties, ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { Relief } from './Relief';

const GROUND = { '--portrait-ground': '#1b1b1e' } as CSSProperties;

/** A black field, in every theme, where one large piece or portrait stands. `cut` lays the brand diagonal across it. */
export function Stage({ children, className, cut = true, as: Tag = 'div', style }: { children?: ReactNode; className?: string; cut?: boolean; as?: 'div' | 'section' | 'span' | 'header'; style?: CSSProperties }) {
  return (
    <Tag className={cx('stage relative isolate overflow-hidden', className)} style={{ ...GROUND, ...style }}>
      {cut && <span aria-hidden="true" className="absolute inset-0 -z-10" style={{ clipPath: 'polygon(0 100%, 100% 38%, 100% 100%)', background: 'linear-gradient(200deg, rgb(255 255 255 / 0.07), transparent 62%)' }} />}
      {children}
    </Tag>
  );
}

/** A piece in relief at poster size. Position it with classes. */
export const BigPiece = ({ color = 'w', type, className }: { color?: Color; type: PieceType; className?: string }) => <span aria-hidden="true" className={cx('pointer-events-none absolute block aspect-square select-none', className)}><Relief type={type} color={color} className="size-full" /></span>;
