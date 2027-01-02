/**
 * ROQUE wordmark, drawn for the logo, from no typeface. Circles and straight
 * strokes of one weight; the leg of the R and the tail of the Q are the foot of
 * the knight, parted from the letter by the same cut.
 */
const H = 24, STEM = 5.4, BAR = 4.9, R = 12.3, HOLE = 7;
const round = (n) => Number(n.toFixed(2));
const shape = (...points) => `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}Z`;
const circle = (r, sweep) => `M${round(R - r)} 12a${r} ${r} 0 1 ${sweep} ${2 * r} 0a${r} ${r} 0 1 ${sweep} ${-2 * r} 0Z`;

/** The O opened along `y = at - slope * x`, for the tail to stand in the gap. */
function opened(slope, at) {
  const meet = (r) => {
    const a = 1 + slope ** 2, b = -2 * R - 2 * slope * (at - 12), c = R ** 2 + (at - 12) ** 2 - r ** 2;
    return [-1, 1].map((side) => (-b + side * Math.sqrt(b * b - 4 * a * c)) / (2 * a)).map((x) => `${round(x)} ${round(at - slope * x)}`);
  };
  const [outLeft, outRight] = meet(R), [inLeft, inRight] = meet(HOLE);
  return `M${outRight}A${R} ${R} 0 1 0 ${outLeft}L${inLeft}A${HOLE} ${HOLE} 0 1 1 ${inRight}Z`;
}

/** Each letter with its width and the space after it, set pair by pair. */
const LETTERS = [
  [19.2, 2.4, `M0 0H11.4a7.6 7.6 0 0 1 0 15.2H${STEM}V${H}H0ZM${STEM} ${BAR}V10.3H11.1a2.7 2.7 0 0 0 0-5.4Z${shape([7.3, H], [15, 16.9], [19.2, H])}`],
  [24.6, 2.8, circle(R, 1) + circle(HOLE, 0)],
  [25.6, 2.6, opened(0.72, 26.6) + shape([8.4, H], [20.6, 15.2], [25.6, H])],
  [20.8, 3.4, `M0 0H${STEM}V13.6a5 5 0 0 0 10 0V0H20.8V13.8a10.4 10.4 0 0 1-20.8 0Z`],
  [16.6, 0, shape([0, 0], [16.6, 0], [16.6, BAR], [STEM, BAR], [STEM, 9.6], [15, 9.6], [15, 14.4], [STEM, 14.4], [STEM, H - BAR], [16.6, H - BAR], [16.6, H], [0, H])],
];

/** Slides a path sideways: only absolute coordinates move. */
const slide = (d, by) => d.replace(/([MLHA])([^A-Za-z]*)/g, (_, op, args) => {
  const n = args.trim().split(/[\s,]+|(?=-)/).map(Number), at = op === 'A' ? 5 : 0;
  return op + n.map((v, i) => (i === at ? round(v + by) : v)).join(' ');
});

let x = 0, d = '';
for (const [width, space, path] of LETTERS) { d += slide(path, x); x += width + space; }
export const WORDMARK = { d, width: round(x), height: H };
