import type { IconName } from '@roque/ui/icons';
import { features } from '@/lib/env';

export type NavKey = 'home' | 'play' | 'training' | 'analysis' | 'tournaments' | 'community' | 'rankings';
export interface Destination { key: NavKey; href: string; icon: IconName }

export const PRIMARY: Destination[] = [
  { key: 'home', href: '/home', icon: 'home' },
  { key: 'training', href: '/training', icon: 'training' },
  { key: 'analysis', href: '/analysis', icon: 'analysis' },
];

export const SOCIAL: Destination[] = features.online
  ? [
      { key: 'community', href: '/community', icon: 'community' },
      { key: 'tournaments', href: '/tournaments', icon: 'trophy' },
      { key: 'rankings', href: '/rankings', icon: 'ranking' },
    ]
  : [];

export const isCurrent = (pathname: string, href: string): boolean => pathname === href || pathname.startsWith(`${href}/`);
