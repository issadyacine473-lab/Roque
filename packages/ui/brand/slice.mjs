/** Cuts a closed path of straight lines and circular arcs along a straight line, exactly. */
const EPS = 1e-6;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const round = (n) => Number(n.toFixed(2)) + 0;

/** SVG path (M L H V A, absolute or relative, Z) to contours of segments. */
function parse(d) {
  const contours = [];
  let at = [0, 0], start = at, current;
  for (const [, op, args] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const n = (args.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number), rel = op === op.toLowerCase(), [x, y] = at;
    const size = { M: 2, L: 2, H: 1, V: 1, A: 7, Z: 0 }[op.toUpperCase()];
    for (let i = 0; i < Math.max(n.length, 1); i += size || 1) {
      const v = n.slice(i, i + size), ox = rel ? at[0] : 0, oy = rel ? at[1] : 0;
      let to, arc;
      switch (op.toUpperCase()) {
        case 'M': at = start = [x * +rel + v[0], y * +rel + v[1]]; contours.push(current = []); continue;
        case 'L': to = [ox + v[0], oy + v[1]]; break;
        case 'H': to = [ox + v[0], at[1]]; break;
        case 'V': to = [at[0], oy + v[0]]; break;
        case 'A': to = [ox + v[5], oy + v[6]]; arc = { r: v[0], large: v[3], sweep: v[4] }; break;
        default: to = start;
      }
      const [dx, dy] = sub(to, at);
      if (Math.hypot(dx, dy) > EPS) current.push(arc ? turn(at, to, arc) : { a: at, b: to });
      at = to;
    }
  }
  return contours;
}
/** An arc by its centre, first angle and signed travel. */
function turn(a, b, { r, large, sweep }) {
  const [dx, dy] = sub(b, a), chord = Math.hypot(dx, dy), h = Math.sqrt(Math.max(r * r - (chord / 2) ** 2, 0)) * (large === sweep ? -1 : 1);
  const c = [(a[0] + b[0]) / 2 - (dy / chord) * h, (a[1] + b[1]) / 2 + (dx / chord) * h];
  const from = Math.atan2(a[1] - c[1], a[0] - c[0]);
  let by = Math.atan2(b[1] - c[1], b[0] - c[0]) - from;
  if (sweep && by <= 0) by += 2 * Math.PI;
  if (!sweep && by >= 0) by -= 2 * Math.PI;
  return { a, b, r, c, from, by };
}
const point = (s, t) => (s.r ? [s.c[0] + s.r * Math.cos(s.from + s.by * t), s.c[1] + s.r * Math.sin(s.from + s.by * t)] : [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t]);
const part = (s, t, u) => ({ ...s, a: point(s, t), b: point(s, u), ...(s.r && { from: s.from + s.by * t, by: s.by * (u - t) }) });

const write = (segments) => `M${segments[0].a.map(round).join(' ')}` + segments.map((s) => (s.r ? `A${round(s.r)} ${round(s.r)} 0 ${+(Math.abs(s.by) > Math.PI)} ${+(s.by > 0)} ${s.b.map(round).join(' ')}` : `L${s.b.map(round).join(' ')}`)).join('') + 'Z';

/** Keeps what lies above (`side` -1) or below (`side` 1) the line `y = at - slope * x`. */
export function slice(d, slope, at, side) {
  const far = ([x, y]) => (y + slope * x - at) * side;
  const whole = [], chains = [];
  for (const contour of parse(d)) {
    const pieces = contour.flatMap((s) => {
      const hits = [];
      if (s.r) {
        const reach = (at - s.c[1] - slope * s.c[0]) / (s.r * Math.hypot(1, slope)), tilt = Math.atan2(1, slope);
        if (Math.abs(reach) < 1) for (const sign of [-1, 1]) for (const k of [-2, -1, 0, 1, 2]) hits.push((tilt + sign * Math.acos(reach) + k * 2 * Math.PI - s.from) / s.by);
      } else { const p = far(s.a), q = far(s.b); if (p * q < 0) hits.push(p / (p - q)); }
      const stops = [0, ...hits.filter((t) => t > EPS && t < 1 - EPS).sort((p, q) => p - q), 1];
      return stops.slice(1).map((u, i) => part(s, stops[i], u));
    });
    const kept = pieces.map((s) => far(point(s, 0.5)) > 0);
    if (kept.every(Boolean)) { whole.push(pieces); continue; }
    const first = kept.findIndex((k, i) => k && !kept.at(i - 1));
    if (first < 0) continue;
    for (let i = 0; i < pieces.length; i++) {
      const j = (first + i) % pieces.length;
      if (kept[j]) { if (!kept.at(j - 1)) chains.push([]); chains.at(-1).push(pieces[j]); }
    }
  }
  // Crossings alternate between entering and leaving the shape: they close two by two along the cut.
  const ends = chains.flatMap((chain) => [{ chain, x: chain[0].a[0], first: true }, { chain, x: chain.at(-1).b[0] }]).sort((p, q) => p.x - q.x);
  const next = new Map();
  for (let i = 0; i < ends.length; i += 2) { const [p, q] = ends[i].first ? [ends[i + 1], ends[i]] : [ends[i], ends[i + 1]]; next.set(p.chain, q.chain); }
  const left = new Set(chains), closed = [];
  for (const chain of chains) {
    if (!left.has(chain)) continue;
    const loop = [];
    for (let c = chain; left.has(c); c = next.get(c)) { left.delete(c); if (loop.length) loop.push({ a: loop.at(-1).b, b: c[0].a }); loop.push(...c); }
    closed.push(loop);
  }
  return [...whole, ...closed].map(write).join('');
}
