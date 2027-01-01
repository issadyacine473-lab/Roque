import type { ReactNode } from 'react';

/**
 * Opponent portraits. Each one is a single hue, light to dark, on a backdrop cut
 * by the brand diagonal. Two planes meet on the nose; silhouette, hue and the
 * set of the eyes carry the character.
 */
interface Tone { /** Backdrop, above and below the cut. */ bg: string; cut: string; L: string; M: string; D: string; K: string; N: string; B: string }
export const PERSONA_TONES: Record<string, Tone> = {
  arthur: { bg: '#8ccdfb', cut: '#62b4ef', L: '#f3faff', M: '#cfe8fb', D: '#7fb2d8', K: '#2f6797', N: '#173f63', B: '#0d2a45' },
  noa: { bg: '#ffd659', cut: '#f6bd2f', L: '#fff8e2', M: '#fbe5a8', D: '#d9a63c', K: '#8b5a10', N: '#54340a', B: '#361f03' },
  viktor: { bg: '#ff8363', cut: '#f0623f', L: '#fff0ea', M: '#ffcdbc', D: '#dd7558', K: '#96321a', N: '#5e1a0a', B: '#3c0e04' },
  elena: { bg: '#ffb4d2', cut: '#f792bc', L: '#fff4f8', M: '#ffd7e6', D: '#dd7fa7', K: '#9a2f60', N: '#62183a', B: '#3f0c24' },
  elias: { bg: '#7fdcd6', cut: '#51c4bd', L: '#effcfb', M: '#c4eeeb', D: '#5fb0aa', K: '#1f6c68', N: '#0f4542', B: '#072c2a' },
  akira: { bg: '#ffb057', cut: '#f59631', L: '#fff5e8', M: '#ffdcb0', D: '#dd9040', K: '#8f4b0c', N: '#3b2110', B: '#241206' },
  sofia: { bg: '#cfe97a', cut: '#b3d552', L: '#fbffec', M: '#e6f4b6', D: '#a3bf4f', K: '#54701a', N: '#33470c', B: '#1f2d05' },
  architect: { bg: '#0f5a40', cut: '#0a4330', L: '#eafff5', M: '#9fe8c6', D: '#2f9a6e', K: '#0b3a29', N: '#062519', B: '#04170f' },
};

const poly = (fill: string, points: string) => <polygon points={points} fill={fill} />;

type Eyes = 'round' | 'wide' | 'sharp' | 'calm' | 'level';
function Eye({ kind, x, flip, fill }: { kind: Eyes; x: number; flip?: boolean; fill: string }) {
  const shape = {
    round: <ellipse rx="2.1" ry="2.9" />,
    wide: <ellipse rx="2.9" ry="3.6" />,
    sharp: <path d="M-4-3.6 3.6-.8 2.6 3-3 2.8Z" />,
    calm: <path d="M-3.7-.8h7.4A3.7 3.7 0 0 1-3.7-.8Z" />,
    level: <path d="M-3.8-2h7.6l-.8 4h-6Z" />,
  }[kind];
  return <g transform={`translate(${x} 41)${flip ? ' scale(-1 1)' : ''}`} fill={fill}>{shape}</g>;
}
interface FaceOptions { p: Tone; jaw?: number; width?: number; chin?: number; eyes: Eyes; light?: string; dark?: string }
function Face({ p, jaw = 38, width = 32, chin = 63, eyes, light = p.L, dark = p.M }: FaceOptions) {
  const r = (x: number) => 96 - x;
  return (
    <>
      {poly(p.K, '41,54 41,71 48,78 55,71 55,54')}
      {poly(p.D, '41,54 41,74 48,77 48,62')}
      {poly(light, `48,19 ${width},27 ${width - 1},45 ${jaw},58 48,${chin}`)}
      {poly(dark, `48,19 ${r(width)},27 ${r(width - 1)},45 ${r(jaw)},58 48,${chin}`)}
      {poly(p.D, '48,43 51,51 48,53')}
      <Eye kind={eyes} x={40.6} fill={p.B} /><Eye kind={eyes} x={55.4} flip fill={p.B} />
    </>
  );
}
const Shoulders = ({ left, right, spread = 14, slope = 78 }: { left: string; right: string; spread?: number; slope?: number }) => (
  <>
    {poly(left, `${spread},96 ${spread + 8},${slope} 41,70 48,77 48,96`)}
    {poly(right, `${96 - spread},96 ${88 - spread},${slope} 55,70 48,77 48,96`)}
  </>
);

