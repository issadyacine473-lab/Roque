'use client';

import { useEffect } from 'react';
import { applySettings, COMPACT_WIDTH, useSettings } from '@/stores/settings';

/** Restores settings, keeps <html> in step with them, and remembers that this browser knows its way in. */
export function Boot() {
  useEffect(() => {
    const stop = useSettings.subscribe(applySettings);
    void useSettings.persist.rehydrate();
    const refresh = () => applySettings(useSettings.getState());
    refresh();
    const compact = matchMedia(`(width < ${COMPACT_WIDTH}px)`);
    compact.addEventListener('change', refresh);
    const scheme = matchMedia('(prefers-color-scheme: light)');
    scheme.addEventListener('change', refresh);
    document.cookie = 'roque_home=1;path=/;max-age=31536000;samesite=lax';
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    return () => { stop(); compact.removeEventListener('change', refresh); scheme.removeEventListener('change', refresh); };
  }, []);
  return null;
}
