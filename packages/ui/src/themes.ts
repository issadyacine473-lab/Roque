/** Tones of one side of the signature set. `glint` is the lit bevel. */
export interface Split { body: string; bodyHi: string; foot: string; footHi: string; edge: string; glint: string; footGlint: string }
const split = (bodyHi: string, body: string, footHi: string, foot: string, edge: string, glint: string, footGlint: string): Split => ({ body, bodyHi, foot, footHi, edge, glint, footGlint });

/** Board collections. Every colour a board needs. */
export interface BoardTheme {
  id: string;
  light: string;
  dark: string;
  /** Last move and selection tints, already tuned per square shade. */
  last: string;
  select: string;
  /** Frame of the chosen square, where no colour can tell it apart. */
  ring?: string;
  white: { fill: string; line: string; mark: string };
  black: { fill: string; line: string; mark: string };
  /** Signature set: a body, a foot, and the edge around both. */
  split: { white: Split; black: Split };
}

const graphite = { fill: '#35383A', line: '#16181A', mark: '#A9AEB0' };
const ivory = { fill: '#F5F3EA', line: '#33363A', mark: '#33363A' };

export const THEMES = {
  original: {
    id: 'original', light: '#E8E9EC', dark: '#7B828D', last: 'rgb(255 149 128 / .42)', select: 'rgb(255 149 128 / .62)',
    white: { fill: '#FFFFFF', line: '#16181C', mark: '#16181C' }, black: { fill: '#24262B', line: '#0B0C0E', mark: '#FF9580' },
    split: { white: split('#FFFFFF', '#E9EBEF', '#A4ACB5', '#6F7782', '#101216', '#FFFFFF', '#CDD2D9'), black: split('#FFB3A2', '#FF8B74', '#C9624C', '#9E4330', '#2A0F08', '#FFDCD3', '#E08A76') },
  },
  obsidian: {
    id: 'obsidian', light: '#A3A7AB', dark: '#5E646A', last: 'rgb(160 190 205 / .38)', select: 'rgb(200 215 225 / .45)',
    white: { fill: '#ECEEF0', line: '#1D2023', mark: '#1D2023' }, black: { fill: '#191B1D', line: '#08090A', mark: '#A3A9AE' },
    split: { white: split('#F6F7F8', '#CDD2D7', '#98A0A8', '#6B737B', '#0B0D0F', '#FFFFFF', '#C3C9CF'), black: split('#4A4F55', '#2D3135', '#1A1C1F', '#0C0D0F', '#000000', '#8B929A', '#3E4349') },
  },
  competition: {
    id: 'competition', light: '#ECECEE', dark: '#80808A', last: 'rgb(176 176 184 / .8)', select: 'rgb(176 176 184 / .8)', ring: '#0B0B0D',
    white: { fill: '#FFFFFF', line: '#131315', mark: '#131315' }, black: { fill: '#1B1B1E', line: '#000000', mark: '#A1A1A8' },
    split: { white: split('#FFFFFF', '#E6E6EA', '#B2B2BA', '#84848C', '#0B0B0D', '#FFFFFF', '#D8D8DE'), black: split('#3C3C42', '#1E1E22', '#121214', '#070708', '#000000', '#85858D', '#34343A') },
  },
  sage: {
    id: 'sage', light: '#F1EEE0', dark: '#90A88F', last: 'rgb(242 185 139 / .55)', select: 'rgb(242 185 139 / .78)',
    white: { fill: '#FFFDF4', line: '#2E3A2F', mark: '#2E3A2F' }, black: { fill: '#2B3A30', line: '#121A15', mark: '#A9BFA9' },
    split: { white: split('#FFFEF8', '#EEEADA', '#BFC9AE', '#8E9C80', '#1C261E', '#FFFFFF', '#DFE6D2'), black: split('#4C6654', '#30433A', '#1E2C24', '#111A15', '#070C09', '#8BA592', '#3D5345') },
  },
  apricot: {
    id: 'apricot', light: '#FAF2E6', dark: '#E0A87C', last: 'rgb(72 34 12 / .26)', select: 'rgb(72 34 12 / .42)',
    white: { fill: '#FFFFFF', line: '#3A2618', mark: '#3A2618' }, black: { fill: '#2C211B', line: '#120C08', mark: '#D9B394' },
    split: { white: split('#FFFFFF', '#F4ECE2', '#D9B18F', '#B0855F', '#2A1A0F', '#FFFFFF', '#F0D6BF'), black: split('#54433A', '#332722', '#211813', '#130D0A', '#090504', '#8F7A6E', '#43342C') },
  },
  titanium: {
    id: 'titanium', light: '#CBCFD2', dark: '#868D93', last: 'rgb(242 185 139 / .5)', select: 'rgb(250 215 186 / .75)',
    white: { fill: '#F8F9FA', line: '#1E2226', mark: '#1E2226' }, black: { fill: '#25292D', line: '#0C0E10', mark: '#AAB1B7' },
    split: { white: split('#FFFFFF', '#E0E4E7', '#A6ADB3', '#7A8289', '#101316', '#FFFFFF', '#CDD3D8'), black: split('#4A5157', '#2C3135', '#1A1E21', '#0E1012', '#020303', '#8D969D', '#3C4247') },
  },
  walnut: {
    id: 'walnut', light: '#E3C9A4', dark: '#94643F', last: 'rgb(242 200 110 / .5)', select: 'rgb(246 212 130 / .7)',
    white: { fill: '#FFF8EA', line: '#38220F', mark: '#38220F' }, black: { fill: '#2F1D12', line: '#120904', mark: '#CDA982' },
    split: { white: split('#FFFBF0', '#EFE1C6', '#C79C6C', '#956A40', '#261507', '#FFFFFF', '#E6C79F'), black: split('#5E3F29', '#3A2417', '#23140B', '#130A05', '#080301', '#93704F', '#482E1D') },
  },
  imperial: {
    id: 'imperial', light: '#E9E5DB', dark: '#A79B86', last: 'rgb(201 164 70 / .5)', select: 'rgb(201 164 70 / .7)',
    white: { fill: '#FBF9F3', line: '#5B4A28', mark: '#8A6D33' }, black: { fill: '#2F2A24', line: '#14110D', mark: '#C9A661' },
    split: { white: split('#FFFEFA', '#EAE4D5', '#D9BC7C', '#AD8A45', '#2B2113', '#FFFFFF', '#F0DCAE'), black: split('#4A443C', '#2C2822', '#C6A45C', '#8E6E31', '#120E08', '#7C7264', '#E6CC92') },
  },
  kyoto: {
    id: 'kyoto', light: '#D9C3A0', dark: '#7A5238', last: 'rgb(214 167 72 / .48)', select: 'rgb(226 178 84 / .65)',
    white: { fill: '#F7EFDF', line: '#3F2A1B', mark: '#3F2A1B' }, black: { fill: '#33231A', line: '#150D08', mark: '#C6A88A' },
    split: { white: split('#FFFAEE', '#E8DBC0', '#B98D5E', '#8A6039', '#25160C', '#FFFFFF', '#D9B48B'), black: split('#5C4130', '#3B271B', '#23150D', '#140B06', '#0B0502', '#8E6C55', '#4A3324') },
  },
  emerald: {
    id: 'emerald', light: '#BFD3C5', dark: '#2F6B50', last: 'rgb(222 205 104 / .44)', select: 'rgb(62 207 142 / .6)',
    white: { fill: '#F2F7F3', line: '#16382A', mark: '#16382A' }, black: { fill: '#12261D', line: '#050E0A', mark: '#86B69D' },
    split: { white: split('#FBFFFC', '#DCE9E0', '#7FB79A', '#4C8C6C', '#0A2116', '#FFFFFF', '#AFD6C1'), black: split('#1F4735', '#12301F', '#0A1E14', '#04110A', '#020805', '#4C7F67', '#1E3F30') },
  },
  nordic: {
    id: 'nordic', light: '#EADFC9', dark: '#BF9F74', last: 'rgb(148 168 96 / .5)', select: 'rgb(118 156 96 / .6)',
    white: { fill: '#FFFDF8', line: '#4D3E2A', mark: '#4D3E2A' }, black: { fill: '#40382E', line: '#1E1913', mark: '#C9BAA3' },
    split: { white: split('#FFFFFD', '#F1E9DA', '#D0AE80', '#A98355', '#33281A', '#FFFFFF', '#E8CFA8'), black: split('#6A5C4B', '#4A3F32', '#332A20', '#211A13', '#120D08', '#9A8A76', '#564838') },
  },
  carbon: {
    id: 'carbon', light: '#A2A5A8', dark: '#63676B', last: 'rgb(20 22 28 / .28)', select: 'rgb(255 149 128 / .5)',
    white: { fill: '#F1F2F3', line: '#24272A', mark: '#24272A' }, black: { fill: '#232527', line: '#0C0D0E', mark: '#9CA2A6' },
    split: { white: split('#F7F8F8', '#D3D6D9', '#9DA2A7', '#70757A', '#0D0E0F', '#FFFFFF', '#C6CACD'), black: split('#46494D', '#2B2D30', '#FF9580', '#B04C37', '#060707', '#83888D', '#FFC9BD') },
  },
  royal: {
    id: 'royal', light: '#D6D2C6', dark: '#4A5D86', last: 'rgb(214 184 110 / .5)', select: 'rgb(214 184 110 / .7)',
    white: { fill: '#F8F4E8', line: '#1F2A47', mark: '#1F2A47' }, black: { fill: '#1A2238', line: '#090D18', mark: '#D0B98A' },
    split: { white: split('#FFFCF3', '#E9E2CF', '#D5BC84', '#AB8F52', '#151D33', '#FFFFFF', '#EFDCB2'), black: split('#32436D', '#1E2B4C', '#111A30', '#090F1E', '#04070F', '#6D80AE', '#2C3A5E') },
  },
  first: {
    id: 'first', light: '#F0EFE4', dark: '#5F8F77', last: 'rgb(255 216 92 / .6)', select: 'rgb(255 220 104 / .8)',
    white: ivory, black: graphite,
    split: { white: split('#F7F7F8', '#D9DCE0', '#A4ACB5', '#727A85', '#08170F', '#FFFFFF', '#C9CED4'), black: split('#74F0AE', '#3FD587', '#0E8256', '#02663F', '#031C10', '#C2FBDC', '#57BE93') },
  },
  classic: {
    id: 'classic', light: '#F0D9B5', dark: '#B58863', last: 'rgb(155 199 0 / .41)', select: 'rgb(20 120 60 / .45)',
    white: { fill: '#FFFFFF', line: '#1F1F1F', mark: '#1F1F1F' }, black: { fill: '#2B2B2B', line: '#0B0B0B', mark: '#D8D8D8' },
    split: { white: split('#FFFFFF', '#E6E6E6', '#B4B4B4', '#858585', '#141414', '#FFFFFF', '#D6D6D6'), black: split('#565656', '#373737', '#222222', '#121212', '#000000', '#949494', '#484848') },
  },
} as const satisfies Record<string, BoardTheme>;

