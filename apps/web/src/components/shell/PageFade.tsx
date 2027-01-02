'use client';

import { ViewTransition, type ReactNode } from 'react';
import { usePath } from '@/lib/usePath';

/** One page gives way to the next. Objects named on both sides travel between them, see `fly` in globals.css. */
export function PageFade({ children }: { children: ReactNode }) {
  return <ViewTransition key={usePath()} enter="page" exit="page" default="none"><div>{children}</div></ViewTransition>;
}
