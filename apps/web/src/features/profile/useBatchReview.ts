'use client';

import { create } from 'zustand';
import { reviewGame } from '@/features/analysis/store';
import { insights } from '@/lib/insights';
import { useOnline } from '@/stores/online';
import { useSettings } from '@/stores/settings';

export interface BatchReview { running: { done: number; total: number } | null; start: () => Promise<void>; stop: () => void }
/** Reviews every waiting game, one after the other. Survives leaving the page; stops when a live game starts. */
export const useBatchReview = create<BatchReview>((set, get) => {
  let stop: (() => void) | null = null;
  let token = 0;
  return {
    running: null,
    stop() { token++; stop?.(); stop = null; set({ running: null }); },
    async start() {
      if (get().running) return;
      const mine = ++token;
      const { pending } = await insights();
      for (let i = 0; i < pending.length && mine === token; i++) {
        if (useOnline.getState().active.some((g) => g.live)) break;
        set({ running: { done: i + 1, total: pending.length } });
        const run = reviewGame(pending[i]!, useSettings.getState().reviewDepth);
        stop = run.stop;
        await run.result.catch(() => null);
      }
      if (mine === token) { stop = null; set({ running: null }); }
    },
  };
});
