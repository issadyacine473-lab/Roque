import type { Quality } from '@roque/analysis';
import { Check, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

/** Classification colours appear on the mark itself and nowhere else. */
export const QUALITY: Record<Quality, { color: string; mark: ReactNode }> = {
  brilliant: { color: 'var(--q-brilliant)', mark: '!!' }, best: { color: 'var(--q-best)', mark: <Check strokeWidth={3.4} /> }, excellent: { color: 'var(--q-excellent)', mark: '!' }, good: { color: 'var(--q-good)', mark: '✓' },
  inaccuracy: { color: 'var(--q-inaccuracy)', mark: '?!' }, mistake: { color: 'var(--q-mistake)', mark: '?' }, blunder: { color: 'var(--q-blunder)', mark: '??' }, miss: { color: 'var(--q-miss)', mark: <X strokeWidth={3.4} /> },
};
export const NOTABLE: ReadonlySet<Quality> = new Set(['brilliant', 'inaccuracy', 'mistake', 'blunder', 'miss']);

export function QualityMark({ quality, size = 18, label, className }: { quality: Quality; size?: number; label?: string; className?: string }) {
  const { color, mark } = QUALITY[quality];
  return (
    <span role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={cx('inline-grid shrink-0 place-items-center rounded-full font-semibold leading-none [&_svg]:size-[62%]', className)} style={{ width: size, height: size, background: color, color: quality === 'blunder' ? 'var(--q-blunder-ink)' : '#0b0b0b', fontSize: size * 0.58, letterSpacing: '-0.04em' }}>{mark}</span>
  );
}
