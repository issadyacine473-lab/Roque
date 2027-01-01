'use client';

import { ChevronDown } from 'lucide-react';
import { useId, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';

const control = 'w-full rounded-md border border-transparent bg-control shadow-[inset_0_1px_2px_rgb(0_0_0/0.22)] text-ink placeholder:text-ink-3 transition-colors duration-100 hover:bg-hover focus:border-ink disabled:opacity-50 aria-invalid:border-danger/60';

export function Field({ label, hint, error, children, className }: { label: string; hint?: ReactNode; error?: string | null; children: (ids: { id: string; describedBy?: string; invalid: boolean }) => ReactNode; className?: string }) {
  const id = useId();
  const note = error || hint ? `${id}-note` : undefined;
  return (
    <div className={cx('grid gap-1.5', className)}>
      <label htmlFor={id} className="text-small text-ink-2">{label}</label>
      {children({ id, describedBy: note, invalid: Boolean(error) })}
      {(error || hint) && <p id={note} className={cx('text-meta', error ? 'text-danger' : 'text-ink-3')} role={error ? 'alert' : undefined}>{error ?? hint}</p>}
    </div>
  );
}

export function Input({ className, ref, ...rest }: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  return <input ref={ref} className={cx(control, 'h-11 px-3.5', className)} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(control, 'px-3 py-2 leading-relaxed', className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={cx('relative inline-flex', className)}>
      <select className={cx(control, 'h-11 appearance-none pl-3.5 pr-9')} {...rest}>{children}</select>
      <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-3" />
    </span>
  );
}

export function Switch({ checked, onChange, label, description, disabled }: { checked: boolean; onChange: (checked: boolean) => void; label: string; description?: string; disabled?: boolean }) {
  return (
    <label className={cx('flex min-h-11 items-center justify-between gap-6 py-2', disabled && 'opacity-50')}>
      <span className="grid">
        <span className="text-body text-ink">{label}</span>
        {description && <span className="text-small text-ink-3">{description}</span>}
      </span>
      <span className="relative inline-flex shrink-0">
        <input type="checkbox" role="switch" className="peer absolute inset-0 opacity-0" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        <span className={cx('h-7 w-12 rounded-full border transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink', checked ? 'border-ink bg-ink' : 'border-line-strong bg-hover')} />
        <span className={cx('pointer-events-none absolute top-1 size-5 rounded-full transition-[left,background-color] duration-150', checked ? 'left-6 bg-base' : 'left-1 bg-white')} />
      </span>
    </label>
  );
}

export function Slider({ label, value, min, max, step = 1, onChange, format = String }: { label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void; format?: (value: number) => string }) {
  const id = useId();
  return (
    <div className="grid gap-2 py-2">
      <div className="flex justify-between text-body"><label htmlFor={id}>{label}</label><output htmlFor={id} className="tabular font-mono text-small text-ink-2">{format(value)}</output></div>
      <input id={id} type="range" className="slider" min={min} max={max} step={step} value={value} style={{ '--fill': `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}
