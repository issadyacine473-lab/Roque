import type { Messages } from '@/i18n/messages/index';
import type { Locale } from '@/i18n/config';

/** 1:05:09, 5:09, or 0:09.4 when tenths matter. */
export function formatClock(ms: number, tenths = true): string {
  const clamped = Math.max(0, ms);
  const precise = tenths && clamped < 20_000;
  const total = precise ? Math.floor(clamped / 100) / 10 : Math.ceil(clamped / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h >= 48) return `${Math.floor(h / 24)}j ${h % 24}h`;
  const seconds = precise ? s.toFixed(1).padStart(4, '0') : String(Math.floor(s)).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${seconds}` : `${m}:${seconds}`;
}

export function ago(t: Messages, locale: Locale, at: number, now = Date.now()): string {
  const minutes = Math.floor((now - at) / 60_000);
  if (minutes < 1) return t.common.ago.now;
  if (minutes < 60) return t.common.ago.minutes(minutes);
  if (minutes < 24 * 60) return t.common.ago.hours(Math.floor(minutes / 60));
  if (minutes < 7 * 24 * 60) return t.common.ago.days(Math.floor(minutes / 1440));
  return new Date(at).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: new Date(at).getFullYear() === new Date(now).getFullYear() ? undefined : 'numeric' });
}
