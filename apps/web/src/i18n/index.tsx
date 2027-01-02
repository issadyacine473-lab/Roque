'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { Locale } from './config';
import { en } from './messages/en/index';
import { fr, type Messages } from './messages/index';

const ALL: Record<Locale, Messages> = { fr, en };
const Context = createContext<{ locale: Locale; t: Messages }>({ locale: 'fr', t: fr });

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <Context value={{ locale, t: ALL[locale] }}>{children}</Context>;
}

export const useT = (): Messages => useContext(Context).t;
export const useLocale = (): Locale => useContext(Context).locale;
