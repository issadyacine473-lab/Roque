'use client';

import { Symbol, Wordmark } from '@roque/ui/brand';
import { Bell, PanelLeftClose, PanelLeftOpen, Settings, UserRound } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSyncExternalStore, type ReactNode } from 'react';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { useSettings } from '@/stores/settings';
import { useIdentity } from '@/stores/identity';
import { openPalette } from './palette-store';
import { isCurrent, PRIMARY, SOCIAL } from './destinations';

const icon = { size: 17, strokeWidth: 1.6 } as const;

function Item({ href, label, children, current, badge }: { href: string; label: string; children: ReactNode; current: boolean; badge?: number }) {
  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      aria-label={label}
      data-tip={label}
      data-tip-side="right"
      className={cx('side-item relative flex h-8 items-center gap-3 rounded-md px-2.5 text-body transition-colors duration-100', current ? 'bg-raised text-ink' : 'text-ink-2 hover:bg-raised/70 hover:text-ink')}
    >
      <span className={cx('shrink-0', current ? 'text-ink' : 'text-ink-3')}>{children}</span>
      <span className="side-label truncate">{label}</span>
      {badge ? <span className="tabular ml-auto grid h-4 min-w-4 place-items-center rounded-full bg-emerald px-1 font-mono text-[10px] font-semibold text-emerald-ink">{badge > 9 ? '9+' : badge}</span> : null}
    </Link>
  );
}

export function Sidebar() {
  const t = useT();
  const shortcut = useSyncExternalStore(() => () => undefined, () => (/Mac|iP/.test(navigator.platform) ? '⌘K' : 'Ctrl K'), () => '');
  const pathname = usePathname();
  const path = pathname.replace(/^\/(fr|en)(?=\/|$)/, '') || '/';
  const sidebar = useSettings((s) => s.sidebar);
  const set = useSettings((s) => s.set);
  const me = useIdentity((s) => s.me);
  const unread = useIdentity((s) => s.unread);
  const collapsed = sidebar === 'collapsed';
  return (
    <aside className="sidebar fixed inset-y-0 left-0 z-30 flex w-[var(--sidebar)] flex-col border-r border-line bg-surface/60 max-[899px]:hidden">
      <div className="side-head flex h-16 items-center justify-between pl-[18px] pr-3">
        <Link href="/home" aria-label="ROQUE" className="flex items-center gap-2.5 rounded-md">
          <Symbol size={24} />
          <Wordmark height={13} className="side-label text-ink" />
        </Link>
        <button type="button" onClick={openPalette} aria-label={t.palette.hint} className="side-label flex h-6 items-center rounded-sm px-1.5 font-mono text-[11px] text-ink-3 transition-colors duration-100 hover:bg-raised hover:text-ink-2">{shortcut}</button>
      </div>
      <nav aria-label={t.nav.main} className="flex flex-1 flex-col overflow-y-auto overflow-x-clip px-2.5 pb-3 no-scrollbar">
        <div className="grid gap-0.5">
          {PRIMARY.map(({ key, href, icon: Icon }) => <Item key={key} href={href} label={t.nav[key]} current={isCurrent(path, href)}><Icon {...icon} /></Item>)}
        </div>
        {SOCIAL.length > 0 && (
          <div className="mt-6 grid gap-0.5">
            {SOCIAL.map(({ key, href, icon: Icon }) => <Item key={key} href={href} label={t.nav[key]} current={isCurrent(path, href)}><Icon {...icon} /></Item>)}
          </div>
        )}
        <div className="mt-auto grid gap-0.5 pt-6">
          <button type="button" aria-label={collapsed ? t.nav.expand : t.nav.collapse} data-tip={collapsed ? t.nav.expand : t.nav.collapse} data-tip-side="right" onClick={() => set({ sidebar: collapsed ? 'expanded' : 'collapsed' })} className="side-item relative flex h-8 items-center gap-3 rounded-md px-2.5 text-body text-ink-3 max-[1199px]:hidden transition-colors duration-100 hover:bg-raised/70 hover:text-ink">
            {collapsed ? <PanelLeftOpen {...icon} /> : <PanelLeftClose {...icon} />}
            <span className="side-label truncate">{t.nav.collapse}</span>
          </button>
          {features.online && <Item href="/notifications" label={t.nav.notifications} current={isCurrent(path, '/notifications')} badge={unread}><Bell {...icon} /></Item>}
          <Item href="/settings" label={t.nav.settings} current={isCurrent(path, '/settings')}><Settings {...icon} /></Item>
          <Item href="/profile" label={me && !me.guest ? me.name : t.nav.profile} current={isCurrent(path, '/profile')}><UserRound {...icon} /></Item>
        </div>
      </nav>
    </aside>
  );
}
