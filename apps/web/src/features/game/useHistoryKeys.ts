'use client';

import { useEffect } from 'react';

const typing = (target: EventTarget | null) => target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** Left/right walk the game, up/down jump to its ends, F flips. Ignored while typing or in a dialog. */
export function useHistoryKeys({ ply, last, go, flip, extra }: { ply: number; last: number; go: (ply: number) => void; flip?: () => void; extra?: Record<string, () => void> }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (typing(event.target) || event.metaKey || event.ctrlKey || event.altKey || document.querySelector('dialog[open]')) return;
      const actions: Record<string, (() => void) | undefined> = {
        ArrowLeft: () => go(Math.max(0, ply - 1)), ArrowRight: () => go(Math.min(last, ply + 1)), ArrowUp: () => go(0), ArrowDown: () => go(last), f: flip, ...extra,
      };
      const action = actions[event.key];
      if (!action) return;
      event.preventDefault();
      action();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [ply, last, go, flip, extra]);
}