/** The ROQUE board of each palette: squares, feet and dark side share its hue. */
export const PALETTE_BOARDS = {
  ink: {
    id: 'ink', light: '#EDEDED', dark: '#868686', last: 'rgb(255 149 128 / .5)', select: 'rgb(255 149 128 / .72)',
    white: { fill: '#FFFFFF', line: '#131313', mark: '#131313' }, black: { fill: '#1B1B1B', line: '#000000', mark: '#A1A1A1' },
    split: { white: split('#FFFFFF', '#E7E7E7', '#B3B3B3', '#808080', '#0B0B0B', '#FFFFFF', '#D8D8D8'), black: split('#3E3E3E', '#1E1E1E', '#121212', '#070707', '#000000', '#868686', '#353535') },
  },
  night: {
    id: 'night', light: '#E6EAF3', dark: '#7383AB', last: 'rgb(255 149 128 / .5)', select: 'rgb(255 149 128 / .72)',
    white: { fill: '#FFFFFF', line: '#16181C', mark: '#16181C' }, black: { fill: '#222C52', line: '#03050D', mark: '#8D9CD0' },
    split: { white: split('#FFFFFF', '#E6EAF4', '#A3B0D2', '#6473A0', '#0C1124', '#FFFFFF', '#CBD4EA'), black: split('#45548A', '#222C52', '#172040', '#0A0F24', '#03050D', '#8D9CD0', '#35427A') },
  },
  plum: {
    id: 'plum', light: '#F4EAED', dark: '#A0839A', last: 'rgb(255 154 146 / .5)', select: 'rgb(255 154 146 / .72)',
    white: { fill: '#FFFFFF', line: '#16181C', mark: '#16181C' }, black: { fill: '#3B2037', line: '#070308', mark: '#B388AA' },
    split: { white: split('#FFFFFF', '#F1E6EB', '#C4A3B7', '#86627A', '#1C0E19', '#FFFFFF', '#E3CBD9'), black: split('#66405E', '#3B2037', '#2A1527', '#150914', '#070308', '#B388AA', '#573550') },
  },
  clay: {
    id: 'clay', light: '#F2E8DD', dark: '#B09381', last: 'rgb(255 143 102 / .5)', select: 'rgb(255 143 102 / .72)',
    white: { fill: '#FFFFFF', line: '#16181C', mark: '#16181C' }, black: { fill: '#35261E', line: '#060302', mark: '#B59A89' },
    split: { white: split('#FFFEFB', '#F1E6DB', '#C9AE9B', '#8E7363', '#1C110B', '#FFFFFF', '#E6D2C4'), black: split('#5F4A3E', '#35261E', '#241811', '#130B07', '#060302', '#9C8070', '#4B372B') },
  },
  mono: {
    id: 'mono', light: '#EDEDED', dark: '#868686', last: 'rgb(178 178 178 / .8)', select: 'rgb(178 178 178 / .8)', ring: '#0A0A0A',
    white: { fill: '#FFFFFF', line: '#131313', mark: '#131313' }, black: { fill: '#1B1B1B', line: '#000000', mark: '#A1A1A1' },
    split: { white: split('#FFFFFF', '#E7E7E7', '#B3B3B3', '#808080', '#0B0B0B', '#FFFFFF', '#D8D8D8'), black: split('#3E3E3E', '#1E1E1E', '#121212', '#070707', '#000000', '#868686', '#353535') },
  },
} satisfies Record<string, BoardTheme>;
export type PaletteId = keyof typeof PALETTE_BOARDS;
export const PALETTE_IDS = Object.keys(PALETTE_BOARDS) as PaletteId[];

