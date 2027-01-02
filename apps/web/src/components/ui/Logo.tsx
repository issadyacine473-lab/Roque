'use client';
import { useEffect, useState } from 'react';
import { SYMBOL, WORDMARK as W } from '@roque/ui/brand';
import { cx } from '@/lib/cx';

/** The halves slide once per visit. Set on the client alone. */
let opened = false;

/** The knight and the name, in the colour of the text. On arrival, the lower halves slide into place, together. */
export function Logo({ size, height, className, nameClass }: { size: number; height: number; className?: string; nameClass?: string }) {
  const [run, setRun] = useState(!opened);
  useEffect(() => {
    opened = true;
    const done = setTimeout(() => setRun(false), 500);
    return () => clearTimeout(done);
  }, []);
  const small = size < 32;
  return (
    <span className={cx('logo flex items-center', className)} data-run={run || undefined}>
      <svg width={size} height={size} viewBox="0 0 64 64" fill="currentColor" overflow="visible" aria-hidden="true">
        <path d={small ? SYMBOL.headSmall : SYMBOL.head} />
        <path className="logo-base" d={small ? SYMBOL.baseSmall : SYMBOL.base} />
      </svg>
      <svg height={height * (26 / 24)} viewBox={`0 -1 ${W.width} 26`} fill="currentColor" overflow="visible" aria-hidden="true" className={nameClass}>
        <path d={W.top} />
        <g className="logo-low">{W.low.map((d, i) => <path key={i} d={d} />)}</g>
      </svg>
    </span>
  );
}
