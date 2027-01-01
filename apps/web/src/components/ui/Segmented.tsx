'use client';

import { useId, type ReactNode } from 'react';
import { cx } from '@/lib/cx';

export interface Option<T extends string> { value: T; label: ReactNode; title?: string; disabled?: boolean }

/** A radio group drawn as one quiet strip. Arrow keys come free with native radios. */
export function Segmented<T extends string>({ value, options, onChange, label, className, size = 'md' }: {
  value: T; options: readonly Option<T>[]; onChange: (value: T) => void; label: string; className?: string; size?: 'sm' | 'md';
}) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={label} className={cx('no-scrollbar flex max-w-full overflow-x-auto rounded-md bg-raised p-1', className)}>
      {options.map((option) => (
        <label
          key={option.value}
          title={option.title}
          className={cx(
            'relative flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-sm px-2.5 text-center transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-emerald',
            size === 'sm' ? 'h-7 text-small' : 'h-9 text-small sm:text-body',
            option.disabled ? 'pointer-events-none text-ink-3 opacity-50' : option.value === value ? 'bg-surface font-semibold text-ink shadow-[0_1px_3px_rgb(0_0_0/0.12)]' : 'text-ink-2 hover:text-ink',
          )}
        >
          <input type="radio" name={name} className="absolute inset-0 opacity-0" checked={option.value === value} disabled={option.disabled} aria-label={option.title} onChange={() => onChange(option.value)} />
          {option.label}
        </label>
      ))}
    </div>
  );
}
