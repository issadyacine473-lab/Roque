import type { Color, PieceType } from '@roque/chess-core';
import { Cast } from '@roque/ui/cast';
import { SIGNATURE } from '@roque/ui/pieces';

/** A signature piece at poster size. Black's pieces are emerald, as on the board. */
export function Relief({ type, color = 'w', className }: { type: PieceType; color?: Color; className?: string }) {
  const art = SIGNATURE[type];
  return <Cast viewBox="1.5 1 87 89" unit={0.87} head={art.body} foot={art.foot} slot={art.slot} tone={color === 'w' ? 'silver' : 'emerald'} className={className} />;
}
