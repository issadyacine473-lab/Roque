'use client';

import type { PromotionType } from '@roque/chess-core';
import { Board, type BoardProps } from '@roque/ui/board';
import { useShallow } from 'zustand/react/shallow';
import { ANIMATION_MS, useSettings } from '@/stores/settings';
import { useBoardLabels } from './useBoardLabels';

type Props = Omit<BoardProps, 'labels' | 'theme' | 'look' | 'coordinates' | 'showTargets' | 'animation'> & { instant?: boolean };

/** The board as the person configured it. */
export function PlayBoard({ instant = false, onMove, ...props }: Props) {
  const s = useSettings(useShallow(({ pieces, coordinates, targets, animation, autoQueen, reduceMotion }) => ({ pieces, coordinates, targets, animation, autoQueen, reduceMotion })));
  const labels = useBoardLabels();
  const animation = instant || s.reduceMotion ? 0 : ANIMATION_MS[s.animation];
  return <Board {...props} onMove={onMove} labels={labels} look={s.pieces} coordinates={s.coordinates ? 'inside' : 'none'} showTargets={s.targets} animation={animation} autoPromote={s.autoQueen ? ('q' as PromotionType) : undefined} />;
}
