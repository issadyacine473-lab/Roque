/**
 * ROQUE symbol: the split knight, traced from the supplied artwork (second row,
 * second mark). Coordinates are the artwork's own, measured on a 4x crop;
 * `project` maps them into a 64-unit square. Edit the measurements here, never
 * the generated files.
 */
const SCALE = 58 / 1158;
const project = ([x, y, r = 0]) => [(x - 586) * SCALE + 32, (y - 629) * SCALE + 32, r * SCALE];
const round = (n) => Number(n.toFixed(3));

/** Closed polygon -> path data, each vertex softened by its own radius. */
export function roundedPath(points) {
  const n = points.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const [px, py] = points[(i + n - 1) % n];
    const [x, y, r] = points[i];
    const [nx, ny] = points[(i + 1) % n];
    const lenIn = Math.hypot(px - x, py - y);
    const lenOut = Math.hypot(nx - x, ny - y);
    const cut = Math.min(r, lenIn / 2, lenOut / 2);
    const a = [x + ((px - x) / lenIn) * cut, y + ((py - y) / lenIn) * cut];
    const b = [x + ((nx - x) / lenOut) * cut, y + ((ny - y) / lenOut) * cut];
    d += `${i ? 'L' : 'M'}${round(a[0])} ${round(a[1])}`;
    if (cut > 0) d += `Q${round(x)} ${round(y)} ${round(b[0])} ${round(b[1])}`;
  }
  return `${d}Z`;
}

const head = [
  [834, 50, 24], [780, 203, 4], [1099, 422, 20], [1099, 544, 44], [1030, 590, 34], [850, 562, 30],
  [640, 563, 4], [720, 635, 4], [76, 956, 38], [262, 385, 22],
];
const base = [[764, 667, 32], [1009, 1137, 24], [1009, 1181, 34], [72, 1181, 34], [72, 1136, 24]];

/* Optical size for 16-24 px: fewer details, a channel wide enough to survive a pixel grid. */
const headSmall = [
  [846, 30, 10], [790, 198], [1116, 420, 10], [1116, 556, 40], [1036, 606, 30], [640, 560],
  [716, 612], [56, 940, 22], [250, 376, 12],
];
const baseSmall = [[764, 712, 16], [1020, 1150, 18], [1020, 1196, 24], [56, 1196, 24], [56, 1160, 18]];

const p = (points) => roundedPath(points.map(project));
export const SYMBOL = { head: p(head), base: p(base), headSmall: p(headSmall), baseSmall: p(baseSmall) };
/** Vertices reused by the 3D scene, so the object and the mark share one geometry. */
export const SYMBOL_POINTS = { head: head.map(project), base: base.map(project) };
