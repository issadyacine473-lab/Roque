'use client';

import type { PlayerView } from '@roque/shared';
import { create } from 'zustand';

/** Who is playing. Null until a server has answered; local features never need it. */
export const useIdentity = create<{ me: PlayerView | null; unread: number }>(() => ({ me: null, unread: 0 }));
