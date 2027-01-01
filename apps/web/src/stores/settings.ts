'use client';

import type { PersonaId } from '@roque/chess-engine';
import type { PieceStyle } from '@roque/ui/pieces';
import { THEMES, themeVars, type ThemeId } from '@roque/ui/themes';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { VARS_KEY } from '@/lib/prepaint';

export interface Settings {
  appearance: 'system' | 'light' | 'dark';
  /** Shown on your own screens, and to others until an account takes over. */
  name: string;
  avatar: string;
  theme: ThemeId;
  pieces: PieceStyle;
  coordinates: boolean;
  targets: boolean;
  animation: 'none' | 'fast' | 'normal';
  accent: 'theme' | 'emerald' | 'gold' | 'blue';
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
  appearance: 'system', name: '', avatar: 'n.b.ink',
  theme: 'original', pieces: 'roque', coordinates: true, targets: true, animation: 'normal', accent: 'theme', sound: true, volume: 0.6, haptics: true,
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
    version: 1,
    storage: createJSONStorage(() => localStorage),
    // Hydrated after mount, so the server's markup and the first client render agree.
    skipHydration: true,
    partialize: ({ set: _set, ...rest }) => rest,
  }),
);

/** Below this width the sidebar gives its room to the board. */
export const COMPACT_WIDTH = 1200;

const ACCENTS = { emerald: 'rgb(62 207 142 / .58)', gold: 'rgb(214 184 110 / .7)', blue: 'rgb(96 146 214 / .62)' } as const;

/** Mirrors settings onto <html>, where the pre-paint script will find them next time. */
export function applySettings(s: Settings): void {
  const root = document.documentElement;
  const vars = { ...themeVars(THEMES[s.theme] ?? THEMES.original) };
  if (s.accent !== 'theme') vars['--sq-select'] = ACCENTS[s.accent];
  for (const [key, value] of Object.entries(vars)) root.style.setProperty(key, value);
  root.dataset.sidebar = innerWidth < COMPACT_WIDTH ? 'collapsed' : s.sidebar;
  root.dataset.motion = s.reduceMotion ? 'off' : 'on';
  const light = s.appearance === 'light' || (s.appearance === 'system' && matchMedia('(prefers-color-scheme: light)').matches);
  root.dataset.theme = light ? 'light' : 'dark';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', light ? '#eceeec' : '#09090b');
  try {
    localStorage.setItem(VARS_KEY, JSON.stringify({ vars, sidebar: s.sidebar, motion: root.dataset.motion, appearance: s.appearance }));
  } catch { /* private browsing: nothing to restore next time */ }
}

export const ANIMATION_MS: Record<Settings['animation'], number> = { none: 0, fast: 90, normal: 150 };

