'use client';

import type { Position } from '@roque/chess-core';
import { useOnline } from '@/stores/online';

/** The engine stays off everywhere while this person plays someone live. */
export const useEngineBlocked = (): boolean => useOnline((s) => s.active.some((g) => g.live));
/** And off any line that goes through the current position of a game played over several days. */
export function useLineBlocked(line: readonly Position[]): boolean {
  const live = useEngineBlocked(), boards = useOnline((s) => s.active);
  return live || boards.some((g) => g.board !== null && line.some((p) => p.toFen().startsWith(`${g.board} `)));
}
