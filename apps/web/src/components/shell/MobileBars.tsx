'use client';

import { Symbol } from '@roque/ui/brand';
import { Icon, type IconName } from '@roque/ui/icons';
import { Bell, MessageCircle, Search, Settings } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { progress } from '@/lib/training';
import { useStored } from '@/lib/useStored';
import { useIdentity } from '@/stores/identity';
import { useSettings } from '@/stores/settings';
import { isCurrent } from './destinations';
import { openPalette } from './palette-store';

const usePath = () => usePathname().replace(/^\/(fr|en)(?=\/|$)/, '') || '/';
const round = 'relative grid size-11 place-items-center rounded-full text-ink transition-colors duration-100 active:bg-hover';
const Dot = () => <span className="absolute right-2 top-2 size-2.5 rounded-full border-2 border-base bg-emerald" />;

/** Days in a row and puzzles solved. Nothing is shown before there is something to show. */
export function Counters({ className }: { className?: string }) {
  const t = useT();
  const stats = useStored(async () => { const p = await progress(); return { streak: p.streak, solved: new Set(p.attempts.filter((a) => a.solved && (a.kind === 'tactic' || a.kind === 'rush')).map((a) => a.ref)).size }; });
  if (!stats || (!stats.streak && !stats.solved)) return null;
  return (
    <span className={cx('tabular flex items-center gap-3 text-body font-semibold', className)}>
      {stats.streak > 0 && <span className="flex items-center gap-1" title={t.hub.streakLabel(stats.streak)}><Icon name="flame" size={20} className="text-emerald" /><span aria-hidden="true">{stats.streak}</span><span className="sr-only">{t.hub.streakLabel(stats.streak)}</span></span>}
      {stats.solved > 0 && <span className="flex items-center gap-1" title={t.training.solvedCount(stats.solved)}><Icon name="puzzle" size={20} className="text-emerald" /><span aria-hidden="true">{stats.solved}</span><span className="sr-only">{t.training.solvedCount(stats.solved)}</span></span>}
    </span>
  );
}

export function TopBar() {
  const t = useT();
  const unread = useIdentity((s) => s.unread);
  if (usePath() === '/play') return null;
  return (
    <header className="topbar sticky top-0 z-30 bg-base pl-4 pr-2 pt-[env(safe-area-inset-top)] min-[900px]:hidden">
      <div className="flex h-14 items-center gap-4">
        <Link href="/home" aria-label="ROQUE" className="rounded-md"><Symbol size={30} /></Link>
        <Counters />
        <span className="ml-auto flex">
          <button type="button" onClick={openPalette} aria-label={t.palette.hint} className={round}><Search size={22} strokeWidth={1.9} /></button>
          {features.online ? (
            <>
              <Link href="/messages" aria-label={t.nav.messages} className={round}><MessageCircle size={22} strokeWidth={1.9} /></Link>
              <Link href="/notifications" aria-label={t.nav.notifications} className={round}><Bell size={22} strokeWidth={1.9} />{unread > 0 && <Dot />}</Link>
            </>
          ) : <Link href="/settings" aria-label={t.nav.settings} className={round}><Settings size={22} strokeWidth={1.9} /></Link>}
        </span>
      </div>
    </header>
  );
}

const LEFT: { key: 'home' | 'feed' | 'training'; href: string; icon: IconName }[] = [{ key: 'home', href: '/home', icon: 'home' }, features.online ? { key: 'feed', href: '/feed', icon: 'feed' } : { key: 'training', href: '/training', icon: 'training' }];
const RIGHT: { key: 'community' | 'analysis'; href: string; icon: IconName } = features.online ? { key: 'community', href: '/community', icon: 'community' } : { key: 'analysis', href: '/analysis', icon: 'analysis' };

/** Four places and, in the middle, the one thing people come for. */
export function TabBar() {
  const t = useT();
  const path = usePath();
  const me = useIdentity((s) => s.me);
  const { name, avatar } = useSettings();
  const tab = (key: 'home' | 'feed' | 'training' | 'community' | 'analysis' | 'you', href: string, glyph: React.ReactNode) => {
    const current = isCurrent(path, href);
    return (
      <Link key={key} href={href} aria-current={current ? 'page' : undefined} className={cx('flex h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-full text-[11px] font-medium leading-none transition-colors duration-100', current ? 'text-ink' : 'text-ink-3 active:text-ink')}>
        {glyph}<span className="max-w-full truncate">{t.tabs[key]}</span>
      </Link>
    );
  };
  // Choosing a game, then playing it, takes the whole screen; the top of the page leads back.
  if (path === '/play' || path === '/play/board' || path.startsWith('/game/')) return null;
  return (
    <nav aria-label={t.nav.main} className="tabbar pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[calc(10px+env(safe-area-inset-bottom))] min-[900px]:hidden">
      <div className="pointer-events-auto mx-auto grid max-w-md grid-cols-[1fr_1fr_76px_1fr_1fr] items-center rounded-full bg-bar px-2 shadow-bar">
        {LEFT.map(({ key, href, icon }) => tab(key, href, <Icon name={icon} size={24} />))}
        <Link href="/play" aria-current={isCurrent(path, '/play') ? 'page' : undefined} className="-my-2 grid h-[72px] w-[72px] content-center justify-items-center gap-1 justify-self-center rounded-[24px] bg-emerald text-emerald-ink transition-transform duration-100 active:scale-95">
          <Symbol size={34} tone="mono" /><span className="text-[12px] font-bold leading-none">{t.tabs.play}</span>
        </Link>
        {tab(RIGHT.key, RIGHT.href, <Icon name={RIGHT.icon} size={24} />)}
        {tab('you', '/profile', <PlayerAvatar name={me?.name ?? name} avatar={avatar} size={24} className={cx('rounded-full outline-2 outline-offset-1', isCurrent(path, '/profile') ? 'outline-ink' : 'outline-transparent')} />)}
      </div>
    </nav>
  );
}
