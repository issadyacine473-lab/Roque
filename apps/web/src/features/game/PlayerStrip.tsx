'use client';

import { materialOf, type Color, type Position } from '@roque/chess-core';
import { PieceGlyph } from '@roque/ui/pieces';
import { Portrait } from '@roque/ui/portraits';
import type { ReactNode } from 'react';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { useSettings } from '@/stores/settings';

const INITIAL = { p: 8, n: 2, b: 2, r: 2, q: 1 };
const count = (position: Position, color: Color) => { const out = { p: 0, n: 0, b: 0, r: 0, q: 0 }; for (const { piece } of position.pieces()) if (piece.color === color && piece.type !== 'k') out[piece.type]++; return out; };

/** Captured pieces, and the material lead. Promotions are netted out so the row never lies. */
export function Captured({ position, start, color }: { position: Position; start?: Position; color: Color }) {
  const t = useT();
  const look = useSettings((s) => s.pieces);
  const other = color === 'w' ? 'b' : 'w', counts = count(position, other), from = start ? count(start, other) : INITIAL;
  const { balance } = materialOf(position);
  const lead = color === 'w' ? balance : -balance;
  const taken = (['p', 'n', 'b', 'r', 'q'] as const).flatMap((type) => Array.from({ length: Math.max(0, from[type] - counts[type]) }, () => type));
  if (!taken.length && lead <= 0) return null;
  return (
    <div className="flex h-4 items-center" aria-label={t.game.captured} role="img">
      {taken.map((type, i) => (
        <span key={`${type}${i}`} className={cx('off-board block size-4', i > 0 && (taken[i - 1] === type ? '-ml-[9px]' : '-ml-0.5'))}><PieceGlyph color={color === 'w' ? 'b' : 'w'} type={type} look={look} simple /></span>
      ))}
      {lead > 0 && <span className="tabular ml-1.5 font-mono text-[11px] leading-none text-ink-3">+{lead}</span>}
    </div>
  );
}

export function PlayerStrip({ name, avatar, persona, rating, provisional, color, position, start, clock, note, online, facing }: {
  name: string; avatar?: string | null; persona?: string | null; rating?: number; provisional?: boolean; color: Color; position: Position; /** Where the game began, when it was not the usual position. */ start?: Position; clock?: ReactNode; note?: ReactNode; online?: boolean; /** Phone only: this opponent stands across the board and takes the room there is. */ facing?: boolean;
}) {
  const t = useT();
  const strip = (
    <div className={cx('flex items-center gap-3 px-3 desk:h-12 desk:px-0', facing ? 'game-foe-in' : 'h-16')}>
      {facing && persona && <Portrait id={persona} size="100%" bare relief className="game-foe-art" />}
      {persona ? <span className={facing ? 'hand:hidden' : undefined}><Portrait id={persona} size={38} /></span> : <PlayerAvatar name={name} avatar={avatar} size={38} online={online} />}
      <div className={cx('grid min-w-0 flex-1 content-center gap-0.5', facing && 'game-foe-text')}>
        <div className="flex items-baseline gap-2">
          <span className={cx('truncate font-semibold', facing && 'game-foe-name')}>{name}</span>
          {rating !== undefined && <span className="tabular text-small text-ink-2" title={provisional ? t.game.provisional : undefined}>{provisional && '≈ '}{rating}</span>}
        </div>
        <div className={cx('flex min-h-4 min-w-0 items-center gap-x-2 empty:hidden', facing && 'game-foe-note')}>{note && <span className={cx('truncate text-meta text-ink-2', facing && 'max-w-full', !facing && 'order-2')}>{note}</span>}<Captured position={position} start={start} color={color} /></div>
      </div>
      {facing ? <div className="game-foe-clock">{clock}</div> : clock}
    </div>
  );
  return facing ? <div className="game-foe">{strip}</div> : strip;
}
