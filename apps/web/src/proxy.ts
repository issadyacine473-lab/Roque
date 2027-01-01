import { NextResponse, type NextRequest } from 'next/server';
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from './i18n/config';

function detect(request: NextRequest): Locale {
  const stored = request.cookies.get(LOCALE_COOKIE)?.value;
  if (isLocale(stored)) return stored;
  for (const part of (request.headers.get('accept-language') ?? '').split(',')) {
    const language = part.trim().slice(0, 2).toLowerCase();
    if (isLocale(language)) return language;
  }
  return DEFAULT_LOCALE;
}

/** URLs stay language-free; each request is served from the matching static tree. */
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  if (url.pathname === '/' && request.cookies.has('roque_home')) {
    url.pathname = '/home';
    return NextResponse.redirect(url);
  }
  url.pathname = `/${detect(request)}${url.pathname === '/' ? '' : url.pathname}`;
  return NextResponse.rewrite(url);
}

export const config = { matcher: ['/((?!_next|api|.*\\.).*)'] };
