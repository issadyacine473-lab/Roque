import type { Color, PieceType } from '@roque/chess-core';
import { PieceGlyph } from '@roque/ui/pieces';
import { Portrait } from '@roque/ui/portraits';
import { TONES } from './Cover';

/** Spot illustrations for tiles. Each fills the square it is given. */
const shell = 'relative block size-full';

const CELLS: ({ at: number; color: Color; type: PieceType } | { at: number; hot: true; color: Color; type: PieceType })[] = [
  { at: 2, hot: true, color: 'w', type: 'k' }, { at: 1, color: 'w', type: 'p' }, { at: 3, color: 'b', type: 'n' }, { at: 8, color: 'b', type: 'r' },
];
/** A corner of a board with a king in trouble. */
export const PuzzleArt = () => (
  <span className={`${shell} grid grid-cols-3 overflow-hidden rounded-[18%]`}>
    {Array.from({ length: 9 }, (_, i) => {
      const cell = CELLS.find((c) => c.at === i);
      return <span key={i} className="aspect-square p-[7%]" style={{ background: cell && 'hot' in cell ? TONES.coral[1] : i % 2 ? TONES.emerald[1] : TONES.mint[0] }}>{cell && <PieceGlyph color={cell.color} type={cell.type} look="roque" simple />}</span>;
    })}
  </span>
);
export const RushArt = () => (
  <span className={shell}>
    <svg viewBox="0 0 96 96" className="absolute inset-0">
      <g transform="rotate(-8 48 48)">
        <rect x="8" y="8" width="80" height="80" rx="18" fill={TONES.sun[0]} />
        <path d="M8 76.5 88 40v30a18 18 0 0 1-18 18H26A18 18 0 0 1 8 76.5Z" fill={TONES.sun[1]} />
        <path d="M56 17 27 53h17l-5 27 31-38H52Z" fill="#3b2a00" /><path d="M56 17 52 42 27 53Z" fill="#6b4e05" />
      </g>
    </svg>
  </span>
);
export const BotArt = ({ id = 'viktor' }: { id?: string }) => <span className={shell}><Portrait id={id} size="100%" /></span>;
const Disc = ({ bg, color, type, className }: { bg: string; color: Color; type: PieceType; className: string }) => (
  <span className={`absolute grid aspect-square w-[66%] place-items-center rounded-full ${className}`} style={{ background: bg, boxShadow: '0 0 0 4px var(--color-surface)' }}><span className="block w-[74%]"><PieceGlyph color={color} type={type} look="roque" /></span></span>
);
/** Two players face to face. */
export const DuoArt = () => <span className={shell}><Disc bg={TONES.sky[1]} color="w" type="q" className="left-0 top-0" /><Disc bg="var(--color-avatar-ink)" color="b" type="n" className="bottom-0 right-0" /></span>;
export const EndgameArt = () => (
  <span className={`${shell} overflow-hidden rounded-[18%]`} style={{ background: TONES.sky[0] }}>
    <span className="absolute inset-0" style={{ background: TONES.sky[1], clipPath: 'polygon(0 84%, 100% 38%, 100% 100%, 0 100%)' }} />
    <span className="absolute bottom-[8%] left-[4%] block w-[66%]"><PieceGlyph color="w" type="k" look="roque" /></span><span className="absolute bottom-[8%] right-[2%] block w-[48%]"><PieceGlyph color="b" type="p" look="roque" /></span>
  </span>
);
export const HistoryArt = () => (
  <span className={`${shell} overflow-hidden rounded-[18%]`} style={{ background: TONES.forest[0] }}>
    <span className="absolute inset-0" style={{ background: TONES.forest[1], clipPath: 'polygon(0 84%, 100% 38%, 100% 100%, 0 100%)' }} />
    <span className="absolute bottom-[6%] left-[9%] block w-[82%]"><PieceGlyph color="w" type="q" look="roque" /></span>
  </span>
);
