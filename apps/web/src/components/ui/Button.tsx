import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import Link from 'next/link';
import { cx } from '@/lib/cx';

type Variant = 'primary' | 'accent' | 'soft' | 'outline' | 'secondary' | 'quiet' | 'danger';
type Size = 'sm' | 'md' | 'bar' | 'lg' | 'xl';

const base = 'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-semibold tracking-[-0.005em] transition-[background-color,border-color,color,transform] duration-100 active:scale-[0.98] active:duration-75 disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45';
const variants: Record<Variant, string> = {
  primary: 'face bg-brand text-brand-ink',
  accent: 'shadow-[inset_0_1px_0_rgb(255_255_255/0.4)] bg-emerald text-emerald-ink hover:bg-emerald-hover',
  soft: 'tile text-ink',
  outline: 'tile text-ink',
  secondary: 'tile text-ink',
  quiet: 'text-ink-2 hover:bg-hover hover:text-ink',
  danger: 'tile text-danger',
};
const sizes: Record<Size, string> = { sm: 'h-9 rounded-full px-3.5 text-small', md: 'h-11 rounded-full px-5 text-body', bar: 'h-12 rounded-full px-5 text-body', lg: 'h-13 rounded-full px-6 text-[1rem]', xl: 'h-14 rounded-full px-7 text-[1.0625rem]' };

interface Common { variant?: Variant; size?: Size; icon?: ReactNode; children?: ReactNode; className?: string }

export function Button({ variant = 'secondary', size = 'md', icon, children, className, type = 'button', ref, ...rest }: Common & ButtonHTMLAttributes<HTMLButtonElement> & { ref?: Ref<HTMLButtonElement> }) {
  return <button ref={ref} type={type} className={cx(base, variants[variant], sizes[size], className)} {...rest}>{icon}{children}</button>;
}

export function ButtonLink({ variant = 'secondary', size = 'md', icon, children, className, href, prefetch, 'aria-label': label }: Common & { href: string; prefetch?: boolean; 'aria-label'?: string }) {
  return <Link href={href} prefetch={prefetch} aria-label={label} className={cx(base, variants[variant], sizes[size], className)}>{icon}{children}</Link>;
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
        'tip relative inline-flex shrink-0 items-center justify-center rounded-full transition-colors duration-100 disabled:pointer-events-none disabled:opacity-35',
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
