import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import type { BannerId } from '@/stores/settings';
import { BigPiece, Stage } from './Stage';

export const BANNERS: BannerId[] = ['cut', 'knight', 'board', 'crown', 'salmon'];
/** What opens the last two. `wins` and `streak` are all-time. */
export const unlocked = (id: BannerId, { wins, streak }: { wins: number; streak: number }) => (id === 'crown' ? wins >= 5 : id === 'salmon' ? streak >= 7 : true);

/** A shape in the ground, not an object: names and buttons are read over it. */
const GHOST = 'stand opacity-[0.13] [--tall:1]';

/** The field behind a name: drawn, black, and always cut on the same slope. */
export function Banner({ id, className, children }: { id: BannerId; className?: string; children?: ReactNode }) {
  return (
    <Stage cut={id !== 'salmon' && id !== 'board'} className={className}>
      {id === 'salmon' && <span aria-hidden="true" className="absolute inset-0 -z-10 bg-accent-deep" style={{ clipPath: 'polygon(38% 100%, 100% 20%, 100% 100%)' }} />}
      {id === 'board' && <svg aria-hidden="true" viewBox="0 0 400 200" preserveAspectRatio="xMaxYMid slice" className="absolute inset-0 -z-10 size-full"><g transform="translate(150 -60) skewY(-16)">{Array.from({ length: 40 }, (_, i) => { const x = i % 8, y = Math.floor(i / 8); return (x + y) % 2 ? null : <path key={i} d={`M${x * 52} ${y * 52 + 60}h52v52h-52Z`} fill={y % 2 ? '#202023' : '#2a2a2d'} />; })}</g></svg>}
      {id === 'knight' && <BigPiece type="n" className={GHOST} />}
      {id === 'crown' && <BigPiece type="k" className={GHOST} />}
      {id === 'salmon' && <BigPiece type="q" className={GHOST} />}
      <div className={cx('relative h-full')}>{children}</div>
    </Stage>
  );
}
