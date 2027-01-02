import { SYMBOL } from './paths.ts';

export { SYMBOL, WORDMARK } from './paths.ts';

interface MarkProps {
  size?: number;
  /** `mono` inherits currentColor. */
  tone?: 'brand' | 'mono';
  className?: string;
  title?: string;
}

/** The split knight. Switches to its small optical size below 32 px. */
export function Symbol({ size = 24, tone = 'brand', className, title }: MarkProps) {
  const small = size < 32;
  const head = small ? SYMBOL.headSmall : SYMBOL.head;
  const base = small ? SYMBOL.baseSmall : SYMBOL.base;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <path d={head} fill={tone === 'brand' ? '#ff9580' : 'currentColor'} />
      <path d={base} fill={tone === 'brand' ? '#cf6852' : 'currentColor'} />
    </svg>
  );
}
