import { Position, squareShade, type Color, type Square } from '@roque/chess-core';
import { memo } from 'react';
import { PieceGlyph, type PieceStyle } from '../pieces/index.tsx';

/** A still position for lists and cards. Drawn once, never interactive. */
export const MiniBoard = memo(function MiniBoard({ fen, orientation = 'w', last, look = 'roque', label, className }: { fen: string; orientation?: Color; last?: { from: Square; to: Square } | null; look?: PieceStyle; label?: string; className?: string }) {
  const position = Position.tryFen(fen);
  if (!position) return null;
  const at = (sq: Square) => (orientation === 'w' ? { x: sq & 7, y: 7 - (sq >> 3) } : { x: 7 - (sq & 7), y: sq >> 3 });
  return (
    <div role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={className} style={{ position: 'relative', aspectRatio: '1', overflow: 'hidden', background: 'var(--sq-dark)' }}>
      <svg viewBox="0 0 8 8" shapeRendering="crispEdges" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        {Array.from({ length: 64 }, (_, sq) => squareShade(sq) && <rect key={sq} {...at(sq)} width="1" height="1" fill="var(--sq-light)" />)}
        {last && [last.from, last.to].map((sq) => <rect key={`l${sq}`} {...at(sq)} width="1" height="1" fill="var(--sq-last, var(--sq-select))" />)}
      </svg>
      {position.pieces().map(({ square, piece }) => { const { x, y } = at(square); return <span key={square} style={{ position: 'absolute', width: '12.5%', height: '12.5%', left: `${x * 12.5}%`, top: `${y * 12.5}%` }}><PieceGlyph color={piece.color} type={piece.type} look={look} simple /></span>; })}
    </div>
  );
});
