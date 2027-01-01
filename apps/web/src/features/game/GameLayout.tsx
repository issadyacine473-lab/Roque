'use client';

import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { useSettings } from '@/stores/settings';

/**
 * Board first. The board takes the largest square the window allows once both
 * player strips are visible; everything else lives in one side column, which
 * becomes a strip and a bar under the board on phones.
 */
export function GameLayout({ top, board, bottom, side, strip, bar, fit, head }: { top: ReactNode; board: ReactNode; bottom: ReactNode; side: ReactNode; /** Phone only: moves. */ strip?: ReactNode; /** Phone only: actions. */ bar?: ReactNode; /** The side panel hugs its content. */ fit?: boolean; /** Phone only: a header of its own. The screen is then filled, with the bar at the thumb. */ head?: ReactNode }) {
  const left = useSettings((s) => s.panel === 'left');
  return (
    <div className={cx('game-grid', left && 'game-grid-left', Boolean(head) && 'game-full')}>
      <div className="game-board">
        {head && <div className="min-[900px]:hidden">{head}</div>}
        {head && <span className="game-air" />}
        {top}
        <div className="game-square">{board}</div>
        {bottom}
        {strip && <div className="min-[900px]:hidden">{strip}</div>}
        {head && <span className="game-air" />}
        {bar && <div className="px-3 pt-2 min-[900px]:hidden"><div className={cx('on-card rounded-xl bg-surface p-1', Boolean(head) && 'rounded-[28px] shadow-bar')}>{bar}</div></div>}
      </div>
      <aside className={cx('game-side on-card', fit && 'game-side-fit')}>{side}</aside>
    </div>
  );
}
