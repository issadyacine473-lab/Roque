'use client';

import { useEffect, useState } from 'react';
import { onStorageChange } from './storage';

/** Reads from IndexedDB and follows later writes. `undefined` while loading. */
export function useStored<T>(read: () => Promise<T>, key = ''): T | undefined {
  const [value, setValue] = useState<T>();
  useEffect(() => {
    let live = true;
    const run = () => void read().then((next) => live && setValue(next)).catch(() => undefined);
    run();
    const stop = onStorageChange(run);
    return () => { live = false; stop(); };
    // `key` stands for everything `read` depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return value;
}
