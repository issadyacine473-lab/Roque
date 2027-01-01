/** `days` is set for correspondence, where each move has its own allowance. */
export type TimeControl = { initial: number; increment: number; days?: undefined } | { days: number; initial?: undefined; increment?: undefined };
export const RATING_CATEGORIES = ['bullet', 'blitz', 'rapid', 'classical', 'correspondence', 'chess960'] as const;
export type RatingCategory = (typeof RATING_CATEGORIES)[number];
export type Speed = Exclude<RatingCategory, 'chess960'>;

export const TIME_CONTROLS: Record<'bullet' | 'blitz' | 'rapid' | 'classical', string[]> = {
  bullet: ['1+0', '1+1', '2+1'],
  blitz: ['3+0', '3+2', '5+0', '5+3'],
  rapid: ['10+0', '10+5', '15+10', '30+0'],
  classical: ['30+20', '60+30', '90+30'],
};
/** The nine shown in the quick-play grid. */
export const QUICK_CONTROLS: [Speed, string[]][] = [
  ['bullet', ['1+0', '1+1', '2+1']],
  ['blitz', ['3+0', '3+2', '5+0']],
  ['rapid', ['10+0', '10+5', '15+10']],
];
export const CORRESPONDENCE_DAYS = [1, 2, 3, 5, 7, 14];

/** "5+3" minutes+seconds, or "3d". Null when malformed or out of bounds. */
export function parseTimeControl(text: string): TimeControl | null {
  const days = /^(\d{1,2})d$/.exec(text);
  if (days) {
    const n = Number(days[1]);
    return n >= 1 && n <= 14 ? { days: n } : null;
  }
  const match = /^(\d{1,3}(?:\.\d{1,2})?)\+(\d{1,3})$/.exec(text);
  if (!match) return null;
  const initial = Math.round(Number(match[1]) * 60);
  const increment = Number(match[2]);
  if (initial > 180 * 60 || increment > 180 || initial + increment * 40 < 20) return null;
  return { initial, increment };
}

export const formatTimeControl = (tc: TimeControl): string => (tc.days ? `${tc.days}d` : `${Number((tc.initial! / 60).toFixed(2))}+${tc.increment}`);

/** FIDE-style estimate: base time plus forty increments. */
export function speedOf(tc: TimeControl): Speed {
  if (tc.days) return 'correspondence';
  const estimate = tc.initial! + 40 * tc.increment!;
  if (estimate < 180) return 'bullet';
  if (estimate < 600) return 'blitz';
  if (estimate <= 1800) return 'rapid';
  return 'classical';
}

export const categoryOf = (tc: TimeControl, variant: 'standard' | 'chess960'): RatingCategory => (variant === 'chess960' ? 'chess960' : speedOf(tc));
