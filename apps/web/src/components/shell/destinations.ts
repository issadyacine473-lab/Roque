import { Crosshair, House, Library, Medal, Search, Swords, Trophy, Users, type LucideIcon } from 'lucide-react';
import { features } from '@/lib/env';

export type NavKey = 'home' | 'play' | 'training' | 'analysis' | 'openings' | 'tournaments' | 'community' | 'rankings';
export interface Destination { key: NavKey; href: string; icon: LucideIcon }

export const PRIMARY: Destination[] = [
  { key: 'home', href: '/home', icon: House },
  { key: 'play', href: '/play', icon: Swords },
  { key: 'training', href: '/training', icon: Crosshair },
  { key: 'analysis', href: '/analysis', icon: Search },
  { key: 'openings', href: '/openings', icon: Library },
];
export const SOCIAL: Destination[] = features.online
  ? [
      { key: 'tournaments', href: '/tournaments', icon: Trophy },
      { key: 'community', href: '/community', icon: Users },
      { key: 'rankings', href: '/rankings', icon: Medal },
    ]
  : [];

export const isCurrent = (pathname: string, href: string): boolean => pathname === href || pathname.startsWith(`${href}/`);
