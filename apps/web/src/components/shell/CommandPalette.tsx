'use client';

import { PERSONA_ORDER, PERSONAS } from '@roque/chess-engine';
import { THEME_IDS } from '@roque/ui/themes';
import { Bell, Bot, CalendarDays, Crosshair, FileInput, Globe, LayoutGrid, Plus, Settings, SquarePen, UserRound, Users, type LucideIcon } from 'lucide-react';
import { Symbol } from '@roque/ui/brand';
import { Icon, type IconName } from '@roque/ui/icons';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useT } from '@/i18n';
import { LOCALE_COOKIE } from '@/i18n/config';
import { cx } from '@/lib/cx';
import { features } from '@/lib/env';
import { hasAccount } from '@/lib/supabase';
import { useSettings } from '@/stores/settings';
import { PRIMARY, SOCIAL } from './destinations';
import { library, type Entry } from './palette-more';
import { closePalette, openPalette, usePalette } from './palette-store';

interface Command { id: string; group: string; label: string; icon: LucideIcon | IconName | 'knight'; run: () => void; words?: string }

const fold = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export function switchLocale(locale: 'fr' | 'en') {
  document.cookie = `${LOCALE_COOKIE}=${locale};path=/;max-age=31536000;samesite=lax`;
  location.reload();
}

export function CommandPalette() {
  const open = usePalette((s) => s.open);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); (usePalette.getState().open ? closePalette : openPalette)(); }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);
  const t = useT();
  return (
    <dialog ref={dialog} aria-label={t.palette.hint} onClose={closePalette} onPointerDown={(e) => { if (e.target === e.currentTarget) closePalette(); }} className="pop mt-[14vh] w-[calc(100vw-24px)] max-w-lg overflow-hidden rounded-xl bg-deep shadow-pop">
      {open ? <PaletteBody /> : null}
    </dialog>
  );
}

