import type { Color, PieceType } from '@roque/chess-core';
import { memo, useId } from 'react';
import { PIECES } from './paths.ts';
import { SIGNATURE } from './signature.ts';

export { PIECES } from './paths.ts';
export { SIGNATURE } from './signature.ts';

/** `roque` is the signature set; the other two share one Staunton drawing. */
export type PieceStyle = 'roque' | 'staunton' | 'flat';
export const PIECE_STYLES: PieceStyle[] = ['roque', 'staunton', 'flat'];

interface PieceProps {
  color: Color;
  type: PieceType;
  look?: PieceStyle;
  className?: string;
  size?: number | string;
  /** Drops relief for icons and captured rows. */
  simple?: boolean;
}

/** Colours come from the theme's custom properties, so a board can be restyled without re-rendering. */
export const PieceGlyph = memo(function PieceGlyph({ color, type, look = 'roque', className, size = '100%', simple = false }: PieceProps) {
  const id = useId();
  const v = color === 'w' ? '--wp' : '--bp';
  const frame = { width: size, height: size, className, 'aria-hidden': true, focusable: false } as const;
  if (look === 'roque') {
    const art = SIGNATURE[type];
    return (
      <svg viewBox="1.5 1 87 87" {...frame}>
        {!simple && (
          <defs>
            <linearGradient id={`${id}b`} x1="22" y1="12" x2="62" y2="66" gradientUnits="userSpaceOnUse"><stop stopColor={`var(${v}-body-hi)`} /><stop offset="1" stopColor={`var(${v}-body)`} /></linearGradient>
            <linearGradient id={`${id}f`} x1="24" y1="62" x2="64" y2="84" gradientUnits="userSpaceOnUse"><stop stopColor={`var(${v}-foot-hi)`} /><stop offset="1" stopColor={`var(${v}-foot)`} /></linearGradient>
          </defs>
        )}
        <g fill={`var(${v}-edge)`} stroke={`var(${v}-edge)`} strokeWidth={simple ? 4.6 : 3.7} strokeLinejoin="round"><path d={art.body} /><path d={art.foot} /></g>
        {simple ? (
          <><path d={art.body} fill={`var(${v}-body)`} /><path d={art.foot} fill={`var(${v}-foot)`} /></>
        ) : (
          <>
            <path d={art.body} fill={`var(${v}-glint)`} />
            <path d={art.body} transform="translate(.5 .62)" fill={`url(#${id}b)`} />
            <path d={art.foot} fill={`var(${v}-foot-glint)`} />
            <path d={art.foot} transform="translate(.28 .72)" fill={`url(#${id}f)`} />
          </>
        )}
        {art.slot && <path d={art.slot} fill={`var(${v}-edge)`} />}
      </svg>
    );
  }
  const art = PIECES[type];
  const flat = look === 'flat';
  return (
    <svg viewBox="6 5.5 78 78" {...frame}>
      <path d={art.body} fill={`var(${v}-fill)`} stroke={`var(${v}-line)`} strokeWidth={flat ? 1.8 : 3.8} strokeLinejoin="round" paintOrder="stroke" />
      <path d={art.detail} fill="none" stroke={`var(${v}-mark)`} strokeWidth={flat ? 1.8 : 2.2} strokeLinecap="round" strokeLinejoin="round" opacity={flat ? 0.55 : 1} />
      {art.solid && <path d={art.solid} fill={`var(${v}-mark)`} />}
    </svg>
  );
});
