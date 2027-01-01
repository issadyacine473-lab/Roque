'use client';

import { formatScore, winPercent, type Score } from '@roque/chess-engine';
import type { Color } from '@roque/chess-core';
import { useT } from '@/i18n';

/** White's expected result as a fill. Vertical beside the board, horizontal above it on phones. */
export function EvalBar({ score, orientation, mated }: { score: Score | null; orientation: Color; /** Side that has been mated. */ mated?: Color | null }) {
  const t = useT();
  const white = mated ? (mated === 'w' ? 0 : 100) : score ? winPercent(score) : 50;
  const text = mated ? '#' : score ? formatScore(score) : '';
  const ahead = white >= 50;
  const whiteAtStart = orientation === 'b';
  return (
    <div className="eval-bar" role="img" aria-label={text ? t.analysis.evaluation(text) : t.analysis.waiting} data-flip={whiteAtStart}>
      <div className="eval-fill" style={{ '--w': white / 100 } as React.CSSProperties} />
      <span className="eval-text" data-side={ahead ? 'w' : 'b'}>{text.replace(/^[+-]/, '')}</span>
    </div>
  );
}
