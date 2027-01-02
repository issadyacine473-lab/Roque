'use client';

import { Symbol, Wordmark } from '@roque/ui/brand';
import { Icon } from '@roque/ui/icons';
import { Bell, MessageCircle, Search } from 'lucide-react';
import Link from 'next/link';
import { usePath } from '@/lib/usePath';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { useIdentity } from '@/stores/identity';
import { useSettings } from '@/stores/settings';
import { isCurrent, TABS } from './destinations';
import { openPalette } from './palette-store';

const button = 'relative grid size-11 place-items-center rounded-full text-ink-2 transition-colors duration-100 active:bg-hover active:text-ink';

export function TopBar() {
  const t = useT();
  const unread = useIdentity((s) => s.unread);
  const { name, avatar } = useSettings();
  const path = usePath();
  if (path === '/play/board' || path === '/play/online' || path === '/start') return null;
  return (
    <header className="topbar sticky top-0 z-30 pl-4 pr-2 pt-[env(safe-area-inset-top)] min-[900px]:hidden">
      <div className="flex h-14 items-center">
        <Link href="/home" aria-label="ROQUE" className="flex items-center gap-2.5 rounded-sm text-ink"><Symbol size={26} tone="mono" /><Wordmark height={14} /></Link>
        <span className="ml-auto flex items-center">
          <button type="button" onClick={openPalette} aria-label={t.palette.hint} className={button}><Search size={21} strokeWidth={1.9} /></button>
          {features.community ? (
            <>
              <Link href="/messages" aria-label={t.nav.messages} className={button}><MessageCircle size={21} strokeWidth={1.9} /></Link>
              <Link href="/notifications" aria-label={t.nav.notifications} className={button}><Bell size={21} strokeWidth={1.9} />{unread > 0 && <span className="absolute right-2.5 top-2.5 size-2 rounded-full border border-base bg-accent" />}</Link>
            </>
          ) : null}
          <Link href="/profile" aria-label={t.nav.profile} className={button}><PlayerAvatar name={name} avatar={avatar} size={30} /></Link>
        </span>
      </div>
    </header>
  );
}

/** Five places, one line. The knight stands for Play; the current place is simply the white one. */
export function TabBar() {
  const t = useT();
  const path = usePath(), at = TABS.findIndex(({ href }) => isCurrent(path, href));
  // A game takes the whole screen; the top of the page leads back.
  if (path === '/play/board' || path === '/play/online' || path === '/start') return null;
  return (
    <nav aria-label={t.nav.main} className="tabbar bar fixed inset-x-3 bottom-[calc(10px+env(safe-area-inset-bottom))] z-30 mx-auto max-w-lg rounded-[26px] p-1.5 shadow-pop min-[900px]:hidden">
      <div className="relative mx-auto grid h-[54px] grid-cols-5">
        {at >= 0 && <span aria-hidden="true" className="tile absolute inset-y-0 left-0 w-1/5 rounded-[20px] transition-transform duration-[260ms] ease-out" style={{ transform: `translateX(${at * 100}%)` }} />}
        {TABS.map(({ key, href, icon }) => {
          const current = isCurrent(path, href);
          return (
            <Link key={key} href={href} aria-current={current ? 'page' : undefined} className={cx('relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-[20px] text-[11px] leading-none transition-colors duration-100 focus-visible:outline-offset-[-3px]', current ? 'font-semibold text-ink' : 'font-medium text-ink-2 active:text-ink')}>
              {icon === 'knight' ? <Symbol size={25} tone="mono" /> : <Icon name={icon} size={23} />}
              <span className="max-w-full truncate">{t.nav[key]}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
