'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useT } from '@/i18n';
import { features } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import { usePath } from '@/lib/usePath';
import { connect, hasGuest, online, reconnect, useOnline } from '@/stores/online';
import { useSettings } from '@/stores/settings';
import { keepOnline } from './keep';

/** Leads to the board when a game is ready, and files finished games, wherever the person is. */
export function OnlineBridge() {
  const t = useT(), router = useRouter(), path = usePath();
  const goTo = useOnline((s) => s.goTo), games = useOnline((s) => s.games), running = useOnline((s) => s.activeGames[0]);
  const name = useSettings((s) => s.name);
  // Someone who has played online may have left a game running.
  useEffect(() => { if (hasGuest()) connect(); }, []);
  useEffect(() => {
    if (!features.accounts) return;
    const ready = supabase();
    if (!ready) return;
    let stop: (() => void) | undefined;
    void ready.then((client) => {
      const { data } = client.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') reconnect();
      });
      stop = () => data.subscription.unsubscribe();
    });
    return () => stop?.();
  }, []);
  useEffect(() => { if (!goTo) return; online.arrive(); router.push(`/play/online?id=${goTo}`); }, [goTo, router]);
  useEffect(() => { for (const { view } of Object.values(games)) void keepOnline(t, name || t.common.you, view).catch(() => undefined); }, [games, name, t]);
  if (!running || path === '/play/online') return null;
  return (
    <button type="button" onClick={() => router.push(`/play/online?id=${running}`)} className="fixed inset-x-4 top-[calc(64px+env(safe-area-inset-top))] z-40 mx-auto flex h-12 max-w-sm items-center justify-between rounded-full bg-brand px-5 font-semibold text-brand-ink shadow-pop min-[900px]:bottom-6 min-[900px]:left-auto min-[900px]:right-6 min-[900px]:top-auto min-[900px]:mx-0 min-[900px]:w-80">
      <span>{t.online.running}</span><span>{t.online.back}</span>
    </button>
  );
}
