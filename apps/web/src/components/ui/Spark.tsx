import { cx } from '@/lib/cx';

/** A run of values as one line, its last point marked. Decorative next to the number it explains. */
export function Spark({ values, className, tone = 'ink' }: { values: readonly number[]; className?: string; tone?: 'ink' | 'emerald' }) {
  if (values.length < 2) return null;
  const low = Math.min(...values), span = Math.max(1, Math.max(...values) - low), x = (i: number) => (i / (values.length - 1)) * 100, y = (v: number) => 92 - ((v - low) / span) * 84;
  const color = tone === 'ink' ? 'var(--color-ink)' : 'var(--color-emerald)';
  return (
    <span aria-hidden="true" className={cx('relative block', className)}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="wipe size-full overflow-visible"><polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>
      <span className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: '100%', top: `${y(values.at(-1)!)}%`, background: color }} />
    </span>
  );
}
/** Share of something done, as one thin bar. */
export function Bar({ value, tone = 'ink', className }: { value: number; tone?: 'ink' | 'emerald' | 'apricot'; className?: string }) {
  return <span aria-hidden="true" className={cx('block h-1.5 overflow-hidden rounded-full bg-hover shadow-[inset_0_1px_2px_rgb(0_0_0/0.3)]', className)}><span className={cx('grow-x block h-full rounded-full', tone === 'ink' ? 'bg-ink' : tone === 'emerald' ? 'bg-emerald' : 'bg-apricot')} style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%` }} /></span>;
}
