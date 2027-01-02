import { Game, squareShade, type PieceType } from '@roque/chess-core';
import { SYMBOL, WORDMARK } from '@roque/ui/brand';
import { SIGNATURE } from '@roque/ui/pieces';
import { PALETTE_BOARDS, pieceVars, themeVars } from '@roque/ui/themes';
import type { GameRecord } from './storage';
import { useSettings } from '@/stores/settings';

const W = 1080, H = 1350, PAD = 72, BOARD = W - 2 * PAD, TOP = H - PAD - BOARD;

/** What one sends to a friend: how it ended, and the final position, drawn with your own pieces. Always dark, whatever the theme. */
export async function shareCard(game: GameRecord, words: { title: string; line: string; figure?: string; caption?: string }): Promise<Blob> {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!, root = getComputedStyle(document.documentElement);
  const family = root.getPropertyValue('--font-geist-sans') || 'sans-serif', font = (weight: number, size: number) => `${weight} ${size}px ${family}`;
  await Promise.all([document.fonts.load(font(700, 100)), document.fonts.load(font(450, 40))]).catch(() => undefined);
  const { palette, tones } = useSettings.getState();
  const vars = { ...themeVars(PALETTE_BOARDS[palette] ?? PALETTE_BOARDS.ink), ...(tones !== 'board' && pieceVars(tones, game.you ?? 'b')) };
  const color = (name: string) => vars[name]!;

  c.fillStyle = '#0b0b0b'; c.fillRect(0, 0, W, H);
  const draw = (x: number, y: number, scale: number, body: () => void) => { c.save(); c.translate(x, y); c.scale(scale, scale); body(); c.restore(); };
  c.fillStyle = '#f7f7f7';
  draw(PAD - 6, PAD - 12, 0.9, () => { c.fill(new Path2D(SYMBOL.head)); c.fill(new Path2D(SYMBOL.base)); });
  draw(PAD + 66, PAD + 2, 1.35, () => { c.fill(new Path2D(WORDMARK.top)); for (const d of WORDMARK.low) c.fill(new Path2D(d)); });

  const fit = (text: string, weight: number, size: number, room: number) => { do c.font = font(weight, size); while (c.measureText(text).width > room && (size -= 2) > 24); };
  c.textBaseline = 'alphabetic'; c.letterSpacing = '-0.04em';
  let taken = 0;
  if (words.figure) {
    c.textAlign = 'right'; c.font = font(700, 104); taken = c.measureText(words.figure).width + 48; c.fillText(words.figure, W - PAD, 250);
    c.letterSpacing = '0em'; c.fillStyle = '#a3a3a3'; c.font = font(450, 36); c.fillText(words.caption ?? '', W - PAD, 302);
    taken = Math.max(taken, c.measureText(words.caption ?? '').width + 48);
    c.fillStyle = '#f7f7f7'; c.letterSpacing = '-0.04em'; c.textAlign = 'left';
  }
  fit(words.title, 700, 104, BOARD - taken); c.fillText(words.title, PAD - 4, 250);
  c.letterSpacing = '0em'; c.fillStyle = '#a3a3a3'; fit(words.line, 450, 36, BOARD - taken); c.fillText(words.line, PAD, 302);

  const played = Game.fromUci(game.moves, { fen: game.startFen, chess960: game.chess960 }), position = played.positionAt(played.ply), last = played.history.at(-1)?.move;
  const cell = BOARD / 8, at = (sq: number): [number, number] => (game.you === 'b' ? [7 - (sq & 7), sq >> 3] : [sq & 7, 7 - (sq >> 3)]);
  c.save(); c.beginPath(); c.roundRect(PAD, TOP, BOARD, BOARD, 24); c.clip();
  for (let sq = 0; sq < 64; sq++) {
    const [x, y] = at(sq), box = [PAD + x * cell, TOP + y * cell, cell, cell] as const;
    c.fillStyle = color(squareShade(sq) ? '--sq-light' : '--sq-dark'); c.fillRect(...box);
    if (last && (last.from === sq || last.to === sq)) { c.fillStyle = color('--sq-last'); c.fillRect(...box); }
  }
  c.restore();
  for (const { square, piece } of position.pieces()) { const [x, y] = at(square); draw(PAD + x * cell, TOP + y * cell, cell / 87, () => { c.translate(-1.5, -1); drawPiece(c, piece.type, (part) => color(`${piece.color === 'w' ? '--wp' : '--bp'}-${part}`)); }); }
  return new Promise((ok, no) => canvas.toBlob((blob) => (blob ? ok(blob) : no(new Error('no image'))), 'image/png'));
}

/** The signature piece of `PieceGlyph`, on a canvas. */
function drawPiece(c: CanvasRenderingContext2D, type: PieceType, color: (part: string) => string): void {
  const art = SIGNATURE[type], body = new Path2D(art.body), foot = new Path2D(art.foot);
  const shade = (x0: number, y0: number, x1: number, y1: number, from: string, to: string) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, color(from)); g.addColorStop(1, color(to)); return g; };
  c.lineWidth = 3.7; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = color('edge');
  for (const path of [body, foot]) { c.fill(path); c.stroke(path); }
  c.fillStyle = color('glint'); c.fill(body);
  c.save(); c.translate(0.5, 0.62); c.fillStyle = shade(22, 12, 62, 66, 'body-hi', 'body'); c.fill(body); c.restore();
  c.fillStyle = color('foot-glint'); c.fill(foot);
  c.save(); c.translate(0.28, 0.72); c.fillStyle = shade(24, 62, 64, 84, 'foot-hi', 'foot'); c.fill(foot); c.restore();
  if (art.slot) { c.fillStyle = color('edge'); c.fill(new Path2D(art.slot)); }
}
