'use client';

import { switchLocale } from '@/components/shell/CommandPalette';

/** The other language, by its own name. */
export const LocaleLink = ({ to, children, className }: { to: string; children: string; className?: string }) => <button type="button" lang={to} onClick={() => switchLocale(to as 'fr' | 'en')} className={className}>{children}</button>;
