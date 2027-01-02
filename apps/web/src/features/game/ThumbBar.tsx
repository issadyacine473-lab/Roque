import type { LucideIcon } from 'lucide-react';
import { cx } from '@/lib/cx';

export interface ThumbAction { /** Full name, for assistive technology. */ label: string; /** One word, always shown whole. */ short: string; icon: LucideIcon; run: () => void; disabled?: boolean; on?: boolean }

/** The actions of a game on a phone: large signs, one short word each. */
export const ThumbBar = ({ actions }: { actions: readonly ThumbAction[] }) => (
  <div className="flex">
    {actions.map(({ label, short, icon: Glyph, run, disabled, on }) => (
      <button key={label} type="button" aria-label={label} disabled={disabled} onClick={run} className={cx('press flex h-[60px] min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-md text-[12px] font-medium leading-none transition-colors duration-100 active:bg-raised disabled:opacity-35', on ? 'text-accent' : 'text-ink')}><Glyph size={24} strokeWidth={2.1} aria-hidden="true" /><span aria-hidden="true">{short}</span></button>
    ))}
  </div>
);
