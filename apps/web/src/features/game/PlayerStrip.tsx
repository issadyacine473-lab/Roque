'use client';

import { materialOf, type Color, type Position } from '@roque/chess-core';
import { PieceGlyph } from '@roque/ui/pieces';
import { Portrait } from '@roque/ui/portraits';
import type { ReactNode } from 'react';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { useSettings } from '@/stores/settings';

const INITIAL = { p: 8, n: 2, b: 2, r: 2, q: 1 } as const;

/** Captured pieces, and the material lead. Promotions are netted out so the row never lies. */
export function Captured({ position, color }: { position: Position; color: Color }) {
  const t = useT();
  const look = useSettings((s) => s.pieces);
  const counts = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  for (const { piece } of position.pieces()) if (piece.color !== color && piece.type !== 'k') counts[piece.type]++;
  const { balance } = materialOf(position);
  const lead = color === 'w' ? balance : -balance;
  const taken = (['p', 'n', 'b', 'r', 'q'] as const).flatMap((type) => Array.from({ length: Math.max(0, INITIAL[type] - counts[type]) }, () => type));
  if (!taken.length && lead <= 0) return null;
  return (
    <div className="flex h-4 items-center" aria-label={t.game.captured} role="img">
      {taken.map((type, i) => (
        <span key={`${type}${i}`} className={cx('block size-4', i > 0 && (taken[i - 1] === type ? '-ml-[9px]' : '-ml-0.5'))}><PieceGlyph color={color === 'w' ? 'b' : 'w'} type={type} look={look} simple /></span>
      ))}
      {lead > 0 && <span className="tabular ml-1.5 font-mono text-[11px] leading-none text-ink-3">+{lead}</span>}
    </div>
  );
}

export function Avatar({ name, persona, size = 36 }: { name: string; persona?: string | null; size?: number }) {
  if (persona) return <Portrait id={persona} size={size} />;
  return (
    <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-md bg-raised font-medium text-ink-2" style={{ width: size, height: size, fontSize: size * 0.4 }}>{name.slice(0, 1).toUpperCase()}</span>
  );
}

export function PlayerStrip({ name, persona, rating, provisional, color, position, clock, note, online }: {
  name: string; persona?: string | null; rating?: number; provisional?: boolean; color: Color; position: Position; clock?: ReactNode; note?: ReactNode; online?: boolean;
}) {
  const t = useT();
  return (
    <div className="flex h-12 items-center gap-3 px-3 min-[900px]:px-0">
      <span className="relative">
        <Avatar name={name} persona={persona} />
        {online === false && <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-base bg-ink-3" />}
      </span>
      <div className="grid min-w-0 flex-1 content-center gap-0.5">
        <div className="flex items-baseline gap-2">
          <span className="truncate text-body font-medium">{name}</span>
          {rating !== undefined && <span className="tabular font-mono text-small text-ink-3" title={provisional ? t.game.provisional : undefined}>{rating}{provisional ? '?' : ''}</span>}
        </div>
        <div className="flex h-4 min-w-0 items-center gap-2 empty:hidden"><Captured position={position} color={color} />{note && <span className="truncate text-meta text-ink-3">{note}</span>}</div>
      </div>
      {clock}
    </div>
  );
}
