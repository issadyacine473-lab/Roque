'use client';

import type { Color } from '@roque/chess-core';
import { pieceVars } from '@roque/ui/themes';
import type { CSSProperties, ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { useSettings } from '@/stores/settings';

/**
 * Board first. The board takes the largest square the window allows once both
 * player strips are visible; everything else lives in one side column, which
 * becomes a strip and a bar under the board on phones.
 */
export function GameLayout({ top, board, bottom, side, strip, bar, fit, head, mine, solo, fill }: { top: ReactNode; board: ReactNode; bottom: ReactNode; side: ReactNode; /** Phone only: moves. */ strip?: ReactNode; /** Phone only: actions. */ bar?: ReactNode; /** The side panel hugs its content. */ fit?: boolean; /** Phone only: a header of its own. The screen is then filled, with the bar at the thumb. */ head?: ReactNode; /** Phone only: the bar has no card and takes all the height left. */ fill?: boolean; /** The side you hold: its pieces wear the colour you chose. */ mine?: Color | null; /** Phone only: `exercise` takes the whole screen, `head` brings its own header and keeps the bar. */ solo?: 'exercise' | 'head' }) {
  const left = useSettings((s) => s.panel === 'left');
  const tones = useSettings((s) => s.tones);
  return (
    <div className={cx('game-grid', left && 'game-grid-left', Boolean(head) && 'game-full', solo === 'exercise' && 'game-solo', solo === 'head' && 'game-head', fill && 'game-fill')} style={mine === 'w' && tones !== 'board' ? pieceVars(tones, 'w') as CSSProperties : undefined}>
      <div className="game-board">
        {head ? <div className="game-top"><div className="desk:hidden">{head}</div>{!fill && <span className="game-air" />}{top}</div> : top}
        <div className="game-square">{board}</div>
        {bottom}
        {strip && <div className="desk:hidden">{strip}</div>}
        {head && !fill && <span className="game-air" />}
        {bar && fill && <div className="flex min-h-0 flex-1 flex-col px-4 pt-3 desk:hidden">{bar}</div>}
        {bar && !fill && <div className="px-3 pt-2 desk:hidden"><div className="on-card sheet">{bar}</div></div>}
      </div>
      <aside className={cx('game-side on-card', fit && 'game-side-fit')}>{side}</aside>
    </div>
  );
}
