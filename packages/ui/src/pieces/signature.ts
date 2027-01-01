import type { PieceType } from '@roque/chess-core';

/**
 * ROQUE signature set, traced from the supplied artwork: each piece is a light
 * body parted from a dark foot by one diagonal cut. Coordinates are those of
 * the artwork (one local grid per piece); `fit` brings them to the shared
 * 90-unit square with a common scale and baseline, so relative heights hold.
 */
type Vertex = [x: number, y: number, radius?: number];
type Curve = { c: [number, number, number, number, number, number] };
type Node = Vertex | Curve;

export interface SignatureArt {
  body: string;
  foot: string;
  slot?: string;
}

const SCALE = 78 / 303;
const BASELINE = 83;
const isCurve = (node: Node): node is Curve => !Array.isArray(node);
const end = (node: Node): [number, number] => (isCurve(node) ? [node.c[4], node.c[5]] : [node[0], node[1]]);

/** Straight runs get rounded corners; curves are kept as they are. */
function trace(nodes: Node[], fit: (x: number, y: number) => string): string {
  const n = nodes.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const node = nodes[i]!;
    if (isCurve(node)) {
      const [a, b, c, e, x, y] = node.c;
      d += `C${fit(a, b)} ${fit(c, e)} ${fit(x, y)}`;
      continue;
    }
    const [x, y, radius = 0] = node;
    const next = nodes[(i + 1) % n]!;
    const [px, py] = end(nodes[(i + n - 1) % n]!);
    const command = d ? 'L' : 'M';
    if (!radius || isCurve(next)) { d += command + fit(x, y); continue; }
    const [nx, ny] = end(next);
    const inLength = Math.hypot(px - x, py - y);
    const outLength = Math.hypot(nx - x, ny - y);
    const cut = Math.min(radius, inLength / 2, outLength / 2);
    d += `${command}${fit(x + ((px - x) / inLength) * cut, y + ((py - y) / inLength) * cut)}Q${fit(x, y)} ${fit(x + ((nx - x) / outLength) * cut, y + ((ny - y) / outLength) * cut)}`;
  }
  return `${d}Z`;
}

const fitter = (centre: number, bottom: number) => (x: number, y: number) =>
  `${Number(((x - centre) * SCALE + 45).toFixed(2))} ${Number((BASELINE - (bottom - y) * SCALE).toFixed(2))}`;

/** apex: where the cut meets the right edge; the foot is the same gesture on every piece. */
const foot = (apex: [number, number], right: number, left: number, slopeY: number, bottom: number): Node[] =>
  [[apex[0], apex[1], 4], [right, bottom, 11], [left, bottom, 7], [left, slopeY, 6]];

const SOURCE: Record<PieceType, { centre: number; bottom: number; body: Node[]; foot: Node[]; slot?: Node[]; ball?: [number, number, number] }> = {
  k: {
    centre: 112.5, bottom: 303,
    body: [
      [100, 11, 4], [130, 11, 4], [130, 39], [160, 39, 5], [160, 67, 5], [130, 67], [130, 98.5], [200.5, 98.5, 8], [200.5, 120],
      { c: [182, 142, 166.5, 172, 170.5, 204] }, [33, 265], { c: [50, 235, 59.5, 215, 59.5, 188] }, { c: [59.5, 162, 48, 143, 29, 121] },
      [29, 98.5, 8], [100, 98.5], [100, 67], [70, 67, 5], [70, 39, 5], [100, 39],
    ],
    foot: foot([176, 223.5], 217.5, 10.5, 293.5, 303),
  },
  q: {
    centre: 115, bottom: 259,
    body: [
      [115, 8, 9], [154, 85, 7], [221, 39, 7], [176, 157], [40, 218.5], { c: [48, 200, 53, 186, 53, 171] }, { c: [53, 159, 50, 149, 46, 138] }, [9.5, 39, 7], [77, 85, 7],
    ],
    foot: foot([179, 178.5], 221, 15.5, 249, 259),
  },
  r: {
    centre: 113, bottom: 233,
    body: [
      [22, 11, 6], [61, 11, 6], [61, 41.5, 3], [96, 41.5, 3], [96, 11, 6], [136, 11, 6], [136, 41.5, 3], [171, 41.5, 3], [171, 11, 6], [210, 11, 6], [210, 56],
      { c: [189, 74, 175, 100, 175, 132] }, [33, 195], { c: [44, 172, 51.5, 150, 51.5, 124] }, { c: [51.5, 98, 42, 74, 22, 57] },
    ],
    foot: foot([177, 153.5], 217.5, 11.5, 224, 233),
  },
  b: {
    centre: 112.5, bottom: 266,
    body: [
      [113.5, 7, 9], { c: [138, 43, 164, 77, 196, 110] }, { c: [199, 113, 199.5, 116, 197.5, 120] }, [173.5, 163], [35, 227], { c: [43, 211, 49.5, 195, 49.5, 178] },
      { c: [49.5, 158, 40, 145, 29, 120] }, { c: [27.5, 116, 28, 113, 31, 110] }, { c: [63, 77, 89, 43, 109, 13.5] },
    ],
    foot: foot([176, 185.5], 217, 11.5, 256, 266),
    slot: [[108, 74, 4], [120, 74, 4], [120, 145, 4], [108, 145, 4]],
  },
  n: {
    centre: 124, bottom: 253,
    body: [[191, 7, 6], [175.5, 44, 2], [246, 92, 5], [246, 119, 11], [232, 131, 9], [188, 126, 12], [150, 126.5, 2], [165, 142, 2], [9.5, 214, 10], [61, 84.5, 5]],
    foot: foot([170, 166.5], 214.5, 12, 241, 253),
  },
  p: {
    centre: 103.5, bottom: 207,
    body: [[65, 98, 3], [143, 98, 3], [156.5, 122.5, 2], [28, 172, 2]],
    ball: [104, 55.5, 45.5],
    foot: foot([164, 140.5], 199.5, 12, 197.5, 207),
  },
};

function circle([x, y, r]: [number, number, number], fit: (x: number, y: number) => string): string {
  const radius = Number((r * SCALE).toFixed(2));
  return `M${fit(x - r, y)}A${radius} ${radius} 0 1 1 ${fit(x + r, y)}A${radius} ${radius} 0 1 1 ${fit(x - r, y)}Z`;
}

export const SIGNATURE = Object.fromEntries(
  (Object.keys(SOURCE) as PieceType[]).map((type) => {
    const art = SOURCE[type];
    const fit = fitter(art.centre, art.bottom);
    return [type, {
      body: (art.ball ? circle(art.ball, fit) : '') + trace(art.body, fit),
      foot: trace(art.foot, fit),
      slot: art.slot && trace(art.slot, fit),
    } satisfies SignatureArt];
  }),
) as Record<PieceType, SignatureArt>;
