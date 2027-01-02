// Writes apps/web/src/app/palettes.css: every role of globals.css, tinted toward one hue per palette at constant lightness.
// Run: node scripts/palettes.mjs
import { writeFileSync } from 'node:fs';

const SALMON = ['#ffc0b1', '#ff9580', '#cf6852', '#a84834', '#ffe4dd', '#c25f4a', '#6b2a1c'];
/** hue and strength of the tint, lift of the darkest tones, then the objects (see cast.tsx), the accent and the accent as text by day. */
const PALETTES = {
  // The default: black and white lead, salmon marks what matters. The chroma is a trace, enough to take the blue out of the greys.
  ink: { hue: 0, chroma: 1e-7, lift: 0, cast: ['#ffffff', '#dedede', '#9c9c9c', '#676767', '#ffffff', '#858585', '#3c3c3c'], accent: SALMON, day: '#a63c28' },
  // Black and white alone: states are told by weight, fill and words.
  mono: { hue: 0, chroma: 1e-7, lift: 0, mono: true, cast: ['#ffffff', '#dedede', '#9c9c9c', '#676767', '#ffffff', '#858585', '#3c3c3c'], accent: ['#d0d0d0', '#ababab', '#828282', '#5e5e5e', '#ececec', '#777777', '#3a3a3a'] },
  night: { hue: 272, chroma: 0.036, lift: 0.03, cast: ['#ffffff', '#dde2ef', '#8594c0', '#53628f', '#ffffff', '#7f8bb0', '#333e63'], accent: SALMON, day: '#a63c28' },
  plum: { hue: 340, chroma: 0.034, lift: 0.03, cast: ['#ffffff', '#ecdfe5', '#b08aa3', '#7b566f', '#ffffff', '#a3859a', '#4c3345'], accent: ['#ffc6c0', '#ff9a92', '#cc6270', '#9c4155', '#ffe5e2', '#c25c66', '#612536'], day: '#a3364a' },
  clay: { hue: 50, chroma: 0.014, lift: 0.02, cast: ['#fffdf9', '#eee2d6', '#b39a88', '#80685a', '#ffffff', '#a8917f', '#4d3c32'], accent: ['#ffbf9f', '#ff8f66', '#cb6040', '#9d4228', '#ffe3d3', '#bf5a3c', '#63271a'], day: '#9e3f16' },
};

const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const toHex = (c) => `#${c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('')}`;
const lightness = (hex) => { const [r, g, b] = rgb(hex).map(lin); const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt); return 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s; };
const oklch = (L, C, h) => { const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180); const [l, m, s] = [L + 0.3963377774 * a + 0.2158037573 * b, L - 0.1055613458 * a - 0.0638541728 * b, L - 0.0894841775 * a - 1.291485548 * b].map((v) => v ** 3); return toHex([4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(gam)); };
/** Same lightness, toward the hue: full strength in the dark, a hint in the light. */
const tint = (p, hex) => { if (!p.chroma) return hex; const L = lightness(hex); return oklch(L < 0.4 ? L + p.lift * (1 - L) : L, p.chroma * (L < 0.45 ? 1 : L < 0.8 ? 0.7 : 0.28), p.hue); };
const mix = (a, b, t) => toHex(rgb(a).map((v, i) => v * t + rgb(b)[i] * (1 - t)));

