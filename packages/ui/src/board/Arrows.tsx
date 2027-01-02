import { memo } from 'react';
import type { Color, Square } from '@roque/chess-core';
import { screenOf } from './geometry.ts';

export type Brush = 'accent' | 'neutral' | 'warning' | 'danger';
export interface Shape {
  from: Square;
  /** Absent for a marked square. */
  to?: Square;
  brush?: Brush;
}

const centre = (sq: Square, orientation: Color) => screenOf(sq, orientation).map((v) => v * 10 + 5) as [number, number];

export const Arrows = memo(function Arrows({ shapes, orientation }: { shapes: readonly Shape[]; orientation: Color }) {
  if (!shapes.length) return null;
  return (
    <svg className="rb-arrows" viewBox="0 0 80 80" aria-hidden="true">
      {shapes.map(({ from, to, brush = 'accent' }) => {
        const [x1, y1] = centre(from, orientation);
        if (to === undefined || to === from) return <circle key={`${from}-${brush}`} className={`rb-${brush}`} cx={x1} cy={y1} r={4.55} fill="none" strokeWidth={0.62} />;
        const [x2, y2] = centre(to, orientation);
        const length = Math.hypot(x2 - x1, y2 - y1);
        const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
        const head = 3.1;
        const half = 0.78;
        const tip = length - 1.2;
        const local: [number, number][] = [[2.6, -half], [tip - head, -half], [tip - head, -2.05], [tip, 0], [tip - head, 2.05], [tip - head, half], [2.6, half]];
        const points = local.map(([a, b]) => `${(x1 + ux * a - uy * b).toFixed(2)},${(y1 + uy * a + ux * b).toFixed(2)}`).join(' ');
        return <polygon key={`${from}-${to}-${brush}`} className={`rb-${brush}`} points={points} strokeWidth={0.5} strokeLinejoin="round" />;
      })}
    </svg>
  );
});
