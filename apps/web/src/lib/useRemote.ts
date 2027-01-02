'use client';

import { useCallback, useEffect, useState } from 'react';
import { rpc } from './supabase';

/** Reads one function of the database. Undefined while loading, `failed` when it could not be reached. */
export function useRemote<T>(name: string | null, args: Record<string, unknown> = {}): { data: T | undefined; failed: boolean; reload: () => void; set: (change: (data: T) => T) => void } {
  const key = name && `${name} ${JSON.stringify(args)}`;
  const [state, setState] = useState<{ key: string | null; data: T | undefined; failed: boolean }>({ key: null, data: undefined, failed: false });
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!name) return;
    let current = true;
    rpc<T>(name, args).then((data) => current && setState({ key, data, failed: false })).catch(() => current && setState((s) => ({ key, data: s.key === key ? s.data : undefined, failed: true })));
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, turn]);
  const fresh = state.key === key;
  return { data: fresh ? state.data : undefined, failed: fresh && state.failed, reload: useCallback(() => setTurn((n) => n + 1), []), set: (change) => setState((s) => (s.data === undefined ? s : { ...s, data: change(s.data) })) };
}
