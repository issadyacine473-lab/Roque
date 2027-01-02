'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { localSan } from '@/lib/san';

export interface ListedMove { san: string; mark?: ReactNode }

/** The score sheet. `current` is the ply on the board, 0 before the first move. */
export function MoveList({ moves, current, onSelect, startPly = 0, className, layout = 'sheet' }: { moves: readonly ListedMove[]; current: number; onSelect: (ply: number) => void; startPly?: number; className?: string; layout?: 'sheet' | 'strip' }) {
  const t = useT();
  const locale = useLocale();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = root.current;
    const active = box?.querySelector<HTMLElement>('[aria-current=true]');
    if (!box) return;
    // Scroll the sheet itself, never the page.
    if (!active) { box.scrollTo({ top: 0, left: 0 }); return; }
    if (layout === 'strip') box.scrollTo({ left: active.offsetLeft - box.clientWidth / 2 + active.clientWidth / 2, behavior: 'smooth' });
    else if (active.offsetTop < box.scrollTop + 8 || active.offsetTop + active.clientHeight > box.scrollTop + box.clientHeight - 8) box.scrollTo({ top: active.offsetTop - box.clientHeight / 2 });
  }, [current, moves.length, layout]);

  const cell = (index: number) => {
    const move = moves[index];
    if (!move) return <span key={`e${index}`} />;
    const active = index + 1 === current;
    return (
      <button
        key={index}
        type="button"
        aria-current={active || undefined}
        onClick={() => onSelect(index + 1)}
        className={cx('flex items-center gap-1.5 rounded-sm text-left text-body transition-colors duration-100', layout === 'sheet' ? 'h-7 px-2' : 'h-8 shrink-0 px-2', active ? 'bg-hover font-medium text-ink' : 'text-ink-2 hover:bg-raised hover:text-ink')}
      >
        {localSan(move.san, locale)}
        {move.mark}
      </button>
    );
  };
  const offset = startPly % 2;
  const rows = Math.ceil((moves.length + offset) / 2);
  const number = (row: number) => Math.floor(startPly / 2) + row + 1;

  if (layout === 'strip') {
    return (
      <div ref={root} role="list" aria-label={t.game.moves} className={cx('no-scrollbar relative flex items-center gap-0.5 overflow-x-auto px-2', className)}>
        {moves.map((_, i) => (
          <span key={i} role="listitem" className="flex shrink-0 items-center">
            {((i + offset) % 2 === 0 || i === 0) && <span className="tabular pl-1.5 pr-0.5 font-mono text-meta text-ink-3">{number(Math.floor((i + offset) / 2))}{i === 0 && offset ? '…' : '.'}</span>}
            {cell(i)}
          </span>
        ))}
      </div>
    );
  }
  return (
    <div ref={root} aria-label={t.game.moves} role="region" tabIndex={-1} className={cx('scroll-slim relative overflow-y-auto', className)}>
      <div className="grid grid-cols-[2.25rem_1fr_1fr] items-center gap-y-px">
        {Array.from({ length: rows }, (_, row) => (
          <div key={row} className="contents">
            <span className="tabular pr-2 text-right font-mono text-meta text-ink-3">{number(row)}</span>
            {[0, 1].map((side) => {
              const index = row * 2 + side - offset;
              return index < 0 ? <span key={side} className="px-2 text-ink-3">…</span> : cell(index);
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
