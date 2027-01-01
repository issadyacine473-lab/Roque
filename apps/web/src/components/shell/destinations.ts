import type { IconName } from '@roque/ui/icons';
import { features } from '@/lib/env';

export type NavKey = 'home' | 'play' | 'feed' | 'training' | 'analysis' | 'openings' | 'compete' | 'tournaments' | 'community' | 'rankings' | 'profile';
export interface Destination { key: NavKey; href: string; icon: IconName | 'knight' }

const d = (key: NavKey, icon: Destination['icon'] = key as IconName, href = `/${key}`): Destination => ({ key, href, icon });
export const PRIMARY: Destination[] = [d('home'), d('play', 'knight'), d('training', 'training'), d('analysis'), d('openings'), d('compete', 'trophy')];
export const SOCIAL: Destination[] = features.community ? [d('community'), d('feed'), d('tournaments', 'ranking'), d('rankings', 'medal')] : [];
/** The five places at the thumb. */
export const TABS: Destination[] = [d('home'), d('training'), d('play', 'knight'), d('analysis'), d('profile', 'community')];

export const isCurrent = (pathname: string, href: string): boolean => pathname === href || pathname.startsWith(`${href}/`);