function PaletteBody() {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const set = useSettings((s) => s.set);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState<Entry[] | null>(null);
  const asked = query.trim().length > 1;
  useEffect(() => { if (asked && !more) void library(locale).then(setMore, () => setMore([])); }, [asked, more, locale]);

  const commands = useMemo<Command[]>(() => {
    const go = (href: string) => () => router.push(href);
    return [
      { id: 'new', group: t.palette.actions, label: t.palette.newGame, icon: Plus, run: go('/play') },
      { id: 'cpu', group: t.palette.actions, label: t.palette.computer, icon: Bot, run: go('/play/computer') },
      { id: 'local', group: t.palette.actions, label: t.palette.local, icon: Users, run: go('/play/local') },
      { id: 'daily', group: t.palette.actions, label: t.palette.daily, icon: CalendarDays, run: go('/training/daily') },
      { id: 'tactics', group: t.palette.actions, label: t.palette.tactics, icon: Crosshair, run: go('/training/tactics') },
      { id: 'editor', group: t.palette.actions, label: t.palette.editor, icon: SquarePen, run: go('/analysis/editor'), words: 'fen' },
      { id: 'pgn', group: t.palette.actions, label: t.palette.importPgn, icon: FileInput, run: go('/analysis?import=1'), words: 'fen' },
      ...[...PRIMARY, ...SOCIAL].map(({ key, href, icon }) => ({ id: href, group: t.palette.pages, label: t.nav[key], icon, run: go(href) })),
      { id: '/profile', group: t.palette.pages, label: t.nav.profile, icon: 'profile', run: go('/profile'), words: 'dna' },
      { id: '/settings', group: t.palette.pages, label: t.nav.settings, icon: Settings, run: go('/settings') },
      ...(features.online ? [{ id: '/notifications', group: t.palette.pages, label: t.nav.notifications, icon: Bell, run: go('/notifications') }, { id: '/account', group: t.palette.pages, label: t.account.title, icon: UserRound, run: go(hasAccount() ? '/settings' : '/account'), words: t.account.signIn }, { id: 'friend', group: t.palette.actions, label: t.arenaPlay.friend, icon: Users, run: go('/play/friend') }] : []),
      { id: '/profile/dna', group: t.palette.pages, label: t.dna.title, icon: 'target', run: go('/profile/dna') },
      { id: '/profile/games', group: t.palette.pages, label: t.you.historyAll, icon: 'retry', run: go('/profile/games') },
      { id: '/training/rush', group: t.palette.pages, label: t.training.rush, icon: 'blitz', run: go('/training/rush') },
      { id: '/training/review', group: t.palette.pages, label: t.training.review, icon: 'retry', run: go('/training/review') },
      ...PERSONA_ORDER.map((id) => ({ id: `foe-${id}`, group: t.rivals.title, label: `${t.rivals.defy} ${PERSONAS[id].name}`, icon: 'knight' as const, run: go(`/play/computer?opponent=${id}`), words: t.personas[id].style })),
      ...THEME_IDS.map((id) => ({ id: `theme-${id}`, group: t.settings.theme, label: t.palette.theme(t.themes[id]), icon: LayoutGrid, run: () => set({ theme: id }) })),
      { id: 'locale', group: t.palette.actions, label: t.palette.language, icon: Globe, run: () => switchLocale(locale === 'fr' ? 'en' : 'fr') },
    ];
  }, [t, router, set, locale]);

  const shown = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    if (!words.length) return commands.filter((c) => !/^(theme|foe)-/.test(c.id));
    const has = (c: { label: string; words?: string }) => { const text = fold(`${c.label} ${c.words ?? ''}`); return words.every((w) => text.includes(w)); };
    const left = { openings: 8, lessons: 5, endgames: 5, history: 5 }, groups = { openings: t.nav.openings, lessons: t.training.learn, endgames: t.training.endgames, history: t.training.history }, icons = { openings: 'openings', lessons: 'learn', endgames: 'target', history: 'classical' } as const;
    const found: Command[] = [];
    for (const e of more ?? []) if (left[e.kind] > 0 && has(e)) { left[e.kind]--; found.push({ id: e.id, group: groups[e.kind], label: e.label, icon: icons[e.kind], run: () => router.push(e.href) }); }
    return [...commands.filter(has), ...found];
  }, [commands, query, more, t, router]);

  const pick = (command: Command | undefined) => { if (!command) return; closePalette(); command.run(); };
  const groups = [...new Set(shown.map((c) => c.group))];
  const ordered = groups.flatMap((g) => shown.filter((c) => c.group === g));
  const active = Math.min(index, ordered.length - 1);

  useEffect(() => { list.current?.querySelector('[data-active=true]')?.scrollIntoView({ block: 'nearest' }); }, [active]);

  return (
    <>
      <input
        autoFocus
        role="combobox"
        aria-expanded="true"
        aria-controls="palette-list"
        aria-activedescendant={ordered[active] ? `cmd-${ordered[active].id}` : undefined}
        aria-label={t.palette.placeholder}
        placeholder={t.palette.placeholder}
        value={query}
        onChange={(e) => { setQuery(e.target.value); setIndex(0); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setIndex((active + (e.key === 'ArrowDown' ? 1 : -1) + ordered.length) % Math.max(1, ordered.length)); }
          if (e.key === 'Enter') { e.preventDefault(); pick(ordered[active]); }
        }}
        className="h-14 w-full border-b border-line bg-transparent px-4 text-body outline-none placeholder:text-ink-3"
      />
      <div ref={list} id="palette-list" role="listbox" aria-label={t.palette.hint} className="scroll-slim max-h-[46vh] overflow-y-auto p-1.5">
        {ordered.length === 0 && (more || !asked) && <p className="px-2.5 py-6 text-center text-small text-ink-3">{t.palette.empty}</p>}
        {groups.map((group) => (
          <div key={group} role="group" aria-label={group}>
            <p className="px-2.5 pb-1 pt-2.5 text-meta text-ink-3">{group}</p>
            {ordered.filter((c) => c.group === group).map((command) => {
              const i = ordered.indexOf(command);
              return (
                <div key={command.id} id={`cmd-${command.id}`} role="option" aria-selected={i === active} data-active={i === active} onPointerMove={() => setIndex(i)} onClick={() => pick(command)} className={cx('flex h-11 cursor-pointer items-center gap-3 rounded-md px-3 text-body', i === active ? 'bg-raised text-ink' : 'text-ink-2')}>
                  {command.icon === 'knight' ? <Symbol size={19} tone="mono" className="text-ink-3" /> : typeof command.icon === 'string' ? <Icon name={command.icon} size={19} className="text-ink-3" /> : <command.icon size={20} className="text-ink-3" />}
                  <span className="truncate">{command.label}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
}
