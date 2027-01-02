'use client';

import type { PlayerView } from '@roque/shared';
import { create } from 'zustand';

interface Identity {
  /** Who is playing online. Null until the server has answered; local features never need it. */
  me: PlayerView | null;
  unread: number;
  /** Signed in on this browser. Null until the browser has been asked. */
  signedIn: boolean | null;
}
export const useIdentity = create<Identity>(() => ({ me: null, unread: 0, signedIn: null }));
