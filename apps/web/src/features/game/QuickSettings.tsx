'use client';

import { THEME_IDS, THEMES } from '@roque/ui/themes';
import { Dialog } from '@/components/ui/Dialog';
import { Switch } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { useSettings } from '@/stores/settings';

export function ThemeSwatches({ size = 44 }: { size?: number }) {
  const t = useT();
  const { theme, set } = useSettings();
  return (
    <div role="radiogroup" aria-label={t.settings.theme} className="flex flex-wrap gap-2">
      {THEME_IDS.map((id) => (
        <label key={id} title={t.themes[id]} className={cx('relative rounded-md p-0.5 outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-emerald', theme === id ? 'ring-2 ring-emerald' : 'ring-1 ring-line hover:ring-line-strong')}>
          <input type="radio" name="theme-swatch" className="absolute inset-0 opacity-0" checked={theme === id} onChange={() => set({ theme: id })} aria-label={t.themes[id]} />
          <span className="block rounded-sm" style={{ width: size, height: size, background: `conic-gradient(${THEMES[id].dark} 25%, ${THEMES[id].light} 0 50%, ${THEMES[id].dark} 0 75%, ${THEMES[id].light} 0)` }} />
        </label>
      ))}
    </div>
  );
}

export function QuickSettings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const s = useSettings();
  return (
    <Dialog open={open} onClose={onClose} title={t.game.settings}>
      <div className="grid gap-5">
        <ThemeSwatches />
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
