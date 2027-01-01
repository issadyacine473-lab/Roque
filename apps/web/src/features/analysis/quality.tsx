import type { Quality } from '@roque/analysis';
import { Check, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

/** Classification colours appear on the mark itself and nowhere else. */
export const QUALITY: Record<Quality, { color: string; mark: ReactNode }> = {
  brilliant: { color: '#5fb8d4', mark: '!!' }, best: { color: '#3ecf8e', mark: <Check strokeWidth={3.4} /> }, excellent: { color: '#7fc9a5', mark: '!' }, good: { color: '#8f9a94', mark: '✓' },
  inaccuracy: { color: '#e6b96d', mark: '?!' }, mistake: { color: '#e8935a', mark: '?' }, blunder: { color: '#ef7777', mark: '??' }, miss: { color: '#b59be0', mark: <X strokeWidth={3.4} /> },
};
export const NOTABLE: ReadonlySet<Quality> = new Set(['brilliant', 'inaccuracy', 'mistake', 'blunder', 'miss']);

export function QualityMark({ quality, size = 18, label, className }: { quality: Quality; size?: number; label?: string; className?: string }) {
  const { color, mark } = QUALITY[quality];
  return (
    <span role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={cx('inline-grid shrink-0 place-items-center rounded-full font-semibold leading-none text-[#0b0d0c] [&_svg]:size-[62%]', className)} style={{ width: size, height: size, background: color, fontSize: size * 0.58, letterSpacing: '-0.04em' }}>{mark}</span>
  );
}
