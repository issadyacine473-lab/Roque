'use client';

import { ViewTransition, type ReactNode } from 'react';
import { usePath } from '@/lib/usePath';

/** An online game opens at once: a screen in transition does not hear the first move. */
const FADE = { game: 'none', default: 'page' };

/** One page gives way to the next. Objects named on both sides travel between them, see `fly` in globals.css. */
export function PageFade({ children }: { children: ReactNode }) {
  return <ViewTransition key={usePath()} enter={FADE} exit={FADE} default="none"><div>{children}</div></ViewTransition>;
}
