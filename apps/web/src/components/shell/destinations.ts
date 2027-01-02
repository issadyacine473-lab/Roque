import type { IconName } from '@roque/ui/icons';
import { features } from '@/lib/env';

export type NavKey = 'home' | 'play' | 'training' | 'analysis' | 'openings' | 'compete' | 'community' | 'rankings' | 'profile';
export interface Destination { key: NavKey; href: string; icon: IconName | 'knight' }

const d = (key: NavKey, icon: Destination['icon'] = key as IconName, href = `/${key}`): Destination => ({ key, href, icon });
export const PRIMARY: Destination[] = [d('home'), d('play', 'knight'), d('training', 'learn'), d('analysis'), d('openings'), d('compete', 'trophy')];
export const SOCIAL: Destination[] = features.online ? [d('community'), d('rankings', 'ranking')] : [];
/** The five places at the thumb. */
export const TABS: Destination[] = [d('home'), d('training', 'learn'), d('play', 'knight'), d('analysis'), d('profile')];

export const isCurrent = (pathname: string, href: string): boolean => pathname === href || pathname.startsWith(`${href}/`);
