'use client';

import { Logo } from '@roque/ui/brand';
import { Bell, Crosshair, House, Menu as MenuIcon, Search, Settings, Swords, UserRound } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useT } from '@/i18n';
import { Menu } from '@/components/ui/Menu';
import { IconButton } from '@/components/ui/Button';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { useIdentity } from '@/stores/identity';
import { isCurrent, PRIMARY, SOCIAL } from './destinations';

const TABS = [
  { key: 'home', href: '/home', icon: House }, { key: 'play', href: '/play', icon: Swords }, { key: 'training', href: '/training', icon: Crosshair },
  { key: 'analysis', href: '/analysis', icon: Search }, { key: 'profile', href: '/profile', icon: UserRound },
] as const;

/** Everything outside the five tabs is one tap away in this menu. */
export function TopBar() {
  const t = useT();
  const router = useRouter();
  const unread = useIdentity((s) => s.unread);
  const extra = [...PRIMARY.filter((d) => d.key === 'openings'), ...SOCIAL];
  return (
    <header className="topbar sticky top-0 z-30 flex h-12 items-center justify-between bg-base/92 pl-4 pr-2 pt-[env(safe-area-inset-top)] backdrop-blur-sm min-[900px]:hidden" style={{ height: 'calc(48px + env(safe-area-inset-top))' }}>
      <Link href="/home" aria-label="ROQUE"><Logo height={22} /></Link>
      <Menu
        label={t.common.more}
        trigger={(props) => (
          <IconButton label={t.common.more} side="bottom" className="size-11" {...props}>
            <MenuIcon size={19} strokeWidth={1.6} />
            {unread > 0 && <span className="absolute right-2.5 top-2.5 size-1.5 rounded-full bg-emerald" />}
          </IconButton>
        )}
        items={[
          ...extra.map(({ key, href, icon: Icon }) => ({ label: t.nav[key], icon: <Icon size={16} strokeWidth={1.6} />, onSelect: () => router.push(href) })),
          ...(features.online ? [{ label: unread ? `${t.nav.notifications} (${unread})` : t.nav.notifications, icon: <Bell size={16} strokeWidth={1.6} />, onSelect: () => router.push('/notifications'), separated: true }] : []),
          { label: t.nav.settings, icon: <Settings size={16} strokeWidth={1.6} />, onSelect: () => router.push('/settings'), separated: !features.online },
        ]}
      />
    </header>
  );
}

export function TabBar() {
  const t = useT();
  const path = usePathname().replace(/^\/(fr|en)(?=\/|$)/, '') || '/';
  return (
    <nav aria-label={t.nav.main} className="tabbar fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-base pb-[env(safe-area-inset-bottom)] min-[900px]:hidden">
      {TABS.map(({ key, href, icon: Icon }) => {
        const current = isCurrent(path, href);
        return (
          <Link key={key} href={href} aria-current={current ? 'page' : undefined} className={cx('flex h-14 flex-col items-center justify-center gap-1 text-[11px] leading-none transition-colors duration-100 active:text-ink', current ? 'text-ink' : 'text-ink-3')}>
            <Icon size={20} strokeWidth={current ? 2 : 1.6} />
            {t.nav[key]}
          </Link>
        );
      })}
    </nav>
  );
}
