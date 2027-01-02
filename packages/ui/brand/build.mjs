/** Regenerates every brand asset from symbol.mjs + wordmark.mjs. Run: pnpm brand */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { SYMBOL as S } from './symbol.mjs';
import { WORDMARK as W } from './wordmark.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const brand = `${root}apps/web/public/brand/`;
const icons = `${root}apps/web/public/icons/`;
const app = `${root}apps/web/src/app/`;
for (const dir of [brand, icons, app]) mkdirSync(dir, { recursive: true });

const SALMON = '#FF9580';
const DEEP = '#CF6852';
const INK = { dark: '#F4F4F5', light: '#09090B' };
const svg = (viewBox, body, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${attrs}>${body}</svg>\n`;

const flat = `<path d="${S.head}" fill="${SALMON}"/><path d="${S.base}" fill="${DEEP}"/>`;
const small = `<path d="${S.headSmall}" fill="${SALMON}"/><path d="${S.baseSmall}" fill="${DEEP}"/>`;
const mono = (ink) => `<g fill="${ink}"><path d="${S.head}"/><path d="${S.base}"/></g>`;
/** Head lit and shaded, foot in three steps, lit edges of both, thickness below. */
const COLOUR = ['#FFC0B1', '#FF9580', '#D97862', '#CF6852', '#A84834', '#FFE4DD', '#FFB3A4', '#6B2A1C'];
const SILVER = ['#FFFFFF', '#E6E8EB', '#95A0A8', '#808C95', '#6C7881', '#FFFFFF', '#FFFFFF', '#414B53'];
const inRelief = ([hi, lo, footHi, foot, footLo, edge, footEdge, under]) =>
  '<defs>' +
  `<linearGradient id="h" x1="14" y1="8" x2="42" y2="44" gradientUnits="userSpaceOnUse"><stop stop-color="${hi}"/><stop offset="1" stop-color="${lo}"/></linearGradient>` +
  `<linearGradient id="b" x1="14" y1="36" x2="48" y2="62" gradientUnits="userSpaceOnUse"><stop stop-color="${footHi}"/><stop offset=".55" stop-color="${foot}"/><stop offset="1" stop-color="${footLo}"/></linearGradient>` +
  `<linearGradient id="e" x1="14" y1="4" x2="40" y2="50" gradientUnits="userSpaceOnUse"><stop stop-color="${edge}"/><stop offset="1" stop-color="${lo}"/></linearGradient>` +
  '</defs>' +
  `<g transform="translate(0 1.3)" fill="${under}"><path d="${S.head}"/><path d="${S.base}"/></g>` +
  `<path d="${S.head}" fill="url(#e)"/><path d="${S.base}" fill="${footEdge}"/>` +
  `<path transform="translate(.24 .28)" d="${S.head}" fill="url(#h)"/><path transform="translate(.18 .36)" d="${S.base}" fill="url(#b)"/>`;
const relief = inRelief(COLOUR), silver = inRelief(SILVER);
/** The application icon is black and white, like the navigation. */
const favicon = `<rect width="64" height="64" rx="15" fill="#0C0C0E"/><g transform="translate(9 9) scale(.72)"><path d="${S.headSmall}" fill="#FFFFFF"/><path d="${S.baseSmall}" fill="#95A0A8"/></g>`;
const word = (ink, x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="${W.d}" fill="${ink}"/>`;
const lockupWidth = Math.ceil(70 + W.width * 1.35 + 4);
const lockup = (symbol, ink) => svg(`0 0 ${lockupWidth} 64`, `${symbol}${word(ink, 70, 17, 1.35)}`);

const files = {
  'roque-symbol.svg': svg('0 0 64 64', flat),
  'roque-symbol-small.svg': svg('0 0 64 64', small),
  'roque-symbol-relief.svg': svg('0 0 64 64', relief),
  'roque-symbol-mono-on-dark.svg': svg('0 0 64 64', mono(INK.dark)),
  'roque-symbol-mono-on-light.svg': svg('0 0 64 64', mono(INK.light)),
  'roque-wordmark-on-dark.svg': svg(`0 -1 ${W.width} 26`, `<path d="${W.d}" fill="${INK.dark}"/>`),
  'roque-wordmark-on-light.svg': svg(`0 -1 ${W.width} 26`, `<path d="${W.d}" fill="${INK.light}"/>`),
  'roque-logo-on-dark.svg': lockup(flat, INK.dark),
  'roque-logo-on-light.svg': lockup(flat, INK.light),
  'roque-logo-relief-on-dark.svg': lockup(relief, INK.dark),
};
for (const [name, content] of Object.entries(files)) writeFileSync(brand + name, content);
writeFileSync(`${app}icon.svg`, svg('0 0 64 64', favicon));

/* Application icons: symbol on the product background; maskable keeps an 80% safe zone. */
const tile = (ratio, radius) => {
  const size = 64 * ratio;
  const offset = (64 - size) / 2;
  return svg('0 0 64 64', `<rect width="64" height="64" rx="${radius}" fill="#0C0C0E"/><svg x="${offset}" y="${offset}" width="${size}" height="${size}" viewBox="0 0 64 64">${silver}</svg>`);
};
const png = (source, size, out) => sharp(Buffer.from(source), { density: (72 * size) / 64 }).resize(size, size).png({ compressionLevel: 9 }).toFile(out);
await png(tile(0.66, 14), 192, `${icons}icon-192.png`);
await png(tile(0.66, 14), 512, `${icons}icon-512.png`);
await png(tile(0.54, 0), 512, `${icons}maskable-512.png`);
await png(tile(0.62, 0), 180, `${app}apple-icon.png`);

/* favicon.ico: PNG-in-ICO container, 16/32/48. */
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((size) => sharp(Buffer.from(svg('0 0 64 64', favicon)), { density: (72 * size * 4) / 64 }).resize(size, size).png().toBuffer()));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
images.forEach((image, i) => {
  const at = 6 + 16 * i;
  header.writeUInt8(sizes[i], at);
  header.writeUInt8(sizes[i], at + 1);
  header.writeUInt16LE(1, at + 4);
  header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(image.length, at + 8);
  header.writeUInt32LE(offset, at + 12);
  offset += image.length;
});
writeFileSync(`${app}favicon.ico`, Buffer.concat([header, ...images]));

