/** Tones of one side of the signature set. `glint` is the lit bevel. */
export interface Split { body: string; bodyHi: string; foot: string; footHi: string; edge: string; glint: string; footGlint: string }
const split = (bodyHi: string, body: string, footHi: string, foot: string, edge: string, glint: string, footGlint: string): Split => ({ body, bodyHi, foot, footHi, edge, glint, footGlint });

/** Board collections. Every colour a board needs, for the 2D and 3D views alike. */
export interface BoardTheme {
  id: string;
  light: string;
  dark: string;
  /** Last move and selection tints, already tuned per square shade. */
  last: string;
  select: string;
  white: { fill: string; line: string; mark: string };
  black: { fill: string; line: string; mark: string };
  /** Signature set: a body, a foot, and the edge around both. */
  split: { white: Split; black: Split };
  /** 3D material hints. */
  material: { frame: string; roughness: number; metalness: number; pieceRoughness: number; pieceMetalness: number; clearcoat: number };
}

const graphite = { fill: '#35383A', line: '#16181A', mark: '#A9AEB0' };
const ivory = { fill: '#F5F3EA', line: '#33363A', mark: '#33363A' };

export const THEMES = {
  original: {
    id: 'original', light: '#DEDCCF', dark: '#587264', last: 'rgb(206 184 96 / .5)', select: 'rgb(226 206 128 / .72)',
    white: ivory, black: graphite,
    split: { white: split('#F7F7F8', '#D9DCE0', '#A4ACB5', '#727A85', '#08170F', '#FFFFFF', '#C9CED4'), black: split('#74F0AE', '#3FD587', '#0E8256', '#02663F', '#031C10', '#C2FBDC', '#57BE93') },
    material: { frame: '#1E2421', roughness: 0.62, metalness: 0, pieceRoughness: 0.38, pieceMetalness: 0, clearcoat: 0.25 },
  },
  obsidian: {
    id: 'obsidian', light: '#A3A7AB', dark: '#5E646A', last: 'rgb(160 190 205 / .38)', select: 'rgb(200 215 225 / .45)',
    white: { fill: '#ECEEF0', line: '#1D2023', mark: '#1D2023' }, black: { fill: '#191B1D', line: '#08090A', mark: '#A3A9AE' },
    split: { white: split('#F6F7F8', '#CDD2D7', '#98A0A8', '#6B737B', '#0B0D0F', '#FFFFFF', '#C3C9CF'), black: split('#4A4F55', '#2D3135', '#1A1C1F', '#0C0D0F', '#000000', '#8B929A', '#3E4349') },
    material: { frame: '#0E0F11', roughness: 0.25, metalness: 0.35, pieceRoughness: 0.22, pieceMetalness: 0.55, clearcoat: 0.6 },
  },
  imperial: {
    id: 'imperial', light: '#E9E5DB', dark: '#A79B86', last: 'rgb(201 164 70 / .5)', select: 'rgb(201 164 70 / .7)',
    white: { fill: '#FBF9F3', line: '#5B4A28', mark: '#8A6D33' }, black: { fill: '#2F2A24', line: '#14110D', mark: '#C9A661' },
    split: { white: split('#FFFEFA', '#EAE4D5', '#D9BC7C', '#AD8A45', '#2B2113', '#FFFFFF', '#F0DCAE'), black: split('#4A443C', '#2C2822', '#C6A45C', '#8E6E31', '#120E08', '#7C7264', '#E6CC92') },
    material: { frame: '#3A3022', roughness: 0.18, metalness: 0.05, pieceRoughness: 0.2, pieceMetalness: 0.1, clearcoat: 0.8 },
  },
  kyoto: {
    id: 'kyoto', light: '#D9C3A0', dark: '#7A5238', last: 'rgb(214 167 72 / .48)', select: 'rgb(226 178 84 / .65)',
    white: { fill: '#F7EFDF', line: '#3F2A1B', mark: '#3F2A1B' }, black: { fill: '#33231A', line: '#150D08', mark: '#C6A88A' },
    split: { white: split('#FFFAEE', '#E8DBC0', '#B98D5E', '#8A6039', '#25160C', '#FFFFFF', '#D9B48B'), black: split('#5C4130', '#3B271B', '#23150D', '#140B06', '#0B0502', '#8E6C55', '#4A3324') },
    material: { frame: '#2B1A10', roughness: 0.7, metalness: 0, pieceRoughness: 0.5, pieceMetalness: 0, clearcoat: 0.15 },
  },
  emerald: {
    id: 'emerald', light: '#BFD3C5', dark: '#2F6B50', last: 'rgb(222 205 104 / .44)', select: 'rgb(62 207 142 / .6)',
    white: { fill: '#F2F7F3', line: '#16382A', mark: '#16382A' }, black: { fill: '#12261D', line: '#050E0A', mark: '#86B69D' },
    split: { white: split('#FBFFFC', '#DCE9E0', '#7FB79A', '#4C8C6C', '#0A2116', '#FFFFFF', '#AFD6C1'), black: split('#1F4735', '#12301F', '#0A1E14', '#04110A', '#020805', '#4C7F67', '#1E3F30') },
    material: { frame: '#0F2A1E', roughness: 0.3, metalness: 0.1, pieceRoughness: 0.25, pieceMetalness: 0.15, clearcoat: 0.6 },
  },
  nordic: {
    id: 'nordic', light: '#EADFC9', dark: '#BF9F74', last: 'rgb(148 168 96 / .5)', select: 'rgb(118 156 96 / .6)',
    white: { fill: '#FFFDF8', line: '#4D3E2A', mark: '#4D3E2A' }, black: { fill: '#40382E', line: '#1E1913', mark: '#C9BAA3' },
    split: { white: split('#FFFFFD', '#F1E9DA', '#D0AE80', '#A98355', '#33281A', '#FFFFFF', '#E8CFA8'), black: split('#6A5C4B', '#4A3F32', '#332A20', '#211A13', '#120D08', '#9A8A76', '#564838') },
    material: { frame: '#8E7350', roughness: 0.75, metalness: 0, pieceRoughness: 0.6, pieceMetalness: 0, clearcoat: 0.05 },
  },
  carbon: {
    id: 'carbon', light: '#A2A5A8', dark: '#63676B', last: 'rgb(62 207 142 / .3)', select: 'rgb(62 207 142 / .5)',
    white: { fill: '#F1F2F3', line: '#24272A', mark: '#24272A' }, black: { fill: '#232527', line: '#0C0D0E', mark: '#9CA2A6' },
    split: { white: split('#F7F8F8', '#D3D6D9', '#9DA2A7', '#70757A', '#0D0E0F', '#FFFFFF', '#C6CACD'), black: split('#46494D', '#2B2D30', '#3ECF8E', '#1F8F5F', '#060707', '#83888D', '#9AEBC4') },
    material: { frame: '#17181A', roughness: 0.45, metalness: 0.3, pieceRoughness: 0.4, pieceMetalness: 0.35, clearcoat: 0.2 },
  },
  royal: {
    id: 'royal', light: '#D6D2C6', dark: '#4A5D86', last: 'rgb(214 184 110 / .5)', select: 'rgb(214 184 110 / .7)',
    white: { fill: '#F8F4E8', line: '#1F2A47', mark: '#1F2A47' }, black: { fill: '#1A2238', line: '#090D18', mark: '#D0B98A' },
    split: { white: split('#FFFCF3', '#E9E2CF', '#D5BC84', '#AB8F52', '#151D33', '#FFFFFF', '#EFDCB2'), black: split('#32436D', '#1E2B4C', '#111A30', '#090F1E', '#04070F', '#6D80AE', '#2C3A5E') },
    material: { frame: '#131B30', roughness: 0.35, metalness: 0.1, pieceRoughness: 0.28, pieceMetalness: 0.12, clearcoat: 0.5 },
  },
  classic: {
    id: 'classic', light: '#F0D9B5', dark: '#B58863', last: 'rgb(155 199 0 / .41)', select: 'rgb(20 120 60 / .45)',
    white: { fill: '#FFFFFF', line: '#1F1F1F', mark: '#1F1F1F' }, black: { fill: '#2B2B2B', line: '#0B0B0B', mark: '#D8D8D8' },
    split: { white: split('#FFFFFF', '#E6E6E6', '#B4B4B4', '#858585', '#141414', '#FFFFFF', '#D6D6D6'), black: split('#565656', '#373737', '#222222', '#121212', '#000000', '#949494', '#484848') },
    material: { frame: '#5A3B22', roughness: 0.6, metalness: 0, pieceRoughness: 0.45, pieceMetalness: 0, clearcoat: 0.2 },
  },
} as const satisfies Record<string, BoardTheme>;

export type ThemeId = keyof typeof THEMES;
export const THEME_IDS = Object.keys(THEMES) as ThemeId[];

/** CSS custom properties consumed by board.css and the piece sprites. */
export function themeVars(theme: BoardTheme): Record<string, string> {
  return {
    '--sq-light': theme.light, '--sq-dark': theme.dark, '--sq-last': theme.last, '--sq-select': theme.select,
    '--wp-fill': theme.white.fill, '--wp-line': theme.white.line, '--wp-mark': theme.white.mark,
    '--bp-fill': theme.black.fill, '--bp-line': theme.black.line, '--bp-mark': theme.black.mark,
    ...splitVars('--wp', theme.split.white), ...splitVars('--bp', theme.split.black),
  };
}

const splitVars = (prefix: string, tones: Split): Record<string, string> => ({
  [`${prefix}-body`]: tones.body, [`${prefix}-body-hi`]: tones.bodyHi, [`${prefix}-foot`]: tones.foot, [`${prefix}-foot-hi`]: tones.footHi,
  [`${prefix}-edge`]: tones.edge, [`${prefix}-glint`]: tones.glint, [`${prefix}-foot-glint`]: tones.footGlint,
});
