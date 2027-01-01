/**
 * Computer opponents, drawn flat and in the grammar of the logo: a profile
 * turned right like the knight, two or three greys, and the diagonal cut that
 * parts the head from its foot. Relief is drawn: shaded planes, lit edges. One touch of emerald or apricot at most.
 */
export type Ink = 'white' | 'light' | 'mid' | 'dark' | 'ground' | 'emerald' | 'apricot' | 'shade' | 'shine';
/** `gap` keeps a hairline of ground around a shape that lies on another. */
export interface Shape { ink: Ink; d: string; gap?: boolean }
const s = (ink: Ink, d: string, gap = false): Shape => ({ ink, d: `M${d.trim().split(/\s+(?=[\d-])/).join('L')}Z`, gap });
const path = (ink: Ink, d: string, gap = false): Shape => ({ ink, d, gap });
const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

/** Head and neck down to the cut; the nose, mouth and chin differ from one to the next. */
const head = (ink: Ink, front: string, back = '25,87 32,62 30,40') => s(ink, `38,18 56,16 ${front} 57,73.5 ${back}`);
const foot = (ink: Ink, left = 10, right = 86) => s(ink, `60,77.5 66,77.5 ${right},96 ${left},96 ${left},95`);
/** Planes that turn away from the light: under the jaw, and the cheek. */
const planes = (jaw = '57,73.5 65,69 65,62 52,63 42,55', back = '25,87 32,62 30,44 36,50') => [s('shade', `${jaw} ${back}`), s('shine', '50,44 57,50 53,58 45,52')];
const eye = (x = 60, y = 40) => s('ground', `${x - 4},${y} ${x + 3},${y - 1.6} ${x + 2},${y + 2.2} ${x - 2},${y + 2.2}`);
const ear = (ink: Ink, x = 42, y = 42) => s(ink, `${x - 4},${y - 2} ${x + 3},${y - 4} ${x + 3},${y + 6} ${x - 1},${y + 9}`, true);

export const ART: Record<string, Shape[]> = {
  arthur: [
    head('white', '64,27 65,36 73,47 67.5,50 68.5,54 66,56 67.5,59 65,62 65,69'), ...planes(), foot('mid'),
    s('mid', '28,46 25,30 33,17 48,10 62,12 68,20 64,27 54,24 46,30 44,40 38,42 36,52 31,54', true), s('shade', '28,46 25,30 33,17 40,24 36,38 36,52 31,54'),
    ear('white', 41, 43),
    path('ground', `${disc(60, 41, 8.2)}${disc(60, 41, 5.6)}`), s('ground', '37,38.6 52,40 52,42.4 37,41'), path('ground', disc(61.5, 41, 2)),
  ],
  noa: [
    head('white', '63,28 64,36 71,48 66.5,50.5 68.5,54 65.5,56.5 68,60 65,63 64,69'), ...planes(), foot('dark', 14, 84),
    ...[[30, 46, 8], [24, 35, 9], [27, 23, 10], [37, 14, 10], [49, 10, 9.5], [60, 15, 8.5], [66, 24, 6], [40, 26, 13], [34, 36, 10], [50, 20, 8]].map(([x, y, r]) => path('mid', disc(x!, y!, r!))),
    ear('white', 43, 44), eye(60, 40), path('apricot', disc(43.5, 55, 3)),
  ],
  viktor: [
    head('light', '65,25 69,33 67,37 75,47 69,51 69,56 70,66 62,75', '17,90.5 29,62 28,40'), ...planes('57,73.5 60,60 44,56', '17,90.5 29,62 28,44 36,50'), foot('dark', 4, 92),
    s('dark', '27,50 26,32 32,20 46,14 60,16 65,24 52,23 42,28 40,42', true), s('shade', '27,50 26,32 32,20 38,26 35,45'),
    s('dark', '38,48 46,58 58,57 62,52 69.5,53 67,57 70,66 63,75.5 50,74 40,64', true),
    ear('light', 40, 42), s('ground', '54,35.5 67,38.5 65,41.5 57,40.5'),
  ],
  elena: [
    s('dark', '58,12 42,8 27,16 20,34 20,64 16,92 46,79 44,44 54,26 64,24'),
    head('white', '63,27 64,36 72,47 67,49.5 68.5,53.5 66,55.5 68,59 65,62 64,68', '38,82 40,58 40,40'), ...planes('57,73.5 64,68 65,62 54,63 46,56', '38,82 40,58 40,46'), foot('light', 18, 82),
    s('dark', '66,22 58,10 42,8 32,16 32,60 42,62 46,42 55,28', true), s('shine', '58,10 42,8 36,24 46,30 55,20'),
    s('ground', '55,40 64,38.6 63,40.4 58,42'), s('ground', '61,56.4 67.4,55 67.4,56.6 62,57.8'),
  ],
  elias: [
    head('light', '65,28 66,36 75,48 69,51 68,56 66,60 65,68', '22,88 31,62 29,40'), s('shade', '60,72 44,64 36,52 30,48 31,62 22,88'), foot('mid', 8, 88),
    s('white', '39,46 47,54 58,54 63,51.5 70,54 69,60 73,74 64,90 52,82 42,66', true), s('shade', '39,46 47,54 54,68 64,90 52,82 42,66'),
    s('dark', '25,31 27,17 38,8 54,7 65,14 68,30', true), s('shade', '25,31 27,17 38,8 42,16 39,30'), s('mid', '23,28 69,26 70,35 23,38', true),
    ear('light', 39, 45), s('ground', '56,40 66,40 64,43 58,43'),
  ],
  akira: [
    head('white', '63,28 64,36 72,47 67,49.5 68.5,54 66,56 67.5,59.5 65,62.5 63,70'), ...planes(), foot('dark', 14, 84),
    s('mid', '30,58 22,52 27,46 15,40 25,35 15,24 28,24 25,11 38,16 43,3 51,12 63,5 62,15 74,18 66,24 69,34 58,26 55,38 48,28 43,44 38,40 36,54', true), s('shade', '30,58 22,52 27,46 15,40 25,35 15,24 28,24 34,36 38,40 36,54'),
    s('emerald', '51,12 63,5 62,15 58,26 55,38 50,27', true),
    s('ground', '55,38 66,40.5 63,43 57,42'),
  ],
  sofia: [
    path('white', disc(27, 18, 10.5)), s('emerald', '31,26 37,20 42,26 36,32', true),
    head('mid', '64,27 65,36 73,47.5 68,50 70,54 67,56.5 69.5,60 66,63 65,69'), ...planes(), foot('white', 16, 82),
    s('white', '30,50 27,34 34,20 48,13 62,17 66,25 54,24 46,30 42,44 36,46', true), s('shade', '30,50 27,34 34,20 40,28 36,46'),
    ear('mid', 41, 44), eye(60, 40), path('white', disc(41, 56, 2.2)),
  ],
  architect: [
    s('white', '52,5 72,30 72,48 64,70 24,88 24,34'), s('shade', '52,5 24,34 24,88 46,78 43,45 40,38'), foot('mid', 8, 88),
    s('ground', '72,48 64,70 51,76 54,52'), s('emerald', '40,38 72,32 72,39 43,45'),
  ],
};
