/**
 * ROQUE wordmark, drawn for the logo, from no typeface. One cut crosses the
 * name and its lower half has slid to the right. The Q is cut steeper than the
 * others, like the knight, and stands on the knight's foot.
 */
import { slice } from './slice.mjs';

const H = 24, STEM = 5.8, BAR = 5.2, R = 12.5, HOLE = R - STEM;
/** The cut: its height at both ends of the name, the gap it leaves, how far the lower half slid. */
const LEFT = 19.3, RIGHT = 8.4, GAP = 1.7, SLID = 1.7;
/** The cut of the Q alone. */
const STEEP = { slope: 0.72, at: 25.5 };
const round = (n) => Number(n.toFixed(2)) + 0;
const ring = [[R, 1], [HOLE, 0]].map(([r, sweep]) => `M${R - r} 12a${r} ${r} 0 1 ${sweep} ${2 * r} 0a${r} ${r} 0 1 ${sweep} ${-2 * r} 0Z`).join('');

/** Each letter with its width and the space after it, set pair by pair. */
const LETTERS = [
  [20.6, 2.2, `M0 0H11.8a7.5 7.5 0 0 1 2.9 14.4L20.6 24H13.9L8.6 15H${STEM}V${H}H0ZM${STEM} ${BAR}V10.2H11.5a2.5 2.5 0 0 0 0 -5Z`],
  [25, 2.5, ring],
  [26, 2.3, ring, `M7.3 ${H}L20 14.9L25.1 ${H}Z`],
  [21.4, 3, `M0 0H${STEM}V13.9a4.9 4.9 0 0 0 9.8 0V0H21.4V13.9a10.7 10.7 0 0 1 -21.4 0Z`],
  [17.2, 0, `M0 0H17.2V${BAR}H${STEM}V9.4H15.4V14.6H${STEM}V${H - BAR}H17.2V${H}H0Z`],
];

/** Slides a path of absolute commands sideways. */
const slide = (d, by) => d.replace(/([MLA])([^A-Z]*)/g, (_, op, args) => op + args.trim().split(' ').map((v, i) => (i === (op === 'A' ? 5 : 0) ? round(+v + by) : v)).join(' '));

const span = LETTERS.reduce((sum, [width, space]) => sum + width + space, 0), slope = (LEFT - RIGHT) / span;
let x = 0, top = '';
const low = [];
for (const [width, space, letter, foot] of LETTERS) {
  const at = LEFT - slope * x;
  top += slide(foot ? slice(letter, STEEP.slope, STEEP.at, -1) : slice(letter, slope, at - GAP / 2, -1), x);
  low.push(slide(foot ? foot : slice(letter, slope, at + GAP / 2, 1), x + SLID));
  x += width + space;
}
export const WORDMARK = { d: top + low.join(''), top, low, cut: [0, LEFT, round(span + SLID), round(RIGHT - slope * SLID)], width: round(span + SLID), height: H };
