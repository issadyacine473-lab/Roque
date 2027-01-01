import type { PieceType } from '@roque/chess-core';
import { PieceGlyph } from '@roque/ui/pieces';
import { Portrait } from '@roque/ui/portraits';
import { cx } from '@/lib/cx';

/** Backdrops for piece avatars. The pieces carry their own dark outline, so both colours read on all of them. */
export const AVATAR_COLORS = { ink: 'var(--color-avatar-ink)', forest: '#0f5a40', mint: '#c5f6dd', sky: '#7cc1f5', sun: '#ffd659', coral: '#ff8363', rose: '#ffb4d2', lime: '#cfe97a' } as const;
export type AvatarColor = keyof typeof AVATAR_COLORS;
export const AVATAR_PIECES: PieceType[] = ['n', 'k', 'q', 'r', 'b', 'p'];

/** "n.b.ink": piece, piece colour, backdrop. */
export function parseAvatar(avatar: string | null | undefined, name: string): { type: PieceType; color: 'w' | 'b'; back: AvatarColor } {
  const [type, color, back] = (avatar ?? '').split('.');
  if (AVATAR_PIECES.includes(type as PieceType) && (color === 'w' || color === 'b') && back! in AVATAR_COLORS) return { type: type as PieceType, color, back: back as AvatarColor };
  let h = 7;
  for (const c of name) h = (h * 31 + c.codePointAt(0)!) >>> 0;
  const backs = Object.keys(AVATAR_COLORS) as AvatarColor[];
  return { type: AVATAR_PIECES[h % AVATAR_PIECES.length]!, color: (h >> 4) % 2 ? 'w' : 'b', back: backs[(h >> 6) % backs.length]! };
}

/** A round backdrop and one of the signature pieces; computer opponents keep their portrait. */
export function PlayerAvatar({ name, avatar, image, persona, size = 40, online, className }: { name: string; avatar?: string | null; image?: string | null; persona?: string | null; size?: number; online?: boolean; className?: string }) {
  const look = parseAvatar(avatar, name);
  return (
    <span aria-hidden="true" className={cx('relative inline-grid shrink-0 place-items-center', className)} style={{ width: size, height: size }}>
      <span className="grid size-full place-items-center overflow-hidden rounded-full" style={{ background: AVATAR_COLORS[look.back] }}>
        {persona ? <Portrait id={persona} size={size} /> : image ? <img src={image} alt="" width={size} height={size} className="size-full object-cover" /> : <span style={{ width: '74%', height: '74%' }}><PieceGlyph color={look.color} type={look.type} look="roque" simple={size < 56} /></span>}
      </span>
      {online !== undefined && <span className={cx('absolute bottom-0 right-0 rounded-full border-2 border-surface', online ? 'bg-emerald' : 'bg-line-strong')} style={{ width: Math.max(10, size * 0.28), height: Math.max(10, size * 0.28) }} />}
    </span>
  );
}
