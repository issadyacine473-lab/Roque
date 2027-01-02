'use client';

import type { ReviewedMove } from '@roque/analysis';
import { useId, useRef, useState } from 'react';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { localSan } from '@/lib/san';
import { NOTABLE, QUALITY } from './quality';

const W = 1000;
const H = 240;

/** White's expected result after each move. Hover reads, click goes there, arrows step. */
export function AdvantageChart({ moves, values, total, ply, go, className = 'h-28' }: { /** Empty while the review runs: the curve then only draws itself. */ moves: readonly ReviewedMove[]; /** 0..100 per position, start included. */ values: number[]; /** Positions in the whole game. */ total: number; ply: number; go: (ply: number) => void; className?: string }) {
  const t = useT();
  const locale = useLocale();
  const clip = useId();
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const last = total - 1, live = moves.length === 0;
  const px = (i: number) => (last ? (i / last) * W : 0);
  const py = (v: number) => H - (v / 100) * H;
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)} ${py(v).toFixed(1)}`).join('');
  const at = (clientX: number) => { const r = box.current!.getBoundingClientRect(); return Math.max(0, Math.min(last, Math.round(((clientX - r.left) / r.width) * last))); };
  const shown = hover ?? null;
  const name = (i: number) => (i === 0 ? t.game.start : `${Math.ceil(moves[i - 1]!.ply / 2)}${i % 2 ? '.' : '…'} ${localSan(moves[i - 1]!.san, locale)}`);
  const phases = (['middlegame', 'endgame'] as const).map((phase) => ({ phase, from: moves.findIndex((m) => m.phase === phase) })).filter((p) => p.from > 0);
  return (
    <div>
      <div
        ref={box} className={cx('relative touch-pan-y rounded-sm outline-offset-4', !live && 'cursor-crosshair', className)} {...(live ? { 'aria-hidden': true } : { role: 'slider', tabIndex: 0, 'aria-label': t.analysis.advantage, 'aria-valuemin': 0, 'aria-valuemax': last, 'aria-valuenow': ply, 'aria-valuetext': t.analysis.chartLabel(name(ply), Math.round(values[ply] ?? 50)) })}
        onPointerMove={(e) => !live && setHover(at(e.clientX))} onPointerLeave={() => setHover(null)} onPointerDown={(e) => !live && go(at(e.clientX))}
        onKeyDown={(e) => { const to = { ArrowLeft: ply - 1, ArrowRight: ply + 1, Home: 0, End: last }[e.key]; if (to !== undefined) { e.preventDefault(); e.stopPropagation(); go(Math.max(0, Math.min(last, to))); } }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
          <clipPath id={clip}><rect width={W} height={H} rx="4" /></clipPath>
          <g clipPath={`url(#${clip})`}>
            <rect width={W} height={H} fill="var(--color-raised)" />
            {line && <path d={`${line}L${px(values.length - 1).toFixed(1)} ${H}L0 ${H}Z`} fill="var(--color-eval-w)" stroke="var(--color-line-strong)" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />}
            {phases.map((p) => <line key={p.phase} x1={px(p.from)} x2={px(p.from)} y1="0" y2={H} stroke="var(--color-ink-3)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" opacity="0.7" />)}
            <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="var(--color-ink-3)" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0.65" />
          </g>
          <line x1={px(ply)} x2={px(ply)} y1="0" y2={H} stroke="var(--color-accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          {shown !== null && <line x1={px(shown)} x2={px(shown)} y1="0" y2={H} stroke="var(--color-ink-2)" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
        </svg>
        {moves.filter((m) => NOTABLE.has(m.quality) && m.quality !== 'inaccuracy').map((m) => (
          <span key={m.ply} className="pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-stage" style={{ left: `${(m.ply / last) * 100}%`, top: `${100 - values[m.ply]!}%`, background: QUALITY[m.quality].color }} />
        ))}
        {shown !== null && (
          <div className="pointer-events-none absolute -top-1 z-10 -translate-y-full whitespace-nowrap rounded-md bg-hover px-2 py-1 text-meta text-ink" style={{ left: `${(shown / last) * 100}%`, transform: `translate(${shown / last > 0.7 ? '-100%' : shown / last < 0.3 ? '0' : '-50%'}, -100%)` }}>
            {name(shown)} <span className="tabular ml-1 font-mono text-ink-2">{t.analysis.whiteShare(Math.round(values[shown]!))}</span>
          </div>
        )}
      </div>
      {phases.length > 0 && (
        <div className="relative mt-1 h-4 text-meta text-ink-3" aria-hidden="true">
          {[{ phase: 'opening' as const, from: 0 }, ...phases].map((p, i, all) => { const width = ((all[i + 1]?.from ?? last) - p.from) / last; return width > 0.16 && <span key={p.phase} className="absolute truncate" style={{ left: `${(p.from / last) * 100}%`, width: `${width * 100}%`, paddingLeft: p.from ? 4 : 0 }}>{t.analysis.phase[p.phase]}</span>; })}
        </div>
      )}
    </div>
  );
}
