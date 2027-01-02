'use client';

import type { PersonaId } from '@roque/chess-engine';
import type { PieceStyle } from '@roque/ui/pieces';
import { PALETTE_BOARDS, pieceVars, THEMES, themeVars, type PaletteId, type PieceColorId, type ThemeId } from '@roque/ui/themes';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { VARS_KEY } from '@/lib/prepaint';

export type BannerId = 'cut' | 'knight' | 'board' | 'crown' | 'salmon';

export interface Settings {
  appearance: 'dark' | 'light' | 'system';
  /** Grounds, objects and board share one hue; the default is black and white with a touch of salmon, `mono` has no colour at all. */
  palette: PaletteId;
  /** Shown on your own screens, and to others until an account takes over. */
  name: string;
  avatar: string;
  theme: ThemeId;
  /** Your pieces wear the colours of the board collection, or one of their own. */
  tones: 'board' | PieceColorId;
  /** Plate behind the profile name. */
  banner: BannerId;
  pieces: PieceStyle;
  coordinates: boolean;
  targets: boolean;
  animation: 'none' | 'fast' | 'normal';
  accent: 'theme' | 'salmon' | 'gold' | 'blue';
  sound: boolean;
  volume: number;
  haptics: boolean;
  premoves: boolean;
  autoQueen: boolean;
  confirmResign: boolean;
  reduceMotion: boolean;
  panel: 'right' | 'left';
  chat: boolean;
  reactions: boolean;
  sidebar: 'expanded' | 'collapsed';
  /** Last setup used, so that one press starts the favourite game. */
  control: string;
  rated: boolean;
  color: 'white' | 'black' | 'random';
  opponent: PersonaId;
  engineOn: boolean;
  engineDepth: number;
  engineLines: number;
  reviewDepth: number;
  level: 'simple' | 'standard';
}

export const DEFAULTS: Settings = {
  appearance: 'dark', palette: 'ink', name: '', avatar: 'n.w.ink',
  theme: 'original', tones: 'board', banner: 'cut', pieces: 'roque', coordinates: true, targets: true, animation: 'normal', accent: 'theme', sound: true, volume: 0.6, haptics: true,
  premoves: true, autoQueen: false, confirmResign: true, reduceMotion: false, panel: 'right', chat: true, reactions: true,
  sidebar: 'expanded', control: '3+2', rated: false, color: 'random', opponent: 'elena', engineOn: true, engineDepth: 20, engineLines: 3, reviewDepth: 16, level: 'standard',
};

interface Store extends Settings {
  set: (patch: Partial<Settings>) => void;
}

export const SETTINGS_KEY = 'roque:settings';

export const useSettings = create<Store>()(
  persist((set) => ({ ...DEFAULTS, set: (patch) => set(patch) }), {
    name: SETTINGS_KEY,
    version: 5,
    // Dark became the look of the brand; a theme someone chose by hand is kept.
    migrate: (old, version) => {
      const s = { ...(old as Settings) };
      if (version < 2 && s.appearance === 'system') s.appearance = 'dark';
      // Version 3 swapped emerald for salmon.
      if ((s.accent as string) === 'emerald') s.accent = 'salmon';
      if ((s.banner as string) === 'emerald') s.banner = 'salmon';
      // Version 4 made black and white lead, in place of night. Monochrome, an appearance until then, became a palette.
      if (version < 4) {
        if ((s.appearance as string) === 'mono') { s.appearance = 'dark'; s.palette = 'mono'; if (s.theme === 'competition') s.theme = 'original'; }
        else if (!s.palette || s.palette === 'night') s.palette = 'ink';
      }
      // Version 5 gave pieces colours of their own, in place of those borrowed from another collection.
      if (version < 5) s.tones = ({ first: 'emerald', emerald: 'emerald', original: 'salmon', royal: 'sapphire', imperial: 'gold', competition: 'ink', obsidian: 'ink', carbon: 'ink', titanium: 'ink' } as Record<string, Settings['tones']>)[s.tones] ?? 'board';
      return s;
    },
    storage: createJSONStorage(() => localStorage),
    // Hydrated after mount, so the server's markup and the first client render agree.
    skipHydration: true,
    partialize: ({ set: _set, ...rest }) => rest,
  }),
);

/** Below this width the sidebar gives its room to the board. */
export const COMPACT_WIDTH = 1200;

const ACCENTS = { salmon: 'rgb(255 149 128 / .62)', gold: 'rgb(226 190 104 / .7)', blue: 'rgb(96 146 214 / .62)' } as const;

/** Mirrors settings onto <html>, where the pre-paint script will find them next time. */
export function applySettings(s: Settings): void {
  const root = document.documentElement;
  const own = s.theme === 'original' || !(s.theme in THEMES) ? PALETTE_BOARDS[s.palette] ?? PALETTE_BOARDS.ink : THEMES[s.theme];
  const vars = { ...themeVars(own), ...(s.tones !== 'board' && pieceVars(s.tones)) };
  if (s.accent !== 'theme') vars['--sq-select'] = ACCENTS[s.accent];
  for (const [key, value] of Object.entries(vars)) root.style.setProperty(key, value);
  root.dataset.palette = s.palette;
  root.dataset.sidebar = innerWidth < COMPACT_WIDTH ? 'collapsed' : s.sidebar;
  root.dataset.tones = s.tones;
  root.dataset.motion = s.reduceMotion ? 'off' : 'on';
  const light = s.appearance === 'light' || (s.appearance === 'system' && matchMedia('(prefers-color-scheme: light)').matches);
  root.dataset.theme = light ? 'light' : 'dark';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--color-base').trim());
  try {
    localStorage.setItem(VARS_KEY, JSON.stringify({ vars, sidebar: s.sidebar, motion: root.dataset.motion, tones: s.tones, palette: s.palette, appearance: s.appearance }));
  } catch { /* private browsing: nothing to restore next time */ }
}

export const ANIMATION_MS: Record<Settings['animation'], number> = { none: 0, fast: 90, normal: 150 };

