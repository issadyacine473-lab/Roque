import { SYMBOL, WORDMARK } from './paths.ts';

export { SYMBOL, SYMBOL_POINTS, WORDMARK } from './paths.ts';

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
      <path d={head} fill={tone === 'brand' ? '#3ECF8E' : 'currentColor'} />
      <path d={base} fill={tone === 'brand' ? (small ? '#0E8A58' : '#0A7C4E') : 'currentColor'} />
    </svg>
  );
}

export function Wordmark({ height = 14, className, title }: { height?: number; className?: string; title?: string }) {
  return (
    <svg height={height * (26 / 24)} viewBox={`0 -1 ${WORDMARK.width} 26`} className={className} fill="currentColor" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <path d={WORDMARK.d} />
    </svg>
  );
}

export function Logo({ height = 24, className }: { height?: number; className?: string }) {
  return (
    <span className={className} style={{ display: 'inline-flex', alignItems: 'center', gap: height * 0.34 }} role="img" aria-label="ROQUE">
      <Symbol size={height} />
      <Wordmark height={height * 0.56} />
    </span>
  );
}