const ART: Record<string, (p: Tone) => ReactNode> = {
  arthur: (p) => (
    <>
      <Shoulders left={p.K} right={p.N} />
      <Face p={p} eyes="round" />
      {poly(p.K, '31,34 30,24 40,15 56,14 66,23 65,34 62,27 44,26 35,29')}
      {poly(p.N, '56,14 66,23 65,34 62,27 52,26.3')}
      <g fill="none" stroke={p.N} strokeWidth="2.2"><circle cx="40.6" cy="41" r="6.4" /><circle cx="55.4" cy="41" r="6.4" /><path d="M47 40.4h2M34.2 40l-2.8-1M61.8 40l2.8-1" /></g>
    </>
  ),
  noa: (p) => (
    <>
      <Shoulders left={p.D} right={p.K} spread={18} slope={80} />
      <Face p={p} eyes="wide" />
      {poly(p.N, '30,40 23,33 26,22 33,20 37,11 48,13 57,8 64,16 74,20 72,31 75,40 66,44 63,30 55,26 47,29 40,25 34,31')}
      {poly(p.K, '30,40 23,33 26,22 33,20 37,11 48,13 47,29 40,25 34,31')}
    </>
  ),
  elena: (p) => (
    <>
      {poly(p.K, '48,12 31,20 26,40 28,68 40,70 40,30')}
      {poly(p.N, '48,12 65,20 70,40 68,68 56,70 56,30')}
      <Shoulders left={p.N} right={p.B} spread={19} slope={81} />
      <Face p={p} eyes="calm" />
      {poly(p.K, '48,12 31,20 29,46 35,31 48,23')}
      {poly(p.N, '48,12 65,20 67,46 61,31 48,23')}
      {poly(p.M, '37,62 48,70 59,62 61,73 48,82 35,73')}
      {poly(p.D, '48,70 59,62 61,73 48,82')}
    </>
  ),
  viktor: (p) => (
    <>
      <Shoulders left={p.K} right={p.B} spread={6} slope={76} />
      <Face p={p} eyes="sharp" width={32} jaw={36} chin={65} />
      {poly(p.N, '32,30 33,21 48,15 63,21 64,30 58,24 48,22.5 38,24')}
      {poly(p.D, '31,44 31,45 36,58 48,65 48,55 41,53')}
      {poly(p.K, '65,44 65,45 60,58 48,65 48,55 55,53')}
    </>
  ),
  elias: (p) => (
    <>
      <Shoulders left={p.N} right={p.B} spread={12} slope={77} />
      <Face p={p} eyes="level" />
      {poly(p.M, '33,44 34,60 48,76 48,54 41,51')}
      {poly(p.K, '63,44 62,60 48,76 48,54 55,51')}
      {poly(p.D, '31,30 31,22 38,14 48,12 48,26 36,27')}
      {poly(p.N, '65,30 65,22 58,14 48,12 48,26 60,27')}
      {poly(p.K, '30,26 66,26 66,31 30,31')}
    </>
  ),
  akira: (p) => (
    <>
      <Shoulders left={p.B} right={p.N} spread={17} slope={79} />
      <Face p={p} eyes="sharp" />
      {poly(p.B, '30,46 28,27 37,13 54,10 67,20 68,46 62,36 60,27 55,37 51,25 44,39 42,27 35,36')}
      {poly(p.N, '30,46 28,27 37,13 48,11 44,39 42,27 35,36')}
      {poly(p.D, '40,70 48,77 44,84 36,73')}
    </>
  ),
  sofia: (p) => (
    <>
      {poly(p.K, '39,18 39,11 48,8 48,19')}
      {poly(p.N, '57,18 57,11 48,8 48,19')}
      <Shoulders left={p.D} right={p.K} spread={20} slope={82} />
      <Face p={p} eyes="calm" />
      {poly(p.K, '48,15 35,19 30,31 32,40 38,28 48,25')}
      {poly(p.N, '48,15 61,19 66,31 64,40 58,28 48,25')}
      <circle cx="33.6" cy="50" r="1.5" fill={p.L} /><circle cx="62.4" cy="50" r="1.5" fill={p.M} />
    </>
  ),
  architect: (p) => (
    <>
      {poly(p.L, '48,10 30,20 26,96 48,96')}
      {poly(p.K, '48,10 66,20 70,96 48,96')}
      {poly(p.B, '29.3,36 48,43 48,47.4 29,40.4')}
      {poly('#3ecf8e', '66.7,36 48,43 48,47.4 67,40.4')}
    </>
  ),
};

/** `bare` leaves the backdrop out, for covers that supply their own. */
export function Portrait({ id, size = 48, className, bare }: { id: string; size?: number | string; className?: string; bare?: boolean }) {
  const key = id in ART ? id : 'architect', p = PERSONA_TONES[key]!;
  return (
    <svg viewBox="8 6 80 80" width={size} height={size} className={className} aria-hidden="true" style={{ borderRadius: bare ? 0 : typeof size === 'number' ? Math.max(8, size * 0.26) : '26%', background: bare ? undefined : p.bg, flexShrink: 0, display: 'block' }}>
      {!bare && <path d="M8 86V68L88 38v48Z" fill={p.cut} />}
      {ART[key]!(p)}
    </svg>
  );
}
