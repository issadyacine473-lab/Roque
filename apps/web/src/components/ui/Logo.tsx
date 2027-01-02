'use client';
import { useEffect, useState } from 'react';
import { SYMBOL, WORDMARK as W } from '@roque/ui/brand';
import { cx } from '@/lib/cx';

/** The cut plays once per visit, then only under the mouse. Set on the client alone. */
let opened = false;

/** The knight and the name, in the colour of the text. A blade crosses both and their lower halves slide into place. */
export function Logo({ size, height, className, nameClass }: { size: number; height: number; className?: string; nameClass?: string }) {
  const [run, setRun] = useState(opened ? 0 : 1);
  useEffect(() => {
    opened = true;
    if (!run) return;
    const done = setTimeout(() => setRun(0), 1400);
    return () => clearTimeout(done);
  }, [run]);
  const small = size < 32, [x1, y1, x2, y2] = W.cut;
  return (
    <span className={cx('logo flex items-center', className)} data-run={run > 0 || undefined} onPointerEnter={(e) => { if (e.pointerType === 'mouse' && !run) setRun(1); }}>
      <svg width={size} height={size} viewBox="0 0 64 64" fill="currentColor" overflow="visible" aria-hidden="true">
        <path d={small ? SYMBOL.headSmall : SYMBOL.head} />
        <path className="logo-base" d={small ? SYMBOL.baseSmall : SYMBOL.base} />
        {run > 0 && <path className="logo-blade" pathLength={1} d="M-6 57 54 27" strokeWidth={3} />}
      </svg>
      <svg height={height * (26 / 24)} viewBox={`0 -1 ${W.width} 26`} fill="currentColor" overflow="visible" aria-hidden="true" className={nameClass}>
        <path d={W.top} />
        {W.low.map((d, i) => <path key={i} className="logo-low" style={{ '--i': i } as React.CSSProperties} d={d} />)}
        {run > 0 && <path className="logo-blade" pathLength={1} d={`M${x1 - 8} ${y1 + 0.8}L${x2 + 8} ${y2 - 0.8}`} strokeWidth={1.7} />}
      </svg>
    </span>
  );
}
