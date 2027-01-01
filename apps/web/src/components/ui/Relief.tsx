import type { Color, PieceType } from '@roque/chess-core';
import { SIGNATURE } from '@roque/ui/pieces';
import { useId } from 'react';

const WHITE = { body: ['#ffffff', '#ececf0', '#a6a6af', '#62626b'], foot: ['#77777f', '#3a3a40', '#1a1a1d'], edge: 1 }, BLACK = { body: ['#5d5d66', '#3a3a41', '#222226', '#141416'], foot: ['#a6a6af', '#6b6b74', '#3a3a40'], edge: 0.7 };

/** A signature piece as an object, lit like the knight of the home page: one light from the upper right, a fold down the middle, a bright edge along the cut. Drawn, not modelled. */
export function Relief({ type, color = 'w', className }: { type: PieceType; color?: Color; className?: string }) {
  const id = useId(), ref = (name: string) => `url(#${id}${name})`, art = SIGNATURE[type], tone = color === 'w' ? WHITE : BLACK;
  return (
    <svg viewBox="1.5 1 87 87" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}body`} x1="70" y1="8" x2="20" y2="70" gradientUnits="userSpaceOnUse"><stop stopColor={tone.body[0]} /><stop offset="0.45" stopColor={tone.body[1]} /><stop offset="0.78" stopColor={tone.body[2]} /><stop offset="1" stopColor={tone.body[3]} /></linearGradient>
        <linearGradient id={`${id}fold`} x1="45" y1="10" x2="24" y2="74" gradientUnits="userSpaceOnUse"><stop stopColor="#000" stopOpacity="0.16" /><stop offset="1" stopColor="#000" stopOpacity="0.4" /></linearGradient>
        <linearGradient id={`${id}foot`} x1="68" y1="58" x2="26" y2="86" gradientUnits="userSpaceOnUse"><stop stopColor={tone.foot[0]} /><stop offset="0.5" stopColor={tone.foot[1]} /><stop offset="1" stopColor={tone.foot[2]} /></linearGradient>
        <linearGradient id={`${id}edge`} x1="72" y1="6" x2="18" y2="66" gradientUnits="userSpaceOnUse"><stop stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0.35" /></linearGradient>
        <clipPath id={`${id}b`}><path d={art.body} /></clipPath><clipPath id={`${id}f`}><path d={art.foot} /></clipPath>
      </defs>
      <path d={art.body} fill={ref('body')} />
      <g clipPath={ref('b')}><path d="M45 0H0v90h38Z" fill={ref('fold')} /><path d={art.body} fill="none" stroke={ref('edge')} strokeOpacity={tone.edge} strokeWidth="1.1" /></g>
      <path d={art.foot} fill={ref('foot')} />
      <g clipPath={ref('f')}><path d={art.foot} fill="none" stroke="#e6e6ea" strokeOpacity="0.5" strokeWidth="0.9" /></g>
      {art.slot && <path d={art.slot} fill="#0f0f11" />}
    </svg>
  );
}
