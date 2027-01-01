import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import Link from 'next/link';
import { cx } from '@/lib/cx';

type Variant = 'primary' | 'accent' | 'soft' | 'outline' | 'secondary' | 'quiet' | 'danger';
type Size = 'sm' | 'md' | 'bar' | 'lg' | 'xl';

const base = 'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-semibold tracking-[-0.005em] transition-[background-color,border-color,color,transform] duration-100 active:scale-[0.98] active:duration-75 disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45';
const variants: Record<Variant, string> = {
  primary: 'bg-brand text-brand-ink hover:bg-brand-hover',
  accent: 'bg-emerald text-emerald-ink hover:bg-emerald-hover',
  soft: 'border border-line-strong text-ink hover:border-ink',
  outline: 'border border-line-strong text-ink hover:border-ink',
  secondary: 'bg-control text-ink hover:bg-hover',
  quiet: 'text-ink-2 hover:bg-hover hover:text-ink',
  danger: 'bg-control text-danger hover:bg-hover',
};
const sizes: Record<Size, string> = { sm: 'h-9 rounded-sm px-3 text-small', md: 'h-11 rounded-md px-4 text-body', bar: 'h-12 rounded-md px-5 text-body', lg: 'h-13 rounded-md px-6 text-[1rem]', xl: 'h-14 rounded-lg px-6 text-[1.0625rem]' };

interface Common { variant?: Variant; size?: Size; icon?: ReactNode; children?: ReactNode; className?: string }

export function Button({ variant = 'secondary', size = 'md', icon, children, className, type = 'button', ref, ...rest }: Common & ButtonHTMLAttributes<HTMLButtonElement> & { ref?: Ref<HTMLButtonElement> }) {
  return <button ref={ref} type={type} className={cx(base, variants[variant], sizes[size], className)} {...rest}>{icon}{children}</button>;
}

export function ButtonLink({ variant = 'secondary', size = 'md', icon, children, className, href, prefetch }: Common & { href: string; prefetch?: boolean }) {
  return <Link href={href} prefetch={prefetch} className={cx(base, variants[variant], sizes[size], className)}>{icon}{children}</Link>;
}

/** Square icon control. `label` names it for assistive technology and the tooltip. */
export function IconButton({ label, active, className, children, size = 'md', side = 'top', ...rest }: { label: string; active?: boolean; size?: 'sm' | 'md'; side?: 'top' | 'bottom' | 'right' | 'end' } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      data-tip={label}
      data-tip-side={side}
      className={cx(
        'tip relative inline-flex shrink-0 items-center justify-center rounded-md transition-colors duration-100 disabled:pointer-events-none disabled:opacity-35',
        size === 'sm' ? 'size-9' : 'size-10',
        active ? 'bg-hover text-ink' : 'text-ink-2 hover:bg-hover hover:text-ink',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
