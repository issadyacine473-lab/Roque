import type { Color, PieceType } from '@roque/chess-core';
import type { CSSProperties, ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { Relief } from './Relief';

/** A black field, in every theme, where one large piece or portrait stands. `cut` parts its ground with the brand diagonal. */
export function Stage({ children, className, cut, as: Tag = 'div', style }: { children?: ReactNode; className?: string; cut?: boolean; as?: 'div' | 'section' | 'span' | 'header'; style?: CSSProperties }) {
  return (
    <Tag className={cx('stage relative isolate overflow-hidden', cut && 'stage-cut', className)} style={style}>
      {children}
    </Tag>
  );
}

/** A piece in relief at poster size. `stand` places it; see globals.css. */
export const BigPiece = ({ color = 'w', type, className = 'stand' }: { color?: Color; type: PieceType; className?: string }) => <Relief type={type} color={color} className={cx('pointer-events-none select-none', className)} />;

/** Two pieces face to face, the same space on both sides and between them. */
export const Pair = ({ type, low }: { type: PieceType; /** Leaves the top free for a line of text. */ low?: boolean }) => (
  <div aria-hidden="true" className="absolute inset-[var(--pad)] flex items-end justify-evenly">{(['b', 'w'] as const).map((color) => <BigPiece key={color} type={type} color={color} className={cx('w-auto', low ? 'h-[62%]' : 'h-[78%]')} />)}</div>
);
