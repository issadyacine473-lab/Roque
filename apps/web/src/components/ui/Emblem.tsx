import { useId } from 'react';
import { TIERS, type TierId } from '@/lib/standing';

/** Lit face, turned face, foot, mark: each tier is a material. */
export const MATERIAL: Record<TierId, [string, string, string, string]> = {
  slate: ['#6c6c74', '#4a4a50', '#2c2c30', '#d2d2d8'], basalt: ['#4a4a50', '#2f2f33', '#1a1a1d', '#a1a1a8'], graphite: ['#85858d', '#5a5a62', '#35353a', '#f7f7f8'],
  steel: ['#b9bec4', '#868d93', '#4f555b', '#17191b'], titanium: ['#d3cfca', '#9d9892', '#5f5a55', '#1b1917'], silver: ['#ffffff', '#c4c4cb', '#7d7d85', '#1b1b1e'],
  ivory: ['#fffdf4', '#e6dfc9', '#a79f86', '#2b2719'], emerald: ['#6fe6b8', '#1f9a6b', '#064a31', '#04170f'], obsidian: ['#34343a', '#0e0e10', '#000000', '#3dce98'],
};
/** Three families of three: the shield gains an edge, then a crown. */
const SHAPES = ['M9 8h46v30L32 60 9 38Z', 'M32 3 57 13v25L32 61 7 38V13Z', 'M7 10l12 7L32 4l13 13 12-7v28L32 61 7 38Z'];

/** Tier badge: a shield parted by the brand diagonal, with one to three bars. */
export function Emblem({ tier, size = 48, relief, className }: { tier: TierId; size?: number; /** Poster size: a fold down the middle and lit edges. */ relief?: boolean; className?: string }) {
  const id = useId(), index = TIERS.findIndex((t) => t.id === tier), [hi, lo, foot, mark] = MATERIAL[tier], shape = SHAPES[Math.floor(index / 3)]!, bars = (index % 3) + 1;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} x1="14" y1="4" x2="46" y2="48" gradientUnits="userSpaceOnUse"><stop stopColor={hi} /><stop offset="1" stopColor={lo} /></linearGradient>
        <clipPath id={`${id}a`}><path d="M0 0h64v31.5L0 47.5Z" /></clipPath><clipPath id={`${id}b`}><path d="M0 51 64 35v29H0Z" /></clipPath>{relief && <clipPath id={`${id}s`}><path d={shape} /></clipPath>}
      </defs>
      <path d={shape} fill={`url(#${id}g)`} clipPath={`url(#${id}a)`} /><path d={shape} fill={foot} clipPath={`url(#${id}b)`} />
      {relief && <><path d="M32 0H0v64h32Z" fill="#000" fillOpacity=".2" clipPath={`url(#${id}s)`} /><path d="M7 51.4 57 38.9" stroke={hi} strokeOpacity=".8" strokeWidth=".6" clipPath={`url(#${id}s)`} /></>}
      <path d={shape} fill="none" stroke={hi} strokeOpacity={relief ? 1 : 0.55} strokeWidth={relief ? 0.7 : 1} clipPath={`url(#${id}a)`} />
      {Array.from({ length: bars }, (_, i) => <path key={i} d={`M20 ${(34.6 - i * 7.4).toFixed(1)}l24-6v4.2l-24 6Z`} fill={mark} />)}
    </svg>
  );
}
