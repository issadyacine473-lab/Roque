'use client';

import { Symbol, Wordmark } from '@roque/ui/brand';
import { Icon } from '@roque/ui/icons';
import { Bell, MessageCircle, Search, Settings } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { useIdentity } from '@/stores/identity';
import { useSettings } from '@/stores/settings';
import { isCurrent, TABS } from './destinations';
import { openPalette } from './palette-store';

const usePath = () => usePathname().replace(/^\/(fr|en)(?=\/|$)/, '') || '/';
const button = 'relative grid size-11 place-items-center rounded-md text-ink-2 transition-colors duration-100 active:bg-hover active:text-ink';

export function TopBar() {
  const t = useT();
  const unread = useIdentity((s) => s.unread);
  const { name, avatar } = useSettings();
  const path = usePath();
  if (path === '/play/board' || path.startsWith('/game/')) return null;
  return (
    <header className="topbar sticky top-0 z-30 border-b border-line bg-base pl-4 pr-2 pt-[env(safe-area-inset-top)] min-[900px]:hidden">
      <div className="flex h-14 items-center">
        <Link href="/home" aria-label="ROQUE" className="flex items-center gap-2.5 rounded-sm text-ink"><Symbol size={26} tone="mono" /><Wordmark height={14} /></Link>
        <span className="ml-auto flex items-center">
          <button type="button" onClick={openPalette} aria-label={t.palette.hint} className={button}><Search size={21} strokeWidth={1.9} /></button>
          {features.online ? (
            <>
              <Link href="/messages" aria-label={t.nav.messages} className={button}><MessageCircle size={21} strokeWidth={1.9} /></Link>
              <Link href="/notifications" aria-label={t.nav.notifications} className={button}><Bell size={21} strokeWidth={1.9} />{unread > 0 && <span className="absolute right-2.5 top-2.5 size-2 rounded-full border border-base bg-emerald" />}</Link>
            </>
          ) : <Link href="/settings" aria-label={t.nav.settings} className={button}><Settings size={21} strokeWidth={1.9} /></Link>}
          <Link href="/profile" aria-label={t.nav.profile} className={button}><PlayerAvatar name={name} avatar={avatar} size={30} /></Link>
        </span>
      </div>
    </header>
  );
}

/** Five places, one line. The knight stands for Play; the current place is simply the white one. */
export function TabBar() {
  const t = useT();
  const path = usePath();
  // A game takes the whole screen; the top of the page leads back.
  if (path === '/play/board' || path.startsWith('/game/')) return null;
  return (
    <nav aria-label={t.nav.main} className="tabbar fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bar pb-[env(safe-area-inset-bottom)] min-[900px]:hidden">
      <div className="mx-auto grid h-[60px] max-w-lg grid-cols-5">
        {TABS.map(({ key, href, icon }) => {
          const current = isCurrent(path, href);
          return (
            <Link key={key} href={href} aria-current={current ? 'page' : undefined} className={cx('relative flex min-w-0 flex-col items-center justify-center gap-1 text-[11px] leading-none transition-colors duration-100 focus-visible:outline-offset-[-3px]', current ? 'font-semibold text-ink' : 'font-medium text-ink-3 active:text-ink')}>
              {current && <span aria-hidden="true" className="absolute inset-x-[30%] top-0 h-0.5 bg-ink" />}
              {icon === 'knight' ? <Symbol size={25} tone="mono" /> : <Icon name={icon} size={23} />}
              <span className="max-w-full truncate">{t.nav[key]}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
