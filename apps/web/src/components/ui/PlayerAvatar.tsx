import type { PieceType } from '@roque/chess-core';
import { PieceGlyph } from '@roque/ui/pieces';
import { Portrait } from '@roque/ui/portraits';
import { inkVars } from '@roque/ui/themes';
import { cx } from '@/lib/cx';

/** Plates for piece avatars. */
export const AVATAR_COLORS = { ink: '#18181a', graphite: '#3a3a40', steel: '#8d8d95', silver: '#d2d2d8', salmon: '#ff9580', blush: '#ffd6cc', clay: '#8f3b2a', sand: '#ece4da' } as const;
export type AvatarColor = keyof typeof AVATAR_COLORS;
export const AVATAR_PIECES: PieceType[] = ['n', 'k', 'q', 'r', 'b', 'p'];
/** Plates of earlier versions, kept readable in saved profiles. */
const FORMER: Record<string, AvatarColor> = { forest: 'clay', emerald: 'salmon', mint: 'blush', lime: 'blush', sage: 'blush', sky: 'silver', rose: 'sand', sun: 'salmon', coral: 'salmon', apricot: 'salmon' };
const INK = inkVars() as React.CSSProperties;
/** Dark pieces on a dark plate: lit from the edge, or they would not be seen. */
const LIT = { ...INK, '--bp-body': '#4a4a50', '--bp-body-hi': '#7c7c84', '--bp-foot': '#2c2c31', '--bp-foot-hi': '#4a4a50', '--bp-edge': '#a8a8b0', '--bp-glint': '#a8a8b0', '--bp-foot-glint': '#6c6c74' } as React.CSSProperties;
export const plateVars = (back: AvatarColor) => (back === 'ink' || back === 'graphite' || back === 'clay' ? LIT : INK);

/** "n.b.ink": piece, piece colour, plate. */
export function parseAvatar(avatar: string | null | undefined, name: string): { type: PieceType; color: 'w' | 'b'; back: AvatarColor } {
  const [type, color, plate = ''] = (avatar ?? '').split('.'), back = FORMER[plate] ?? plate;
  if (AVATAR_PIECES.includes(type as PieceType) && (color === 'w' || color === 'b') && back in AVATAR_COLORS) return { type: type as PieceType, color, back: back as AvatarColor };
  let h = 7;
  for (const c of name) h = (h * 31 + c.codePointAt(0)!) >>> 0;
  return { type: AVATAR_PIECES[h % AVATAR_PIECES.length]!, color: 'w', back: (h >> 4) % 2 ? 'graphite' : 'ink' };
}

/** A square plate and one of the signature pieces; computer opponents keep their portrait. */
export function PlayerAvatar({ name, avatar, image, persona, size = 40, online, className }: { name: string; avatar?: string | null; image?: string | null; persona?: string | null; size?: number; online?: boolean; className?: string }) {
  const look = parseAvatar(avatar, name), radius = Math.min(10, Math.max(4, size * 0.16));
  return (
    <span aria-hidden="true" className={cx('hue relative inline-grid shrink-0 place-items-center', className)} style={{ width: size, height: size }}>
      {persona ? <Portrait id={persona} size={size} /> : (
        <span className="grid size-full place-items-center overflow-hidden" style={{ ...plateVars(look.back), borderRadius: radius, background: AVATAR_COLORS[look.back] }}>
          {image ? <img src={image} alt="" width={size} height={size} className="size-full object-cover" /> : <span style={{ width: '80%', height: '80%' }}><PieceGlyph color={look.color} type={look.type} look="roque" simple={size < 56} /></span>}
        </span>
      )}
      {online !== undefined && <span className={cx('absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-base', online ? 'bg-accent' : 'bg-line-strong')} style={{ width: Math.max(10, size * 0.28), height: Math.max(10, size * 0.28) }} />}
    </span>
  );
}
