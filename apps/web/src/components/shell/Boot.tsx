'use client';

import { useEffect } from 'react';
import { applySettings, COMPACT_WIDTH, useSettings } from '@/stores/settings';

/** Restores settings and keeps <html> in step with them. Needed wherever a setting can be changed. */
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
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    return () => { stop(); compact.removeEventListener('change', refresh); scheme.removeEventListener('change', refresh); };
  }, []);
  return null;
}
