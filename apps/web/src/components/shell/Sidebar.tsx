'use client';

import { Symbol, Wordmark } from '@roque/ui/brand';
import { Icon } from '@roque/ui/icons';
import { Bell, MessageCircle, PanelLeftClose, PanelLeftOpen, Search, Settings } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSyncExternalStore, type ReactNode } from 'react';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { useSettings } from '@/stores/settings';
import { useIdentity } from '@/stores/identity';
import { openPalette } from './palette-store';
import { isCurrent, PRIMARY, SOCIAL, type Destination } from './destinations';

const line = { size: 20, strokeWidth: 1.8 } as const;
const row = 'side-item relative flex h-10 w-full items-center gap-3 rounded-md px-3 text-body transition-colors duration-100';
const idle = 'text-ink-2 hover:bg-raised hover:text-ink';

function Item({ href, label, children, current, badge }: { href: string; label: string; children: ReactNode; current: boolean; badge?: number }) {
  return (
    <Link href={href} aria-current={current ? 'page' : undefined} aria-label={label} data-tip={label} className={cx(row, current ? 'bg-raised font-semibold text-ink' : idle)}>
      <span className="shrink-0">{children}</span>
      <span className="side-label truncate">{label}</span>
      {badge ? <span className="tabular ml-auto grid h-5 min-w-5 place-items-center rounded-sm bg-emerald px-1.5 text-[11px] font-bold text-emerald-ink">{badge > 9 ? '9+' : badge}</span> : null}
    </Link>
  );
}

export function Sidebar() {
  const t = useT();
  const shortcut = useSyncExternalStore(() => () => undefined, () => (/Mac|iP/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'), () => '');
  const path = usePathname().replace(/^\/(fr|en)(?=\/|$)/, '') || '/';
  const { sidebar, set, name, avatar } = useSettings();
  const me = useIdentity((s) => s.me);
  const unread = useIdentity((s) => s.unread);
  const collapsed = sidebar === 'collapsed';
  const item = ({ key, href, icon }: Destination) => <Item key={key} href={href} label={t.nav[key]} current={isCurrent(path, href)}>{icon === 'knight' ? <Symbol size={21} tone="mono" /> : <Icon name={icon} size={20} />}</Item>;
  const you = (me && !me.guest ? me.name : name) || t.nav.profile;
  return (
    <aside className="sidebar fixed inset-y-0 left-0 z-30 flex w-[var(--sidebar)] flex-col border-r border-line bg-base max-[899px]:hidden">
      <div className="side-head flex h-[68px] shrink-0 items-center px-5">
        <Link href="/home" aria-label="ROQUE" className="flex items-center gap-3 rounded-sm text-ink"><Symbol size={28} tone="mono" /><Wordmark height={15} className="side-label text-ink" /></Link>
      </div>
      <nav aria-label={t.nav.main} className="flex flex-1 flex-col overflow-y-auto overflow-x-clip px-3 pb-4 no-scrollbar">
        <div className="grid gap-0.5">{PRIMARY.map(item)}</div>
        {SOCIAL.length > 0 && <div className="mt-3 border-t border-line pt-3 grid gap-0.5">{SOCIAL.map(item)}</div>}
        <div className="mt-auto grid gap-0.5 pt-6">
          <button type="button" onClick={openPalette} aria-label={t.palette.hint} data-tip={t.palette.hint} className={cx(row, idle)}><Search {...line} className="shrink-0" /><span className="side-label flex flex-1 items-center justify-between"><span>{t.common.search}</span><kbd className="font-sans text-meta text-ink-3">{shortcut}</kbd></span></button>
          {features.online && <Item href="/messages" label={t.nav.messages} current={isCurrent(path, '/messages')}><MessageCircle {...line} /></Item>}
          {features.online && <Item href="/notifications" label={t.nav.notifications} current={isCurrent(path, '/notifications')} badge={unread}><Bell {...line} /></Item>}
          <Item href="/settings" label={t.nav.settings} current={isCurrent(path, '/settings')}><Settings {...line} /></Item>
          <button type="button" aria-label={collapsed ? t.nav.expand : t.nav.collapse} data-tip={collapsed ? t.nav.expand : t.nav.collapse} onClick={() => set({ sidebar: collapsed ? 'expanded' : 'collapsed' })} className={cx(row, idle, 'max-[1199px]:hidden')}>
            {collapsed ? <PanelLeftOpen {...line} className="shrink-0" /> : <PanelLeftClose {...line} className="shrink-0" />}<span className="side-label truncate">{t.nav.collapse}</span>
          </button>
          <Link href="/profile" aria-label={you} data-tip={you} aria-current={isCurrent(path, '/profile') ? 'page' : undefined} className={cx(row, 'mt-2 h-12 px-1.5', isCurrent(path, '/profile') ? 'bg-raised' : 'hover:bg-raised')}><PlayerAvatar name={you} avatar={avatar} size={32} /><span className="side-label truncate font-semibold">{you}</span></Link>
        </div>
      </nav>
    </aside>
  );
}
