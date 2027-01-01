import { useId } from 'react';
import { FOOT, HEADS } from './portraits-art.ts';

export const PORTRAITS = Object.keys(HEADS);
/** Lit and shaded end of the head, then of the foot, then the edge that catches the light. */
const TONES = {
  silver: ['#ffffff', '#dfe1e5', '#95a0a8', '#6c7881', '#ffffff'],
  emerald: ['#63eaa4', '#3dce8c', '#0a7f55', '#05613f', '#a5f7d0'],
  night: ['#5d5d66', '#2b2b30', '#a6a6af', '#6b6b74', '#8d8d96'],
} as const;
export type PortraitTone = keyof typeof TONES;

/**
 * One opponent on a dark plate, in every theme. `bare` leaves the plate out.
 * `relief` is for poster sizes: it adds the fold and the long fall of light the large pieces have.
 */
export function Portrait({ id, size = 48, className, bare, tone = 'silver', relief }: { id: string; size?: number | string; className?: string; bare?: boolean; tone?: PortraitTone; relief?: boolean }) {
  const key = useId(), head = HEADS[id] ?? HEADS.architect!, [hi, lo, footHi, footLo, edge] = TONES[tone], url = (name: string) => `url(#${key}${name})`;
  const plate = bare ? undefined : { borderRadius: typeof size === 'number' ? Math.max(6, size * 0.24) : 14, background: 'var(--portrait-ground, #1b1b1e)' };
  return (
    <svg viewBox={bare ? '-2 10 160 162' : '-22 -8 200 200'} width={size} height={size} className={className} aria-hidden="true" style={{ ...plate, flexShrink: 0, display: 'block' }}>
      <defs>
        <linearGradient id={`${key}h`} x1="40" y1="20" x2="110" y2="128" gradientUnits="userSpaceOnUse"><stop stopColor={hi} /><stop offset="1" stopColor={lo} /></linearGradient>
        <linearGradient id={`${key}f`} x1="30" y1="120" x2="110" y2="170" gradientUnits="userSpaceOnUse"><stop stopColor={footHi} /><stop offset="1" stopColor={footLo} /></linearGradient>
        <clipPath id={`${key}a`}><path d={head} clipRule="evenodd" /></clipPath><clipPath id={`${key}b`}><path d={FOOT} /></clipPath>
        {relief && <linearGradient id={`${key}s`} x1="96" y1="50" x2="18" y2="132" gradientUnits="userSpaceOnUse"><stop stopColor="#1b1b22" stopOpacity="0" /><stop offset="1" stopColor="#1b1b22" stopOpacity="0.62" /></linearGradient>}
      </defs>
      <path d={head} fillRule="evenodd" fill={url('h')} />
      {relief && <path d={head} fillRule="evenodd" fill={url('s')} />}
      <path d={FOOT} fill={url('f')} />
      <g fill="none" stroke={edge} strokeWidth={relief ? 1.6 : 2}><path d={FOOT} clipPath={url('b')} strokeOpacity="0.55" />{relief && <path d={head} clipPath={url('a')} />}</g>
    </svg>
  );
}