writeFileSync(
  `${root}packages/ui/src/brand/paths.ts`,
  `// Generated by packages/ui/brand/build.mjs. Do not edit.\n` +
    `export const SYMBOL = ${JSON.stringify(S, null, 2)} as const;\n` +
    `export const WORDMARK = ${JSON.stringify(W, null, 2)} as const;\n`,
);

/* Contact sheet for review. */
const sheet = svg('0 0 520 250', `<rect width="520" height="250" fill="#09090B"/><rect x="0" y="170" width="520" height="80" fill="#fff"/>
<svg x="24" y="24" width="120" height="120" viewBox="0 0 64 64">${relief}</svg>
<svg x="176" y="30" width="${lockupWidth}" height="64" viewBox="0 0 ${lockupWidth} 64">${flat}${word(INK.dark, 70, 17, 1.35)}</svg>
${[48, 32, 24, 16].map((s, i) => `<svg x="${[180, 244, 292, 330][i]}" y="${138 - s}" width="${s}" height="${s}" viewBox="0 0 64 64">${s < 32 ? small : flat}</svg>`).join('')}
<svg x="380" y="90" width="48" height="48" viewBox="0 0 64 64">${mono(INK.dark)}</svg>
<svg x="24" y="182" width="${lockupWidth * 0.85}" height="56" viewBox="0 0 ${lockupWidth} 64">${flat}${word(INK.light, 70, 17, 1.35)}</svg>
<svg x="300" y="186" width="48" height="48" viewBox="0 0 64 64">${mono(INK.light)}</svg>`);
await sharp(Buffer.from(sheet), { density: 220 }).png().toFile(`${root}docs/brand-sheet.png`);
