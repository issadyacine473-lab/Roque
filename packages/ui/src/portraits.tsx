import { useId } from 'react';
import { CAST, Cast } from './cast.tsx';
import { FOOT, HEADS } from './portraits-art.ts';

/** Where each drawing starts and ends, sideways. All stand on the same line, at the same scale. */
const SPAN: Record<string, [number, number]> = { arthur: [8.6, 137.5], noa: [7.1, 147], viktor: [-1.7, 139.4], elena: [8.9, 138.8], elias: [8.5, 141], akira: [6.1, 140.7], sofia: [8, 137.1], architect: [7.8, 152.3] };
export const PORTRAITS = Object.keys(HEADS);
/** Lit and shaded end of the head, then of the foot, then the edge that catches the light. */
const TONES = {
  silver: CAST.silver,
  salmon: CAST.salmon,
  night: ['#5d5d66', '#2b2b30', '#a6a6af', '#6b6b74', '#8d8d96'],
} as const;
export type PortraitTone = keyof typeof TONES;

/**
 * One opponent on a dark plate, in every theme. `bare` leaves the plate out.
 * `relief` is for poster sizes: lit edges and thickness, like the large pieces. Its frame touches the drawing on every side but the top.
 */
export function Portrait({ id, size = 48, className, bare, tone = 'silver', relief }: { id: string; size?: number | string; className?: string; bare?: boolean; tone?: PortraitTone; relief?: boolean }) {
  const key = useId(), head = HEADS[id] ?? HEADS.architect!, [from, to] = SPAN[id] ?? SPAN.architect!, [hi, lo, footHi, footLo, edge] = TONES[tone], url = (name: string) => `url(#${key}${name})`;
  if (relief) return <Cast viewBox={`${from - 1} 13.6 ${to - from + 2} 157.6`} unit={1.6} head={head} foot={FOOT} tone={tone === 'salmon' ? 'salmon' : 'silver'} className={className} />;
  const plate = bare ? undefined : { borderRadius: typeof size === 'number' ? Math.max(6, size * 0.24) : 14, background: 'var(--plate)' };
  return (
    <svg viewBox={bare ? `${(from + to) / 2 - 81} 10 162 162` : `${(from + to) / 2 - 96} -4.5 192 192`} width={size} height={size} className={className} aria-hidden="true" style={{ ...plate, flexShrink: 0, display: 'block' }}>
      <defs>
        <linearGradient id={`${key}h`} x1="40" y1="20" x2="110" y2="128" gradientUnits="userSpaceOnUse"><stop style={{ stopColor: hi }} /><stop offset="1" style={{ stopColor: lo }} /></linearGradient>
        <linearGradient id={`${key}f`} x1="30" y1="120" x2="110" y2="170" gradientUnits="userSpaceOnUse"><stop style={{ stopColor: footHi }} /><stop offset="1" style={{ stopColor: footLo }} /></linearGradient>
        <clipPath id={`${key}b`}><path d={FOOT} /></clipPath>
      </defs>
      <path d={head} fillRule="evenodd" fill={url('h')} />
      <path d={FOOT} fill={url('f')} />
      <g fill="none" style={{ stroke: edge }} strokeWidth="2"><path d={FOOT} clipPath={url('b')} strokeOpacity="0.55" /></g>
    </svg>
  );
}