const DARK = { base: '#09090b', deep: '#141416', surface: '#1c1c1f', raised: '#26262a', hover: '#313136', line: '#2a2a2d', 'line-strong': '#4a4a50', ink: '#f7f7f8', 'ink-2': '#a1a1a8', 'ink-3': '#8d8d95', bar: '#09090b', control: '#232327', track: '#1a1a1d', thumb: '#3a3a40', 'eval-b': '#2a2a2d', 'stage-2': '#1a1a1d', 'stage-3': '#29292d' };
const LIGHT = { base: '#f0f0f2', raised: '#ebebee', hover: '#dfdfe3', line: '#d8d8dd', 'line-strong': '#b4b4bb', ink: '#09090b', 'ink-2': '#5d5d64', 'ink-3': '#63636a', brand: '#09090b', 'brand-hover': '#2f2f33', bar: '#f0f0f2', control: '#e4e4e8', track: '#e2e2e6', tip: '#09090b', 'eval-b': '#2f2f33', 'stage-2': '#1a1a1d', 'stage-3': '#29292d' };
const STAGE = { ink: '#f7f7f8', 'ink-2': '#a1a1a8', 'ink-3': '#8d8d95', line: '#2a2a2d', 'line-strong': '#4a4a50', base: '#09090b', deep: '#101012', surface: '#171719', raised: '#202023', hover: '#2a2a2d', control: '#202023', track: '#171719', thumb: '#2f2f33' };
const CAST = ['hi', 'lo', 'foot-hi', 'foot-lo', 'edge', 'under', 'foot-under'];

const roles = (p, map) => Object.entries(map).map(([k, v]) => `--color-${k}: ${tint(p, v)};`).join(' ');
const bw = (ink, ground, far, soft) => `--color-accent: ${ink}; --color-accent-hover: ${far}; --color-accent-deep: #8a8a8a; --color-accent-soft: ${soft}; --color-accent-ink: ${ground}; --color-danger: ${ink}; --color-warn: ${ink}; --text-color-accent: ${ink};`;
const NIGHT = bw('#ffffff', '#000000', '#d6d6d6', '#2a2a2a'), DAY = bw('#0a0a0a', '#ffffff', '#333333', '#dcdcdc');
const accent = (p, ground) => p.mono ? NIGHT : `--color-accent: ${p.accent[1]}; --color-accent-hover: ${p.accent[0]}; --color-accent-deep: ${mix(p.accent[1], '#000000', 0.95)}; --color-accent-soft: ${mix(p.accent[1], ground, 0.15)}; --text-color-accent: ${p.accent[1]};`;
const byDay = (p) => p.mono ? DAY : `--color-accent: ${p.accent[1]}; --color-accent-hover: ${mix(p.accent[1], '#000000', 0.92)}; --color-accent-deep: ${mix(p.accent[1], '#000000', 0.95)}; --color-accent-soft: ${mix(p.accent[1], '#ffffff', 0.25)}; --text-color-accent: ${p.day};`;
const css = Object.entries(PALETTES).map(([id, p]) => {
  const at = `:root[data-palette='${id}']`, card = tint(p, '#1a1a1d');
  return `/* ${id} */
${at} { ${CAST.map((k, i) => `--c-${k}: ${p.cast[i]};`).join(' ')} ${CAST.map((k, i) => `--a-${k}: ${p.accent[i]};`).join(' ')} --stage: ${card}; --cut-a: ${tint(p, '#19191c')}; --cut-b: ${tint(p, '#232327')}; --plate: ${tint(p, '#1b1b1e')};${p.mono ? ' --duel: #ababab;' : ''} }
${at}:not([data-theme='light']) { ${roles(p, DARK)} ${accent(p, tint(p, '#1c1c1f'))} --sheet: ${tint(p, '#161618')}; --bar: ${tint(p, '#1b1b1e')}; }
${at}[data-theme='light'] { ${roles(p, LIGHT)} ${byDay(p)} --tile: ${tint(p, '#e4e4e8')}; --tile-hover: ${tint(p, '#d8d8dd')}; }
${at} .stage { ${roles(p, STAGE)} ${accent(p, card)} }
@media (max-width: 899px), (max-height: 500px) { ${at}[data-theme='light'] .game-top:has(.game-foe) { ${roles(p, STAGE)} ${accent(p, card)} } }
`;
}).join('\n');
writeFileSync(new URL('../apps/web/src/app/palettes.css', import.meta.url), `/* Generated by scripts/palettes.mjs: change it there. */\n${css}`);
