'use client';

import { DIMENSIONS, type Dna } from '@roque/analysis';
import { useT } from '@/i18n';

const R = 100;
const point = (i: number, value: number) => { const a = (i / DIMENSIONS.length) * 2 * Math.PI - Math.PI / 2; return [Math.cos(a) * R * value, Math.sin(a) * R * value] as const; };
const ring = (v: number) => DIMENSIONS.map((_, i) => point(i, v).map((n) => n.toFixed(1)).join(',')).join(' ');

/** Long names take two lines, so that none runs out of the drawing. */
const lines = (name: string) => { const cut = name.length > 12 ? name.lastIndexOf(' ') : -1; return cut < 0 ? [name] : [name.slice(0, cut), name.slice(cut + 1)]; };

/** Shape of a profile. Dimensions without enough observations are left out rather than drawn at zero; the list beside it is the table view. */
export function Radar({ dna, other, active, onActive }: { dna: Dna; other?: Dna | null; active?: number | null; onActive?: (i: number | null) => void }) {
  const t = useT();
  const shape = (d: Dna) => DIMENSIONS.flatMap((key, i) => (d.scores[key].value === null ? [] : [point(i, Math.max(0.04, d.scores[key].value! / 100)).map((n) => n.toFixed(1)).join(',')])).join(' ');
  const known = DIMENSIONS.filter((d) => dna.scores[d].value !== null).length;
  return (
    <svg viewBox="-186 -132 372 264" className="mx-auto w-full max-w-[480px]" role="img" aria-label={DIMENSIONS.map((d) => `${t.dna.dimensions[d]} ${dna.scores[d].value ?? '–'}`).join(', ')}>
      {[0.25, 0.5, 0.75, 1].map((v) => <polygon key={v} points={ring(v)} fill="none" stroke="var(--color-line)" strokeWidth="1" />)}
      {DIMENSIONS.map((d, i) => { const [x, y] = point(i, 1); return <line key={d} x2={x} y2={y} stroke="var(--color-line)" />; })}
      {other && <polygon points={shape(other)} fill="none" stroke="var(--color-ink-2)" strokeWidth="1.5" strokeDasharray="4 3" strokeLinejoin="round" />}
      {known >= 3 && <polygon points={shape(dna)} fill="color-mix(in srgb, var(--color-emerald) 16%, transparent)" stroke="var(--color-emerald)" strokeWidth="2" strokeLinejoin="round" />}
      {DIMENSIONS.map((d, i) => {
        const value = dna.scores[d].value;
        const [lx, ly] = point(i, 1.14);
        const [x, y] = point(i, Math.max(0.04, (value ?? 0) / 100));
        return (
          <g key={d} onPointerEnter={() => onActive?.(i)} onPointerLeave={() => onActive?.(null)}>
            {value !== null && <circle cx={x} cy={y} r={active === i ? 5 : 4} fill="var(--color-emerald)" stroke="var(--color-base)" strokeWidth="2" />}
            <text x={lx} y={ly} textAnchor={Math.abs(lx) < 12 ? 'middle' : lx > 0 ? 'start' : 'end'} fontSize="12.5" fill={active === i ? 'var(--color-ink)' : value === null ? 'var(--color-ink-3)' : 'var(--color-ink-2)'}>{lines(t.dna.dimensions[d]).map((line, n, all) => <tspan key={n} x={lx} dy={n ? '1.15em' : all.length > 1 ? '-0.25em' : '0.35em'}>{line}</tspan>)}</text>
            <circle cx={lx} cy={ly} r="22" fill="transparent" />
          </g>
        );
      })}
    </svg>
  );
}
