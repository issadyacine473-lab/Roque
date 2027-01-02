import type { Color, PieceType } from '@roque/chess-core';
import { Cast } from '@roque/ui/cast';
import { SIGNATURE } from '@roque/ui/pieces';
import type { CSSProperties } from 'react';

/** Where each drawing starts and ends, sideways. One height for all: the king's. */
const SPAN: Record<PieceType, [number, number]> = { k: [18.7, 71.1], q: [18.3, 71.8], r: [18.9, 71], b: [19, 71], n: [16.2, 76.4], p: [21.5, 68.8] };

/** A signature piece at poster size. Black's pieces are salmon, as on the board. */
export function Relief({ type, color = 'w', className, style }: { type: PieceType; color?: Color; className?: string; style?: CSSProperties }) {
  const art = SIGNATURE[type], [from, to] = SPAN[type];
  return <Cast viewBox={`${from - 0.6} 7 ${to - from + 1.2} 77.8`} unit={0.87} head={art.body} foot={art.foot} slot={art.slot} tone={color === 'w' ? 'silver' : 'salmon'} className={className} style={style} />;
}
