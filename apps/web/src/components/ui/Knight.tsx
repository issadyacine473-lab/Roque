import { SYMBOL } from '@roque/ui/brand';
import { useId } from 'react';

/** The mark as an object: same outline, one light from the upper right, a fold at the jaw and a bright edge along the cut. Drawn, not modelled. */
export function Knight({ className }: { className?: string }) {
  const id = useId(), ref = (name: string) => `url(#${id}${name})`;
  return (
    <svg viewBox="4 1 56 61" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}body`} x1="50" y1="6" x2="12" y2="46" gradientUnits="userSpaceOnUse"><stop stopColor="#ffffff" /><stop offset="0.42" stopColor="#ececf0" /><stop offset="0.72" stopColor="#a6a6af" /><stop offset="1" stopColor="#62626b" /></linearGradient>
        <linearGradient id={`${id}fold`} x1="35" y1="26" x2="10" y2="40" gradientUnits="userSpaceOnUse"><stop stopColor="#000" stopOpacity="0.34" /><stop offset="1" stopColor="#000" stopOpacity="0.04" /></linearGradient>
        <linearGradient id={`${id}foot`} x1="48" y1="38" x2="20" y2="62" gradientUnits="userSpaceOnUse"><stop stopColor="#77777f" /><stop offset="0.5" stopColor="#3a3a40" /><stop offset="1" stopColor="#1a1a1d" /></linearGradient>
        <linearGradient id={`${id}edge`} x1="52" y1="4" x2="10" y2="40" gradientUnits="userSpaceOnUse"><stop stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0.35" /></linearGradient>
        <clipPath id={`${id}h`}><path d={SYMBOL.head} /></clipPath><clipPath id={`${id}b`}><path d={SYMBOL.base} /></clipPath>
      </defs>
      <path d={SYMBOL.head} fill={ref('body')} />
      <g clipPath={ref('h')}>
        <path d="M34.9 28.7 15.6 19.5 5 48.5 39 32.2Z" fill={ref('fold')} />
        <path d="M34.9 28.7 46.7 28.9 52.6 29.8 58 27V33H38Z" fill="#000" fillOpacity="0.14" />
        <path d={SYMBOL.head} fill="none" stroke={ref('edge')} strokeWidth="0.9" />
      </g>
      <path d={SYMBOL.base} fill={ref('foot')} />
      <g clipPath={ref('b')}><path d="M6 57.2 40.6 34.2 42 36" fill="none" stroke="#e6e6ea" strokeWidth="0.8" /></g>
    </svg>
  );
}
