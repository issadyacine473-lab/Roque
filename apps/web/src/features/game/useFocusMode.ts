'use client';

import { useCallback, useEffect, useState } from 'react';

/** Hides navigation so that only the game remains; restored on leaving the page. */
export function useFocusMode(): [boolean, () => void] {
  const [on, setOn] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.focus = on ? 'on' : 'off';
    return () => { document.documentElement.dataset.focus = 'off'; };
  }, [on]);
  return [on, useCallback(() => setOn((v) => !v), [])];
}

export function toggleFullscreen(): void {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.().catch(() => undefined);
}
