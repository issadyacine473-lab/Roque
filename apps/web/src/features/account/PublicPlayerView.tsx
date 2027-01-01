'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Heading } from '@/components/ui/Card';
import { Lost } from '@/components/ui/Lost';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { useLocale, useT } from '@/i18n';
import { loadPublicPlayer, type PublicPlayer } from '@/lib/account';
import { features } from '@/lib/env';
import type { BannerId } from '@/stores/settings';

export function PublicPlayerView() {
  const t = useT(), locale = useLocale();
  const handle = useSearchParams().get('handle') ?? '';
  const [player, setPlayer] = useState<PublicPlayer | null | undefined>(undefined);

  useEffect(() => {
    if (!features.accounts || !handle) { setPlayer(null); return; }
    let live = true;
    void loadPublicPlayer(handle).then((found) => { if (live) setPlayer(found); });
    return () => { live = false; };
  }, [handle]);

  if (player === undefined) return <div className="mx-auto max-w-[1180px] px-4 py-12 min-[900px]:px-10"><div className="skeleton h-64 rounded-xl" aria-busy="true" /></div>;
  if (!player) return <Lost title={t.account.publicNotFound} />;

  const { profile, ratings } = player;
  const shown = profile.displayName || profile.handle;
  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-12 min-[900px]:px-10 min-[900px]:pt-6">
      <Banner id={(profile.banner as BannerId) || 'cut'} className="mt-2 h-60 rounded-xl min-[900px]:mt-0 min-[900px]:h-72">
        <div className="flex h-full items-end gap-4 p-4 min-[700px]:p-7 min-[900px]:gap-6">
          <PlayerAvatar name={shown} avatar={profile.avatar} size={96} className="rounded-[16px]" />
          <div className="min-w-0 pb-1">
            <h1 className="headline line-clamp-2 break-words text-[2rem] min-[900px]:text-[3.5rem]">{shown}</h1>
            <p className="mt-1 text-small text-ink-2">@{profile.handle}{profile.createdAt ? ` · ${t.me.since(new Date(profile.createdAt).toLocaleDateString(locale, { month: 'long', year: 'numeric' }))}` : ''}</p>
          </div>
        </div>
      </Banner>
      {ratings.length > 0 && (
        <section className="mt-9 max-w-xl">
          <Heading>{t.account.ratingsOfficial}</Heading>
          <dl className="sheet">{ratings.map((r) => (
            <div key={r.category} className="flex min-h-14 items-center justify-between gap-4">
              <dt className="text-ink-2">{t.time[r.category] ?? r.category}</dt>
              <dd className="figure text-[1.5rem]">{Math.round(r.rating)}{r.deviation > 110 ? '?' : ''}</dd>
            </div>
          ))}</dl>
        </section>
      )}
    </div>
  );
}
