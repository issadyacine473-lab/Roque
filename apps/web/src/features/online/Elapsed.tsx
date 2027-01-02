'use client';

import { useEffect, useState } from 'react';

/** Ticks without re-rendering its parent. */
export function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, []);
  const s = Math.max(0, Math.floor((now - since) / 1000));
  return <span className="figure tabular">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span>;
}
