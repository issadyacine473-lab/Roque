import type { IconName } from '@roque/ui/icons';
import { features } from '@/lib/env';

export type NavKey = 'home' | 'feed' | 'training' | 'analysis' | 'openings' | 'tournaments' | 'community' | 'rankings';
export interface Destination { key: NavKey; href: string; icon: IconName }

const d = (key: NavKey, icon: IconName = key as IconName): Destination => ({ key, href: `/${key}`, icon });
export const PRIMARY: Destination[] = [d('home'), ...(features.online ? [d('feed'), d('community')] : []), d('training'), d('analysis'), d('openings')];
export const SOCIAL: Destination[] = features.online ? [d('tournaments', 'trophy'), d('rankings', 'ranking')] : [];

export const isCurrent = (pathname: string, href: string): boolean => pathname === href || pathname.startsWith(`${href}/`);
