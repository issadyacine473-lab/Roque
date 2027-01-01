import type { ReactNode } from 'react';

/**
 * Opponent portraits. Faces are two planes meeting on a vertical arris, lit
 * from the left like the brand mark; character comes from silhouette alone.
 */
const L = '#D2D2D6', M = '#A6A6AD', D = '#77777F', K = '#4A4A51', N = '#2C2C31', B = '#1E1E22';

const poly = (fill: string, points: string) => <polygon points={points} fill={fill} />;

interface FaceOptions { light?: string; dark?: string; jaw?: number; width?: number; chin?: number }
function Face({ light = L, dark = M, jaw = 39, width = 33, chin = 63 }: FaceOptions) {
  const r = (x: number) => 96 - x;
  return (
    <>
      {poly(K, `41,54 41,71 48,78 55,71 55,54`)}
      {poly(D, `41,54 41,74 48,77 48,62`)}
      {poly(light, `48,20 ${width},28 ${width},45 ${jaw},57 48,${chin}`)}
      {poly(dark, `48,20 ${r(width)},28 ${r(width)},45 ${r(jaw)},57 48,${chin}`)}
      {poly(M, `48,35 44.6,47.5 48,49.5`)}
      {poly(D, `48,35 51,47.5 48,49.5`)}
    </>
  );
}
const Shoulders = ({ left = N, right = B, spread = 14, slope = 78 }: { left?: string; right?: string; spread?: number; slope?: number }) => (
  <>
    {poly(left, `${spread},96 ${spread + 8},${slope} 41,70 48,77 48,96`)}
    {poly(right, `${96 - spread},96 ${88 - spread},${slope} 55,70 48,77 48,96`)}
  </>
);

const ART: Record<string, ReactNode> = {
  arthur: (
    <>
      <Shoulders left={K} right={N} />
      <Face />
      {poly(K, '31,34 30,24 40,15 56,14 66,23 65,34 62,27 44,26 35,29')}
      {poly(N, '56,14 66,23 65,34 62,27 52,26.3')}
      <g fill="none" stroke={N} strokeWidth="1.8"><circle cx="40.6" cy="40" r="5.4" /><circle cx="55.4" cy="40" r="5.4" /><path d="M46 39.4h4M35.2 39l-2.4-1M60.8 39l2.4-1" /></g>
    </>
  ),
  noa: (
    <>
      <Shoulders left={D} right={K} spread={18} slope={80} />
      <Face width={34} jaw={40} chin={62} />
      {poly(N, '30,40 23,33 26,22 33,20 37,11 48,13 57,8 64,16 74,20 72,31 75,40 66,44 63,30 55,26 47,29 40,25 34,31')}
      {poly(K, '30,40 23,33 26,22 33,20 37,11 48,13 47,29 40,25 34,31')}
    </>
  ),
  elena: (
    <>
      {poly(M, '48,12 31,20 26,40 28,68 40,70 40,30')}
      {poly(D, '48,12 65,20 70,40 68,68 56,70 56,30')}
      <Shoulders left={N} right={B} spread={19} slope={81} />
      <Face width={34} jaw={40} chin={62} />
      {poly(L, '48,12 31,20 29,44 35,33 48,21')}
      {poly(M, '48,12 65,20 67,44 61,33 48,21')}
      {poly(K, '38,71 48,80 58,71 58,64 48,72 38,64')}
    </>
  ),
  viktor: (
    <>
      <Shoulders left={K} right={B} spread={6} slope={76} />
      <Face width={32} jaw={36} chin={65} />
      {poly(N, '32,30 33,21 48,15 63,21 64,30 58,24 48,22.5 38,24')}
      {poly(D, '32,44 36,57 48,65 48,55 41,53')}
      {poly(K, '64,44 60,57 48,65 48,55 55,53')}
    </>
  ),
  elias: (
    <>
      <Shoulders left={N} right={B} spread={12} slope={77} />
      <Face width={33} jaw={38} chin={62} />
      {poly(M, '33,44 34,60 48,76 48,54 41,51')}
      {poly(K, '63,44 62,60 48,76 48,54 55,51')}
      {poly(D, '31,30 31,22 38,14 48,12 48,26 36,27')}
      {poly(N, '65,30 65,22 58,14 48,12 48,26 60,27')}
      {poly(K, '30,26 66,26 66,31 30,31')}
    </>
  ),
  akira: (
    <>
      <Shoulders left={B} right={N} spread={17} slope={79} />
      <Face width={34} jaw={41} chin={64} />
      {poly(B, '30,46 28,27 37,13 54,10 67,20 68,46 62,36 60,27 55,37 51,25 44,39 42,27 35,36')}
      {poly(N, '30,46 28,27 37,13 48,11 44,39 42,27 35,36')}
      {poly(D, '40,70 48,77 44,84 36,73')}
    </>
  ),
  sofia: (
    <>
      {poly(M, '40,13 41,5 48,2 48,14')}
      {poly(D, '56,13 55,5 48,2 48,14')}
      <Shoulders left={D} right={K} spread={20} slope={82} />
      <Face width={34} jaw={40} chin={62} />
      {poly(M, '48,12 35,17 31,30 33,38 38,27 48,23')}
      {poly(D, '48,12 61,17 65,30 63,38 58,27 48,23')}
      <circle cx="33.6" cy="50" r="1.5" fill={L} /><circle cx="62.4" cy="50" r="1.5" fill={M} />
    </>
  ),
  architect: (
    <>
      {poly(L, '48,10 30,20 26,96 48,96')}
      {poly(K, '48,10 66,20 70,96 48,96')}
      {poly(B, '29.3,36 48,43 48,47.4 29,40.4')}
      {poly('#3ECF8E', '66.7,36 48,43 48,47.4 67,40.4')}
    </>
  ),
};

export function Portrait({ id, size = 48, className }: { id: string; size?: number; className?: string }) {
  return (
    <svg viewBox="8 1 80 80" width={size} height={size} className={className} aria-hidden="true" style={{ borderRadius: Math.max(8, size * 0.24), background: 'var(--color-portrait, #131316)', flexShrink: 0 }}>
      {ART[id] ?? ART.architect}
    </svg>
  );
}
