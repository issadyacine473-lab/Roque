/**
 * Glicko-2 (Glickman, 2013), one game per rating period with fractional periods
 * for inactivity, so a rating moves as soon as a game ends.
 */
export interface Rating {
  rating: number;
  deviation: number;
  volatility: number;
}

export const DEFAULT_RATING: Readonly<Rating> = { rating: 1500, deviation: 350, volatility: 0.06 };
/** Above this deviation the rating is shown as provisional and left out of leaderboards. */
export const PROVISIONAL_DEVIATION = 110;
export const MIN_DEVIATION = 45;
export const MAX_DEVIATION = 350;
export const MIN_RATING = 400;
/** One rating period, in days: a settled 60 RD drifts back to 110 in about a year. */
export const PERIOD_DAYS = 5;

const SCALE = 173.7178;
const TAU = 0.5;
const EPSILON = 1e-6;

const g = (phi: number) => 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI));
const expected = (mu: number, muJ: number, phiJ: number) => 1 / (1 + Math.exp(-g(phiJ) * (mu - muJ)));
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export interface ScoredOpponent {
  rating: number;
  deviation: number;
  /** 1 win, 0.5 draw, 0 loss. */
  score: number;
}

function nextVolatility(phi: number, sigma: number, delta: number, v: number): number {
  const a = Math.log(sigma * sigma);
  const f = (x: number) => {
    const ex = Math.exp(x);
    const d = phi * phi + v + ex;
    return (ex * (delta * delta - d)) / (2 * d * d) - (x - a) / (TAU * TAU);
  };
  let A = a;
  let B: number;
  if (delta * delta > phi * phi + v) B = Math.log(delta * delta - phi * phi - v);
  else {
    let k = 1;
    while (f(a - k * TAU) < 0) k++;
    B = a - k * TAU;
  }
  let fA = f(A);
  let fB = f(B);
  while (Math.abs(B - A) > EPSILON) {
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) { A = B; fA = fB; } else fA /= 2;
    B = C;
    fB = fC;
  }
  return Math.exp(A / 2);
}

/** Full Glicko-2 update against one rating period's opponents. */
export function update(player: Rating, games: readonly ScoredOpponent[]): Rating {
  const mu = (player.rating - 1500) / SCALE;
  const phi = player.deviation / SCALE;
  if (games.length === 0) return { ...player, deviation: Math.min(MAX_DEVIATION, Math.hypot(phi, player.volatility) * SCALE) };
  let inverse = 0;
  let sum = 0;
  for (const game of games) {
    const muJ = (game.rating - 1500) / SCALE;
    const phiJ = game.deviation / SCALE;
    const e = expected(mu, muJ, phiJ);
    inverse += g(phiJ) ** 2 * e * (1 - e);
    sum += g(phiJ) * (game.score - e);
  }
  const v = 1 / inverse;
  const sigma = nextVolatility(phi, player.volatility, v * sum, v);
  const star = Math.hypot(phi, sigma);
  const phiNext = 1 / Math.sqrt(1 / (star * star) + 1 / v);
  return { rating: (mu + phiNext * phiNext * sum) * SCALE + 1500, deviation: phiNext * SCALE, volatility: sigma };
}

/** Uncertainty regained while away. */
export function decay(player: Rating, daysSinceLastGame: number): Rating {
  const phi = player.deviation / SCALE;
  const periods = Math.max(0, daysSinceLastGame) / PERIOD_DAYS;
  return { ...player, deviation: clamp(Math.sqrt(phi * phi + periods * player.volatility ** 2) * SCALE, MIN_DEVIATION, MAX_DEVIATION) };
}

/** Settles one game for both sides from the same pre-game state. `score` is the first player's. */
export function settle(a: Rating, b: Rating, score: number): [Rating, Rating] {
  const bound = (r: Rating): Rating => ({ rating: Math.max(MIN_RATING, r.rating), deviation: clamp(r.deviation, MIN_DEVIATION, MAX_DEVIATION), volatility: clamp(r.volatility, 0.03, 0.1) });
  return [bound(update(a, [{ ...b, score }])), bound(update(b, [{ ...a, score: 1 - score }]))];
}

export const isProvisional = (r: Pick<Rating, 'deviation'>): boolean => r.deviation > PROVISIONAL_DEVIATION;

/** Expected score of `a` against `b`, both uncertainties included. */
export function winExpectancy(a: Rating, b: Rating): number {
  const phi = Math.hypot(a.deviation, b.deviation) / SCALE;
  return 1 / (1 + Math.exp((-g(phi) * (a.rating - b.rating)) / SCALE));
}
