import type { Color, PieceType } from '@roque/chess-core';
import { PieceGlyph } from '@roque/ui/pieces';
import { PERSONA_TONES } from '@roque/ui/portraits';
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

/** Illustration inks: the same flat pairs in both themes. They never carry an action or a state. */
export const TONES = {
  mint: ['#c5f6dd', '#98eac2'], emerald: ['#3fdd97', '#22c47c'], forest: ['#0f5a40', '#0a4330'],
  sky: ['#a5d8fc', '#7cc1f5'], sun: ['#ffd659', '#f9c337'], coral: ['#ff9076', '#fb6f50'], rose: ['#ffb4d2', '#f99ac1'], lime: ['#d6ec8b', '#bcdc5f'],
} as const;
export type ToneName = keyof typeof TONES;

/** A flat field of colour cut by the brand diagonal, ready for a piece, a board or a face. */
export function Cover({ tone, persona, className, children }: { tone?: ToneName; persona?: string; className?: string; children?: ReactNode }) {
  const pair = persona ? [PERSONA_TONES[persona]!.bg, PERSONA_TONES[persona]!.cut] : TONES[tone ?? 'mint'];
  return (
    <span aria-hidden="true" className={cx('relative block overflow-hidden', className)} style={{ background: pair[0] }}>
      <span className="absolute inset-0" style={{ background: pair[1], clipPath: 'polygon(0 84%, 100% 38%, 100% 100%, 0 100%)' }} />
      {children}
    </span>
  );
}

/** One of the signature pieces at poster size. Position it with classes. */
export const BigPiece = ({ color, type, className }: { color: Color; type: PieceType; className?: string }) => <span className={cx('absolute block aspect-square', className)}><PieceGlyph color={color} type={type} look="roque" /></span>;
