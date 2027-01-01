/**
 * ROQUE wordmark. R, O, U, E start from Geist outlines (OFL 1.1) at a custom
 * weight; the Q is redrawn: the O's own bowl plus a straight tail cut at the
 * angle of the knight's jaw, so the two halves of the lockup share a gesture.
 */
import { createRequire } from 'node:module';
import * as fontkit from 'fontkit';
const require = createRequire(import.meta.url);
const file = require.resolve('geist/font/sans').replace(/dist.*/, 'dist/fonts/geist-sans/Geist-Variable.woff2');
const WEIGHT = 560;
const font = fontkit.openSync(file).getVariation({ wght: WEIGHT });

const CAP = font.capHeight;
const H = 24; // cap height in output units
const k = H / CAP;
const round = (n) => Number(n.toFixed(2));

function glyph(char) {
  const g = font.layout(char).glyphs[0];
  return { commands: g.path.commands, box: g.path.bbox };
}
function draw({ commands, box }, x) {
  const tx = (v) => round(x + (v - box.minX) * k);
  const ty = (v) => round(H - v * k);
  const op = { moveTo: 'M', lineTo: 'L', quadraticCurveTo: 'Q', bezierCurveTo: 'C', closePath: 'Z' };
  return commands.map(({ command, args }) => op[command] + args.map((v, i) => (i % 2 ? ty(v) : tx(v))).join(' ')).join('');
}
const width = (g) => (g.box.maxX - g.box.minX) * k;

const R = glyph('R'), O = glyph('O'), U = glyph('U'), E = glyph('E');
// Gaps are set pair by pair: round-to-round is tighter than straight-to-round.
const GAPS = { RO: 5.0, OQ: 4.6, QU: 5.9, UE: 6.9 };
let x = 0;
let d = draw(R, x); x += width(R) + GAPS.RO;
d += draw(O, x); x += width(O) + GAPS.OQ;
const qx = x, qw = width(O);
d += draw(O, qx);
// Tail: 42 degrees, the slope of the notch under the knight's jaw. Cut square
// inside the bowl, flush with the baseline outside it.
const stem = 3.3;
const angle = Math.atan2(635 - 563, 720 - 640);
const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
const [vx, vy] = [-uy, ux];
const start = [qx + qw * 0.57, H * 0.655];
const along = (side) => {
  const from = [start[0] + vx * side, start[1] + vy * side];
  const t = (H - from[1]) / uy;
  return [from, [from[0] + ux * t, H]];
};
const [topA, topB] = along(-stem / 2);
const [lowA, lowB] = along(stem / 2);
d += [topA, topB, lowB, lowA].map((q, i) => `${i ? 'L' : 'M'}${round(q[0])} ${round(q[1])}`).join('') + 'Z';
x += qw + GAPS.QU;
d += draw(U, x); x += width(U) + GAPS.UE;
d += draw(E, x); x += width(E);
export const WORDMARK = { d, width: round(x), height: H };
