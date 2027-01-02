import { useId, type CSSProperties } from 'react';

const shades = (set: 'c' | 'a') => ['hi', 'lo', 'foot-hi', 'foot-lo', 'edge', 'under', 'foot-under'].map((name) => `var(--${set}-${name})`) as [string, string, string, string, string, string, string];
/** Lit and shaded end of the head, the same for the foot, the lit edge, then the thickness under each. The palette sets them. */
export const CAST = { silver: shades('c'), salmon: shades('a') } as const;
export type CastTone = keyof typeof CAST;

/**
 * Every large object of ROQUE: head, cut, foot. Two clean planes, a lit edge and a little thickness below,
 * as in the logo. No fold, no fade: the outline does the work. `unit` is one hundredth of the drawing.
 */
export function Cast({ viewBox, head, foot, slot, unit, tone = 'silver', className, style }: { viewBox: string; head: string; foot?: string; slot?: string | null; unit: number; tone?: CastTone; className?: string; style?: CSSProperties }) {
  const id = useId(), url = (name: string) => `url(#${id}${name})`, [hi, lo, footHi, footLo, edge, under, footUnder] = CAST[tone];
  const plane = (d: string, name: string) => (
    <>
      <path d={d} fillRule="evenodd" style={{ fill: name === 'h' ? under : footUnder }} transform={`translate(0 ${unit * 1.7})`} />
      <path d={d} fillRule="evenodd" fill={url(name)} />
      <path d={d} fill="none" stroke={url('e')} strokeWidth={unit * 1.5} clipPath={url(`${name}c`)} />
    </>
  );
  return (
    <svg viewBox={viewBox} className={tone === 'salmon' ? `hue ${className ?? ''}` : className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}h`} x1="0.15" y1="0.05" x2="0.85" y2="1"><stop style={{ stopColor: hi }} /><stop offset="1" style={{ stopColor: lo }} /></linearGradient>
        <linearGradient id={`${id}f`} x1="0.1" y1="0.1" x2="0.9" y2="1"><stop style={{ stopColor: footHi }} /><stop offset="1" style={{ stopColor: footLo }} /></linearGradient>
        <linearGradient id={`${id}e`} x1="0.1" y1="0" x2="0.6" y2="0.8"><stop style={{ stopColor: edge }} /><stop offset="1" style={{ stopColor: edge }} stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}hc`}><path d={head} clipRule="evenodd" /></clipPath>{foot && <clipPath id={`${id}fc`}><path d={foot} /></clipPath>}
      </defs>
      {foot && plane(foot, 'f')}
      {plane(head, 'h')}
      {slot && <path d={slot} fill="#17171a" />}
    </svg>
  );
}
