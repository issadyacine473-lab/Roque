import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import Link from 'next/link';
import { cx } from '@/lib/cx';

type Variant = 'primary' | 'secondary' | 'quiet' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const base = 'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-[background-color,border-color,color,transform] duration-100 active:scale-[0.985] active:duration-75 disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45';
const variants: Record<Variant, string> = {
  primary: 'bg-emerald text-emerald-ink hover:bg-emerald-hover',
  secondary: 'border border-line bg-surface text-ink hover:border-line-strong hover:bg-hover',
  quiet: 'text-ink-2 hover:bg-hover hover:text-ink',
  danger: 'border border-line bg-surface text-danger hover:border-danger/40 hover:bg-hover',
};
const sizes: Record<Size, string> = { sm: 'h-8 px-3 text-small', md: 'h-9 px-3.5 text-body', lg: 'h-11 px-5 text-body' };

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
        size === 'sm' ? 'size-8' : 'size-9',
        active ? 'bg-hover text-ink' : 'text-ink-2 hover:bg-hover hover:text-ink',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