export type ThemeId = keyof typeof THEMES;
/** The main collections first, then the older ones. */
export const THEME_IDS: ThemeId[] = ['original', 'competition', 'obsidian', 'sage', 'apricot', 'titanium', 'walnut', 'emerald', 'carbon', 'kyoto', 'imperial', 'nordic', 'royal', 'classic', 'first'];
/** One colour for your pieces, whatever the squares. The other side stays plain, so the two are never mistaken. */
interface PieceColor { fill: string; line: string; mark: string; split: Split }
export const PIECE_COLORS = {
  ink: { fill: '#1B1B1B', line: '#000000', mark: '#A1A1A1', split: split('#3E3E3E', '#1E1E1E', '#121212', '#070707', '#000000', '#868686', '#353535') },
  emerald: { fill: '#17A467', line: '#032014', mark: '#C2FBDC', split: split('#5FE3A1', '#27BE78', '#0B7A4D', '#04573A', '#032014', '#C2FBDC', '#48AE82') },
  salmon: { fill: '#F0745C', line: '#2A0F08', mark: '#FFE4DD', split: split('#FFB3A2', '#FF8B74', '#C9624C', '#9E4330', '#2A0F08', '#FFDCD3', '#E08A76') },
  sapphire: { fill: '#2F62D0', line: '#050D24', mark: '#CFDEFF', split: split('#7FA6FF', '#3F74EA', '#2349A6', '#14307A', '#050D24', '#CFDEFF', '#5D83D6') },
  gold: { fill: '#CF9A2C', line: '#241803', mark: '#FFF1C9', split: split('#FFDF8C', '#E8B443', '#A87820', '#7C5510', '#241803', '#FFF1C9', '#CFA04A') },
} as const satisfies Record<string, PieceColor>;
export type PieceColorId = keyof typeof PIECE_COLORS;
export const PIECE_COLOR_IDS = Object.keys(PIECE_COLORS) as PieceColorId[];

