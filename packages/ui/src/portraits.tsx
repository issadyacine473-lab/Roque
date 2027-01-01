import { useId } from 'react';
import { ART, type Ink } from './portraits-art.ts';

/** Supplied artwork, by opponent. Whoever is missing keeps the drawn profile below. See apps/web/public/opponents/README.md. */
const IMAGES: Record<string, string> = {};

/** Lit and shaded end of each ink, and the edge that catches the light. */
const INKS: Record<Exclude<Ink, 'ground' | 'shade' | 'shine'>, [hi: string, lo: string, edge: string]> = {
  white: ['#ffffff', '#d2d2d8', '#ffffff'], light: ['#d6d6dc', '#a4a4ac', '#f2f2f5'], mid: ['#96969e', '#63636b', '#c2c2ca'], dark: ['#5b5b62', '#34343a', '#8d8d96'],
  emerald: ['var(--portrait-emerald, #55e0ad)', 'var(--portrait-emerald-lo, #1f9a6b)', '#b9f5dc'], apricot: ['var(--portrait-apricot, #fad7ba)', 'var(--portrait-apricot-lo, #e09a64)', '#fff0e2'],
};
const FLAT: Record<Ink, string> = { white: '#f7f7f8', light: '#c4c4cb', mid: '#85858d', dark: '#4a4a50', emerald: 'var(--portrait-emerald, #3dce98)', apricot: 'var(--portrait-apricot, #f2b98b)', ground: 'var(--portrait-ground, #18181a)', shade: 'rgb(9 9 11 / 0.2)', shine: 'rgb(255 255 255 / 0.16)' };
export const PORTRAITS = Object.keys(ART);

/**
 * A profile on its own dark plate, in every theme. `bare` leaves the plate out:
 * give it `--portrait-ground`, the colour behind. Small sizes drop the relief.
 */
export function Portrait({ id, size = 48, className, bare }: { id: string; size?: number | string; className?: string; bare?: boolean }) {
  const key = useId(), shapes = ART[id] ?? ART.architect!, flat = typeof size === 'number' && size < 60;
  const frame = { borderRadius: bare ? 0 : typeof size === 'number' ? Math.min(8, Math.max(4, size * 0.14)) : 8, background: bare ? undefined : FLAT.ground, flexShrink: 0, display: 'block' } as const;
  if (IMAGES[id]) return <img src={IMAGES[id]} alt="" width={size} height={size} className={className} loading="lazy" decoding="async" style={{ ...frame, width: size, height: size, objectFit: 'cover', objectPosition: '50% 0' }} />;
  const inks = flat ? [] : [...new Set(shapes.map((s) => s.ink))].filter((ink): ink is keyof typeof INKS => ink in INKS);
  return (
    <svg viewBox={bare ? '4 0 92 96' : '8 2 84 84'} width={size} height={size} className={className} aria-hidden="true" style={frame}>
      {!flat && <defs>{inks.map((ink) => <linearGradient key={ink} id={key + ink} x1="62" y1="10" x2="30" y2="92" gradientUnits="userSpaceOnUse"><stop stopColor={INKS[ink][0]} /><stop offset="1" stopColor={INKS[ink][1]} /></linearGradient>)}</defs>}
      {shapes.map(({ ink, d, gap }, i) => {
        const line = gap ? { stroke: FLAT.ground, strokeWidth: 2.4, paintOrder: 'stroke', strokeLinejoin: 'round' as const } : {};
        if (flat || !(ink in INKS)) return <path key={i} d={d} fillRule="evenodd" fill={FLAT[ink]} {...line} />;
        // The edge is the shape itself, seen behind a copy moved a hair down and left.
        return <g key={i}><clipPath id={`${key}c${i}`}><path d={d} /></clipPath><path d={d} fill={INKS[ink as keyof typeof INKS][2]} {...line} /><path d={d} clipPath={`url(#${key}c${i})`} transform="translate(-.55 .6)" fill={`url(#${key + ink})`} /></g>;
      })}
    </svg>
  );
}
