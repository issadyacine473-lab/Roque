import { useId, type ReactNode } from 'react';

/**
 * ROQUE glyphs, for places and game modes: solid, straight-edged, in two parts like the split knight. Actions use line icons instead.
 * Some shapes come apart by themselves; for the others `cut` is the height, at mid-width, of the gap that parts them.
 */
const GLYPHS = {
  home: { cut: 14.9, d: 'M12 2.2 22 10.4V21.6H2V10.4Z' },
  learn: { d: 'M12 2.8 23.4 8.9 12 15 .6 8.9ZM5 13.5l7 3.8 7-3.8v4.6l-7 3.7-7-3.7Z' },
  feed: { d: 'M2 3h20v7.4L2 15.9ZM2 18.1l20-5.5V21H2Z' },
  profile: { d: 'M12 1.8a4.9 4.9 0 1 1 0 9.8 4.9 4.9 0 0 1 0-9.8ZM2.8 21.8l2.4-5.9 13-3.7 3 9.6Z' },
  community: { d: 'M8.4 3.4a4.1 4.1 0 1 1 0 8.2 4.1 4.1 0 0 1 0-8.2ZM.8 21.2l2-5 10.3-2.9 2.6 7.9ZM17.2 5.4a3.3 3.3 0 1 1 0 6.6 3.3 3.3 0 0 1 0-6.6ZM15.4 13.9l5.4-.6 2.4 7.9h-5.4Z' },
  target: { d: 'M12 1.8a10.2 10.2 0 1 1 0 20.4 10.2 10.2 0 0 1 0-20.4Zm0 3.5a6.7 6.7 0 1 0 0 13.4 6.7 6.7 0 0 0 0-13.4Zm0 3.2a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Z' },
  analysis: { d: 'M2 15.6l5.6-1.6v7.6H2ZM9.2 9.7l5.6-1.6v13.5H9.2ZM16.4 3.8 22 2.2v19.4h-5.6Z' },
  openings: { d: 'M1.6 3.4 11.1 6.2v15.4L1.6 18.8ZM22.4 3.4 12.9 6.2v15.4l9.5-2.8Z' },
  trophy: { d: 'M5.6 2.2h12.8v2.5H23v3.6l-5 5-6 2.9-6-2.9-5-5V4.7h4.6ZM3.5 7.1v.3l2.4 2.5-.3-2.8Zm14.9 0-.3 2.8 2.4-2.5v-.3ZM6.4 19.3l11.2-3v5.5H6.4Z' },
  ranking: { d: 'M8.8 4.2l6.4-1.8v19.2H8.8ZM1.6 10.8l5.4-1.5v12.3H1.6ZM17 14.6l5.4-1.5v8.5H17Z' },
  puzzle: { d: 'M2.4 6.6h5.1a3.1 3.1 0 1 1 5.8 0h5v4.9a3.1 3.1 0 1 1 0 5.8v4.6H2.4Z' },
  blitz: { d: 'M15.4 1.2 3.4 13.9h6.9L8 22.8 20.6 9.9h-7.2Z' },
  rapid: { d: 'M8.6 1.2h6.8v2.9H8.6ZM12 5.2a8.8 8.8 0 1 1 0 17.6 8.8 8.8 0 0 1 0-17.6Zm4.2 3.5-5.7 4.5 2 2.5 5.6-4.6Z' },
  classical: { d: 'M4.2 1.8h15.6v3.7L14.6 11l-7 1.9-3.4-7.4ZM19.8 22.2H4.2v-3.7L9.4 13.9l7-1.9 3.4 6.5Z' },
  flame: { cut: 14.6, d: 'M13.2 1 20.4 10v6.2L12 22.8l-8.4-6.6V10.6l3.5-4 2.9 3.2Z' },
  retry: { d: 'M12.6 1v3a9 9 0 1 1-9.4 11l3.4-.8a5.6 5.6 0 1 0 6-6.8v3L5.4 5.7Z' },
  gem: { d: 'M6 2.8h12l5 6.4H1ZM1.4 11h21.2L12 22.4Z' },
  medal: { d: 'M7.8 1.8h8.4l6 6v8.4l-6 6H7.8l-6-6V7.8Zm8.3 5.6-5.6 6-2.7-2.6-1.9 2.1 4.7 4.5 7.5-8.1Z' },
} satisfies Record<string, { d: string; cut?: number }>;

export type IconName = keyof typeof GLYPHS;
export const ICON_NAMES = Object.keys(GLYPHS) as IconName[];

/** The slope of the cut, and half the gap it leaves. */
const RISE = 3.3, GAP = 0.85;

export function Icon({ name, size = 24, className }: { name: IconName; size?: number; className?: string }) {
  const id = useId(), { d, cut }: { d: string; cut?: number } = GLYPHS[name];
  const shape = (clip?: string): ReactNode => <path d={d} fillRule="evenodd" clipPath={clip && `url(#${clip})`} />;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      {cut === undefined ? shape() : (
        <>
          <clipPath id={`${id}a`}><path d={`M0 0h24v${cut - RISE - GAP}L0 ${cut + RISE - GAP}Z`} /></clipPath>
          <clipPath id={`${id}b`}><path d={`M0 ${cut + RISE + GAP} 24 ${cut - RISE + GAP}V24H0Z`} /></clipPath>
          {shape(`${id}a`)}{shape(`${id}b`)}
        </>
      )}
    </svg>
  );
}
