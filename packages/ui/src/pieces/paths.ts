import type { PieceType } from '@roque/chess-core';

/**
 * ROQUE piece set, original artwork on a 90-unit square. `body` holds
 * overlapping subpaths, all clockwise, painted stroke-first so their seams
 * disappear; `detail` is engraved on top; `solid` marks are filled accents.
 */
export interface PieceArt {
  body: string;
  detail: string;
  solid?: string;
}

const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
const bar = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const plinth = (half: number, top = 69) =>
  `M${45 - half + 5} ${top}H${45 + half - 5}C${45 + half - 1.5} ${top} ${45 + half} ${top + 3} ${45 + half} ${top + 6}V${top + 10}Q${45 + half} ${top + 12} ${45 + half - 2} ${top + 12}H${45 - half + 2}Q${45 - half} ${top + 12} ${45 - half} ${top + 10}V${top + 6}C${45 - half} ${top + 3} ${45 - half + 1.5} ${top} ${45 - half + 5} ${top}Z`;

export const PIECES: Record<PieceType, PieceArt> = {
  p: {
    body: `${circle(45, 29, 10.5)}${bar(34, 39.5, 22, 5.6, 2.8)}M39 44H51C51 54 55 62 61 70H29C35 62 39 54 39 44Z${plinth(20)}`,
    detail: 'M30 70.5H60',
  },
  r: {
    body: `M26 18Q26 16.5 27.5 16.5H33.5Q35 16.5 35 18V22.5H40.5V18Q40.5 16.5 42 16.5H48Q49.5 16.5 49.5 18V22.5H55V18Q55 16.5 56.5 16.5H62.5Q64 16.5 64 18V31.5Q64 33 63 34L57.5 39H32.5L27 34Q26 33 26 31.5ZM34 38H56L59.5 70H30.5Z${plinth(23)}`,
    detail: 'M33 39H57M30 70.5H60',
  },
  n: {
    body: `M30 70C30.5 60.5 40 57.5 41.5 48.5C37.5 51.5 33.5 51 30.5 54.5C28.5 57 25.5 57 23 55C20 52.5 19.2 49.5 21 46.5C23.5 42.5 25.5 38.5 27 34C28.5 29.5 31.5 26 36 23.5L35.5 14.5Q35.6 12.8 37 13.8L44.5 20.5C59 23 67.5 37.5 64 58L62.5 70Z${plinth(22)}`,
    detail: 'M30 70.5H60M46.5 27C55 30.5 58.5 41 57 55',
    solid: `${circle(35.2, 32.4, 2.1)}`,
  },
  b: {
    body: `${circle(45, 14, 4)}M45 16C55 23.5 60.5 32 59 40.5C58 46 53 49 45 49C37 49 32 46 31 40.5C29.5 32 35 23.5 45 16Z${bar(33, 47, 24, 5.6, 2.8)}M38.5 51H51.5C51.5 59 54.5 64.5 60 70H30C35.5 64.5 38.5 59 38.5 51Z${plinth(22)}`,
    detail: 'M50.5 25.5L43.5 36M30 70.5H60',
  },
  q: {
    body: `${circle(45, 13, 3.8)}${circle(23, 23.5, 3.4)}${circle(67, 23.5, 3.4)}M23.5 24.5L34 36.5L36 20.5Q36.3 19 37.4 20.1L45 31L52.6 20.1Q53.7 19 54 20.5L56 36.5L66.5 24.5L59.5 49H30.5ZM45 14L52 35H38Z${bar(29.5, 46.5, 31, 5.6, 2.8)}M34.5 51H55.5C55.5 59 58 65 62 70H28C32 65 34.5 59 34.5 51Z${plinth(23)}`,
    detail: 'M29.5 70.5H60.5',
  },
  k: {
    body: `${bar(42.4, 7, 5.2, 18, 1.2)}${bar(37, 11.4, 16, 5.2, 1.2)}M45 23C48.5 23 50.5 25 51 27.5C56.5 23.5 66 25 66.5 33C66.8 38.5 62.5 43 59.5 49H30.5C27.5 43 23.2 38.5 23.5 33C24 25 33.5 23.5 39 27.5C39.5 25 41.5 23 45 23Z${bar(29.5, 46.5, 31, 5.6, 2.8)}M34.5 51H55.5C55.5 59 58 65 62 70H28C32 65 34.5 59 34.5 51Z${plinth(23)}`,
    detail: 'M45 30V42M29.5 70.5H60.5',
  },
};
