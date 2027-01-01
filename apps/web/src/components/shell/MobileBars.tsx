'use client';

import { Logo, Symbol } from '@roque/ui/brand';
import { Icon, type IconName } from '@roque/ui/icons';
import { Bell, Search, Settings } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconButton } from '@/components/ui/Button';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { useIdentity } from '@/stores/identity';
import { useSettings } from '@/stores/settings';
import { isCurrent } from './destinations';
import { openPalette } from './palette-store';

type SideTab = { key: 'home' | 'training' | 'analysis'; href: string; icon: IconName };
const LEFT: SideTab[] = [
  { key: 'home', href: '/home', icon: 'home' },
  { key: 'training', href: '/training', icon: 'training' },
];
const RIGHT: SideTab[] = [
  { key: 'analysis', href: '/analysis', icon: 'analysis' },
];

/** Mobile header: brand mark and direct utility actions, no glassmorphism. */
export function TopBar() {
  const t = useT();
  const unread = useIdentity((s) => s.unread);
  return (
    <header className="topbar sticky top-0 z-30 flex items-center justify-between bg-base pl-4 pr-2 pt-[env(safe-area-inset-top)] min-[900px]:hidden" style={{ height: 'calc(52px + env(safe-area-inset-top))' }}>
      <Link href="/home" aria-label="ROQUE" className="rounded-md py-1"><Logo height={22} /></Link>
      <div className="flex items-center gap-0.5">
        <IconButton label={t.palette.hint} side="bottom" className="size-11" onClick={openPalette}>
          <Search size={19} strokeWidth={1.75} />
        </IconButton>
        {features.online && (
          <Link href="/notifications" aria-label={unread ? `${t.nav.notifications} (${unread})` : t.nav.notifications} className="relative inline-flex size-11 items-center justify-center rounded-md text-ink-2 transition-colors duration-100 hover:bg-hover hover:text-ink">
            <Bell size={19} strokeWidth={1.75} />
            {unread > 0 && <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-emerald" />}
          </Link>
        )}
        <Link href="/settings" aria-label={t.nav.settings} className="inline-flex size-11 items-center justify-center rounded-md text-ink-2 transition-colors duration-100 hover:bg-hover hover:text-ink">
          <Settings size={19} strokeWidth={1.75} />
        </Link>
      </div>
    </header>
  );
}

/** Floating rounded pill navigation with a prominent central Play action. */
export function TabBar() {
  const t = useT();
  const path = usePathname().replace(/^\/(fr|en)(?=\/|$)/, '') || '/';
  const me = useIdentity((s) => s.me);
  const name = useSettings((s) => s.name);
  const avatar = useSettings((s) => s.avatar);
  const playActive = isCurrent(path, '/play');
  const profileActive = isCurrent(path, '/profile');
  const displayName = me && !me.guest ? me.name : name || t.you.anonymous;

  const renderTab = ({ key, href, icon }: SideTab) => {
    const current = isCurrent(path, href);
    return (
      <Link key={key} href={href} aria-current={current ? 'page' : undefined} className={cx('flex h-12 flex-col items-center justify-center gap-1 rounded-full text-[11px] font-medium leading-none transition-colors duration-100', current ? 'text-ink' : 'text-ink-3 active:text-ink')}>
        <Icon name={icon} size={22} className={current ? 'text-emerald' : undefined} />
        <span className="truncate">{t.tabs[key]}</span>
      </Link>
    );
  };

  return (
    <div className="tabbar pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[calc(12px+env(safe-area-inset-bottom))] min-[900px]:hidden">
      <nav aria-label={t.nav.main} className="pointer-events-auto grid h-16 w-full max-w-[400px] grid-cols-5 items-center rounded-full bg-bar px-2 shadow-bar">
        {LEFT.map(renderTab)}
        <div className="flex justify-center">
          <Link
            href="/play"
            aria-label={t.tabs.play}
            aria-current={playActive ? 'page' : undefined}
            className={cx(
              '-mt-5 grid size-14 place-items-center rounded-full bg-emerald text-emerald-ink ring-4 ring-base transition-transform duration-100 hover:bg-emerald-hover active:scale-95',
              playActive && 'ring-emerald-soft',
            )}
          >
            <Symbol size={26} tone="mono" />
          </Link>
        </div>
        {RIGHT.map(renderTab)}
        <Link href="/profile" aria-current={profileActive ? 'page' : undefined} className={cx('flex h-12 flex-col items-center justify-center gap-1 rounded-full text-[11px] font-medium leading-none transition-colors duration-100', profileActive ? 'text-ink' : 'text-ink-3 active:text-ink')}>
          <span className={cx('rounded-full', profileActive && 'ring-2 ring-emerald ring-offset-1 ring-offset-bar')}>
            <PlayerAvatar name={displayName} avatar={avatar} size={22} />
          </span>
          <span className="truncate">{t.tabs.you}</span>
        </Link>
      </nav>
    </div>
  );
}
