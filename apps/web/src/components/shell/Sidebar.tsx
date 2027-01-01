'use client';

import { Symbol, Wordmark } from '@roque/ui/brand';
import { Icon } from '@roque/ui/icons';
import { Bell, PanelLeftClose, PanelLeftOpen, Settings } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSyncExternalStore, type ReactNode } from 'react';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { useIdentity } from '@/stores/identity';
import { useSettings } from '@/stores/settings';
import { isCurrent, PRIMARY, SOCIAL } from './destinations';
import { openPalette } from './palette-store';

const utilIcon = { size: 19, strokeWidth: 1.75 } as const;

function Item({ href, label, children, current, badge }: { href: string; label: string; children: ReactNode; current: boolean; badge?: number }) {
  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      aria-label={label}
      data-tip={label}
      data-tip-side="right"
      className={cx(
        'side-item relative flex h-11 items-center gap-3.5 rounded-lg px-3 text-body transition-colors duration-100',
        current ? 'bg-raised font-semibold text-ink' : 'font-medium text-ink-2 hover:bg-raised/70 hover:text-ink',
      )}
    >
      <span className={cx('grid size-6 shrink-0 place-items-center', current ? 'text-emerald' : 'text-ink-3')}>{children}</span>
      <span className="side-label truncate">{label}</span>
      {badge ? <span className="tabular ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-emerald px-1.5 font-mono text-[11px] font-semibold text-emerald-ink">{badge > 9 ? '9+' : badge}</span> : null}
    </Link>
  );
}

export function Sidebar() {
  const t = useT();
  const shortcut = useSyncExternalStore(() => () => undefined, () => (/Mac|iP/.test(navigator.platform) ? '⌘K' : 'Ctrl K'), () => '');
  const pathname = usePathname();
  const path = pathname.replace(/^\/(fr|en)(?=\/|$)/, '') || '/';
  const sidebar = useSettings((s) => s.sidebar);
  const name = useSettings((s) => s.name);
  const avatar = useSettings((s) => s.avatar);
  const set = useSettings((s) => s.set);
  const me = useIdentity((s) => s.me);
  const unread = useIdentity((s) => s.unread);
  const collapsed = sidebar === 'collapsed';
  const playCurrent = isCurrent(path, '/play');
  const displayName = me && !me.guest ? me.name : name || t.tabs.you;

  return (
    <aside className="sidebar fixed inset-y-0 left-0 z-30 flex w-[var(--sidebar)] flex-col bg-surface max-[899px]:hidden">
      <div className="side-head flex h-16 items-center justify-between pl-5 pr-3">
        <Link href="/home" aria-label="ROQUE" className="flex items-center gap-2.5 rounded-md">
          <Symbol size={26} />
          <Wordmark height={14} className="side-label text-ink" />
        </Link>
        <button type="button" onClick={openPalette} aria-label={t.palette.hint} className="side-label flex h-7 items-center rounded-sm bg-raised px-2 font-mono text-[11px] text-ink-3 transition-colors duration-100 hover:bg-hover hover:text-ink-2">{shortcut}</button>
      </div>

      <div className="px-3 pb-4">
        <Link
          href="/play"
          aria-current={playCurrent ? 'page' : undefined}
          aria-label={t.tabs.play}
          data-tip={t.tabs.play}
          data-tip-side="right"
          className={cx(
            'side-item relative flex h-12 items-center justify-center gap-2.5 rounded-lg bg-emerald px-4 font-semibold text-emerald-ink transition-[background-color,transform] duration-100 hover:bg-emerald-hover active:scale-[0.98]',
            playCurrent && 'ring-2 ring-emerald ring-offset-2 ring-offset-surface',
          )}
        >
          <Symbol size={20} tone="mono" className="shrink-0" />
          <span className="side-label truncate">{t.tabs.play}</span>
        </Link>
      </div>

      <nav aria-label={t.nav.main} className="no-scrollbar flex flex-1 flex-col overflow-y-auto overflow-x-clip px-3 pb-4">
        <div className="grid gap-1">
          {PRIMARY.map(({ key, href, icon }) => (
            <Item key={key} href={href} label={key === 'training' ? t.tabs.training : t.nav[key]} current={isCurrent(path, href)}>
              <Icon name={icon} size={22} />
            </Item>
          ))}
        </div>

        {SOCIAL.length > 0 && (
          <div className="mt-6 grid gap-1">
            {SOCIAL.map(({ key, href, icon }) => (
              <Item key={key} href={href} label={t.nav[key]} current={isCurrent(path, href)}>
                <Icon name={icon} size={22} />
              </Item>
            ))}
          </div>
        )}

        <div className="mt-auto grid gap-1 pt-6">
          <button
            type="button"
            aria-label={collapsed ? t.nav.expand : t.nav.collapse}
            data-tip={collapsed ? t.nav.expand : t.nav.collapse}
            data-tip-side="right"
            onClick={() => set({ sidebar: collapsed ? 'expanded' : 'collapsed' })}
            className="side-item relative flex h-11 items-center gap-3.5 rounded-lg px-3 text-body font-medium text-ink-3 transition-colors duration-100 hover:bg-raised/70 hover:text-ink max-[1199px]:hidden"
          >
            <span className="grid size-6 shrink-0 place-items-center">{collapsed ? <PanelLeftOpen {...utilIcon} /> : <PanelLeftClose {...utilIcon} />}</span>
            <span className="side-label truncate">{t.nav.collapse}</span>
          </button>
          {features.online && <Item href="/notifications" label={t.nav.notifications} current={isCurrent(path, '/notifications')} badge={unread}><Bell {...utilIcon} /></Item>}
          <Item href="/settings" label={t.nav.settings} current={isCurrent(path, '/settings')}><Settings {...utilIcon} /></Item>
          <Item href="/profile" label={displayName} current={isCurrent(path, '/profile')}>
            <PlayerAvatar name={displayName} avatar={avatar} size={24} />
          </Item>
        </div>
      </nav>
    </aside>
  );
}
