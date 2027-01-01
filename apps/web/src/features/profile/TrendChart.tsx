'use client';

import { useId, useRef, useState, type ReactNode } from 'react';

export interface TrendPoint { at: number; value: number; label: string; href?: string }

/** One measure over time, evenly spaced by game. A short moving average carries the trend; points stay readable one by one. */
export function TrendChart({ points, label, format, smooth = 5, footer, max = Infinity, framed }: { points: TrendPoint[]; label: string; format: (v: number) => string; smooth?: number; max?: number; /** On a surface of its own. */ framed?: boolean; footer?: ReactNode }) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  if (points.length < 2) return null;
  const values = points.map((p) => p.value);
  const low = Math.floor((Math.min(...values) - 2) / 5) * 5;
  const high = Math.min(max, Math.ceil((Math.max(...values) + 2) / 5) * 5);
  const x = (i: number) => (i / (points.length - 1)) * 100;
  const y = (v: number) => 100 - ((v - low) / (high - low || 1)) * 100;
  const trend = values.map((_, i) => { const part = values.slice(Math.max(0, i - smooth + 1), i + 1); return part.reduce((a, b) => a + b, 0) / part.length; });
  const shown = hover !== null ? points[hover]! : null;
  return (
    <figure className={framed ? 'sheet !p-5' : undefined}>
      <div className="flex gap-3">
        <div className="relative h-40 w-8 shrink-0 font-mono text-meta text-ink-3" aria-hidden="true">
          {[high, (high + low) / 2, low].map((v) => <span key={v} className="tabular absolute right-0 -translate-y-1/2" style={{ top: `${y(v)}%` }}>{format(v)}</span>)}
        </div>
        <div ref={box} className="relative h-40 flex-1" role="img" aria-label={`${label}. ${points.length}, ${format(values[0]!)}, ${format(values.at(-1)!)}`}
          onPointerMove={(e) => { const r = box.current!.getBoundingClientRect(); setHover(Math.max(0, Math.min(points.length - 1, Math.round(((e.clientX - r.left) / r.width) * (points.length - 1))))); }} onPointerLeave={() => setHover(null)}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            {[0, 50, 100].map((v) => <line key={v} x1="0" x2="100" y1={v} y2={v} stroke="var(--color-line)" strokeDasharray="2 5" vectorEffect="non-scaling-stroke" />)}
            <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--color-emerald)" stopOpacity="0.34" /><stop offset="1" stopColor="var(--color-emerald)" stopOpacity="0" /></linearGradient></defs>
            <polygon points={`0,100 ${trend.map((v, i) => `${x(i)},${y(v)}`).join(' ')} 100,100`} fill={`url(#${id})`} />
            <polyline points={trend.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="var(--color-emerald)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            {hover !== null && <line x1={x(hover)} x2={x(hover)} y1="0" y2="100" stroke="var(--color-line-strong)" vectorEffect="non-scaling-stroke" />}
          </svg>
          {points.length <= 60 && points.map((p, i) => <span key={i} className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${x(i)}%`, top: `${y(p.value)}%`, background: hover === i ? 'var(--color-ink)' : 'var(--color-ink-3)' }} />)}
          {shown && hover !== null && (
            <div className="pointer-events-none absolute -top-2 z-10 whitespace-nowrap rounded-md bg-hover px-2 py-1 text-meta" style={{ left: `${x(hover)}%`, transform: `translate(${x(hover) > 70 ? '-100%' : x(hover) < 30 ? '0' : '-50%'}, -100%)` }}><span className="text-ink-2">{shown.label}</span> <span className="tabular ml-1 font-mono text-ink">{format(shown.value)}</span></div>
          )}
        </div>
      </div>
      {footer && <figcaption className="mt-2 text-small text-ink-3">{footer}</figcaption>}
    </figure>
  );
}
