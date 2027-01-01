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
    <div role="radiogroup" aria-label={label} className={cx('flex rounded-md bg-track p-[3px]', className)}>
      {options.map((option) => (
        <label
          key={option.value}
          title={option.title}
          className={cx(
            'relative flex flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-sm px-2 text-center sm:px-3 transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-ink',
            size === 'sm' ? 'h-7 text-small' : 'h-9 text-small sm:text-body',
            option.disabled ? 'pointer-events-none text-ink-3 opacity-50' : option.value === value ? 'bg-thumb font-semibold text-ink' : 'text-ink-2 hover:text-ink',
          )}
        >
          <input type="radio" name={name} className="absolute inset-0 opacity-0" checked={option.value === value} disabled={option.disabled} aria-label={option.title} onChange={() => onChange(option.value)} />
          {option.label}
        </label>
      ))}
    </div>
  );
}
