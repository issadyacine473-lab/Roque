'use client';

import { PieceGlyph } from '@roque/ui/pieces';
import { PALETTE_BOARDS, PIECE_COLOR_IDS, pieceVars, THEME_IDS, THEMES, themeVars } from '@roque/ui/themes';
import type { CSSProperties } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { Switch } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { useSettings } from '@/stores/settings';

/** One colour for your pieces, shown on the squares you play on. */
export function PieceColors({ className }: { className?: string }) {
  const t = useT().settings;
  const { theme, palette, tones, pieces, set } = useSettings();
  const board = theme === 'original' ? PALETTE_BOARDS[palette] : THEMES[theme];
  return (
    <div role="radiogroup" aria-label={t.tones} className={cx('grid grid-cols-3 gap-x-3 gap-y-4', className)}>
      {(['board', ...PIECE_COLOR_IDS] as const).map((id) => (
        <label key={id} className="group relative grid gap-2 rounded-md text-center text-small has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-ink" style={(id === 'board' ? themeVars(board) : { ...themeVars(board), ...pieceVars(id) }) as CSSProperties}>
          <input type="radio" name="piece-colour" className="absolute inset-0 z-10 cursor-pointer opacity-0" checked={tones === id} onChange={() => set({ tones: id })} aria-label={t.toneNames[id]} />
          <span className={cx('grid grid-cols-2 overflow-hidden rounded-md outline-2 outline-offset-2 transition-[outline-color] duration-150', tones === id ? 'outline-ink' : 'outline-transparent group-hover:outline-line-strong')}>
            {(['n', 'q'] as const).map((type, i) => <span key={type} className="aspect-square p-[5%]" style={{ background: i ? 'var(--sq-dark)' : 'var(--sq-light)' }}><PieceGlyph color="b" type={type} look={pieces} /></span>)}
          </span>
          <span className={cx('truncate', tones === id ? 'font-semibold' : 'text-ink-2')}>{t.toneNames[id]}</span>
        </label>
      ))}
    </div>
  );
}

export function ThemeSwatches({ size = 44 }: { size?: number }) {
  const t = useT();
  const { theme, palette, set } = useSettings();
  return (
    <div role="radiogroup" aria-label={t.settings.theme} className="flex flex-wrap gap-2">
      {THEME_IDS.map((id) => { const { light, dark } = id === 'original' ? PALETTE_BOARDS[palette] : THEMES[id]; return (
        <label key={id} title={t.themes[id]} className={cx('relative rounded-md p-0.5 outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-ink', theme === id ? 'ring-2 ring-ink' : 'ring-1 ring-line hover:ring-line-strong')}>
          <input type="radio" name="theme-swatch" className="absolute inset-0 opacity-0" checked={theme === id} onChange={() => set({ theme: id })} aria-label={t.themes[id]} />
          <span className="block rounded-sm" style={{ width: size, height: size, background: `conic-gradient(${dark} 25%, ${light} 0 50%, ${dark} 0 75%, ${light} 0)` }} />
        </label>
      ); })}
    </div>
  );
}

export function QuickSettings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const s = useSettings();
  return (
    <Dialog open={open} onClose={onClose} title={t.game.settings} width={520}>
      <div className="grid gap-5">
        <section className="grid gap-3"><h3 className="text-small text-ink-2">{t.settings.tones}</h3><PieceColors className="sm:grid-cols-6 sm:[&_span]:text-meta" /></section>
        <section className="grid gap-3"><h3 className="text-small text-ink-2">{t.settings.squares}</h3><ThemeSwatches /></section>
        <Segmented label={t.settings.animation} value={s.animation} onChange={(animation) => s.set({ animation })} options={(['none', 'fast', 'normal'] as const).map((value) => ({ value, label: t.settings.animations[value] }))} />
        <div>
          <Switch label={t.settings.sounds} checked={s.sound} onChange={(sound) => s.set({ sound })} />
          <Switch label={t.settings.coordinates} checked={s.coordinates} onChange={(coordinates) => s.set({ coordinates })} />
          <Switch label={t.settings.targets} checked={s.targets} onChange={(targets) => s.set({ targets })} />
          <Switch label={t.settings.premoves} checked={s.premoves} onChange={(premoves) => s.set({ premoves })} />
          <Switch label={t.settings.confirmResign} checked={s.confirmResign} onChange={(confirmResign) => s.set({ confirmResign })} />
        </div>
      </div>
    </Dialog>
  );
}
