'use client';

import type { PromotionType } from '@roque/chess-core';
import { Board, type BoardProps } from '@roque/ui/board';
import dynamic from 'next/dynamic';
import { useShallow } from 'zustand/react/shallow';
import { ANIMATION_MS, useSettings } from '@/stores/settings';
import { useBoardLabels } from './useBoardLabels';

const Board3D = dynamic(() => import('@/features/board3d/Board3D').then((m) => m.Board3D), { ssr: false, loading: () => <div className="skeleton aspect-square w-full" /> });

type Props = Omit<BoardProps, 'labels' | 'theme' | 'look' | 'coordinates' | 'showTargets' | 'animation'> & { allow3d?: boolean; instant?: boolean };

let webgl: boolean | null = null;
/** Asked once; a machine without WebGL simply keeps the 2D board. */
const hasWebgl = () => (webgl ??= Boolean(document.createElement('canvas').getContext('webgl2')));

/** The board as the person configured it, in either view. */
export function PlayBoard({ allow3d = false, instant = false, onMove, ...props }: Props) {
  const s = useSettings(useShallow(({ pieces, coordinates, targets, animation, autoQueen, view, reduceMotion, theme, quality }) => ({ pieces, coordinates, targets, animation, autoQueen, view, reduceMotion, theme, quality })));
  const labels = useBoardLabels();
  const animation = instant || s.reduceMotion ? 0 : ANIMATION_MS[s.animation];
  if (allow3d && s.view === '3d' && typeof document !== 'undefined' && hasWebgl()) return <Board3D {...props} onMove={onMove} theme={s.theme} quality={s.quality} animation={animation} showTargets={s.targets} labels={labels} />;
  return <Board {...props} onMove={onMove} labels={labels} look={s.pieces} coordinates={s.coordinates ? 'inside' : 'none'} showTargets={s.targets} animation={animation} autoPromote={s.autoQueen ? ('q' as PromotionType) : undefined} />;
}