const WHITES = { fill: '#FFFFFF', line: '#131313', mark: '#131313', split: split('#FFFFFF', '#E7E7E7', '#B3B3B3', '#808080', '#0B0B0B', '#FFFFFF', '#D8D8D8') } satisfies PieceColor;
const side = (v: '--wp' | '--bp', c: PieceColor): Record<string, string> => ({ [`${v}-fill`]: c.fill, [`${v}-line`]: c.line, [`${v}-mark`]: c.mark, ...splitVars(v, c.split) });
/** Colours the pieces of `mine`. In your games that is your side; everywhere else, Black. */
export const pieceVars = (id: PieceColorId, mine: 'w' | 'b' = 'b'): Record<string, string> => (mine === 'b' ? { ...side('--wp', WHITES), ...side('--bp', PIECE_COLORS[id]) } : { ...side('--wp', PIECE_COLORS[id]), ...side('--bp', PIECE_COLORS.ink) });

/** Black, white and grey, for pieces used as pictures rather than on a board. */
export const INK_SPLIT: { white: Split; black: Split } = {
  white: split('#FFFFFF', '#CFCFD5', '#8C8C94', '#55555C', '#09090B', '#FFFFFF', '#B6B6BE'),
  black: split('#4C4C53', '#232327', '#2A2A2E', '#131315', '#000000', '#9A9AA3', '#55555C'),
};
export const inkVars = (): Record<string, string> => ({ ...splitVars('--wp', INK_SPLIT.white), ...splitVars('--bp', INK_SPLIT.black) });

/** CSS custom properties consumed by board.css and the piece sprites. */
export function themeVars(theme: BoardTheme, pieces: BoardTheme = theme): Record<string, string> {
  return {
    '--sq-light': theme.light, '--sq-dark': theme.dark, '--sq-last': theme.last, '--sq-select': theme.select, '--sq-ring': theme.ring ?? 'transparent',
    '--wp-fill': pieces.white.fill, '--wp-line': pieces.white.line, '--wp-mark': pieces.white.mark,
    '--bp-fill': pieces.black.fill, '--bp-line': pieces.black.line, '--bp-mark': pieces.black.mark,
    ...splitVars('--wp', pieces.split.white), ...splitVars('--bp', pieces.split.black),
  };
}

const splitVars = (prefix: string, tones: Split): Record<string, string> => ({
  [`${prefix}-body`]: tones.body, [`${prefix}-body-hi`]: tones.bodyHi, [`${prefix}-foot`]: tones.foot, [`${prefix}-foot-hi`]: tones.footHi,
  [`${prefix}-edge`]: tones.edge, [`${prefix}-glint`]: tones.glint, [`${prefix}-foot-glint`]: tones.footGlint,
});
