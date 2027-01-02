'use client';

import { usePathname } from 'next/navigation';

/** The path without its language. */
export const usePath = (): string => usePathname().replace(/^\/(fr|en)(?=\/|$)/, '') || '/';
