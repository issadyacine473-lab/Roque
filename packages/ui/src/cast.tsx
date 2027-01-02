import { useId } from 'react';

/** Lit and shaded end of the head, the same for the foot, the lit edge, then the thickness under each. */
const CAST = {
  silver: ['#ffffff', '#dfe1e5', '#95a0a8', '#6c7881', '#ffffff', '#7f8a92', '#414b53'],
  emerald: ['#63eaa4', '#3dce8c', '#0a7f55', '#05613f', '#b4fbd9', '#11774d', '#033322'],
} as const;
export type CastTone = keyof typeof CAST;

/**
 * Every large object of ROQUE: head, cut, foot. Two clean planes, a lit edge and a little thickness below,
 * as in the logo. No fold, no fade: the outline does the work. `unit` is one hundredth of the drawing.
 */
export function Cast({ viewBox, head, foot, slot, unit, tone = 'silver', className }: { viewBox: string; head: string; foot?: string; slot?: string | null; unit: number; tone?: CastTone; className?: string }) {
  const id = useId(), url = (name: string) => `url(#${id}${name})`, [hi, lo, footHi, footLo, edge, under, footUnder] = CAST[tone];
  const plane = (d: string, name: string) => (
    <>
      <path d={d} fillRule="evenodd" fill={name === 'h' ? under : footUnder} transform={`translate(0 ${unit * 1.7})`} />
      <path d={d} fillRule="evenodd" fill={url(name)} />
      <path d={d} fill="none" stroke={url('e')} strokeWidth={unit * 1.5} clipPath={url(`${name}c`)} />
    </>
  );
  return (
    <svg viewBox={viewBox} className={tone === 'emerald' ? `hue ${className ?? ''}` : className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}h`} x1="0.15" y1="0.05" x2="0.85" y2="1"><stop stopColor={hi} /><stop offset="1" stopColor={lo} /></linearGradient>
        <linearGradient id={`${id}f`} x1="0.1" y1="0.1" x2="0.9" y2="1"><stop stopColor={footHi} /><stop offset="1" stopColor={footLo} /></linearGradient>
        <linearGradient id={`${id}e`} x1="0.1" y1="0" x2="0.6" y2="0.8"><stop stopColor={edge} /><stop offset="1" stopColor={edge} stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}hc`}><path d={head} clipRule="evenodd" /></clipPath>{foot && <clipPath id={`${id}fc`}><path d={foot} /></clipPath>}
      </defs>
      {foot && plane(foot, 'f')}
      {plane(head, 'h')}
      {slot && <path d={slot} fill="#17171a" />}
    </svg>
  );
}
