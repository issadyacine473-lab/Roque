'use client';

import { useOnline } from '@/stores/online';

/** The engine stays off everywhere while this person has a game running against someone. */
export const useEngineBlocked = (): boolean => useOnline((s) => s.activeGames.length > 0);
