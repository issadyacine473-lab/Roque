'use client';

import { fileOf, opposite, rankOf, squareAt, squareName, squareShade, type Color, type Move, type PieceType, type Position, type PromotionType, type Square } from '@roque/chess-core';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { PieceGlyph, type PieceStyle } from '../pieces/index.tsx';
import { themeVars, type BoardTheme } from '../themes.ts';
import { Arrows, type Shape } from './Arrows.tsx';
import { screenOf, squareFromPoint } from './geometry.ts';
import { reconcile, type Sprite } from './reconcile.ts';

export interface BoardLabels {
  board: string;
  promote: string;
  empty: string;
  pieces: Record<PieceType, string>;
  colors: Record<Color, string>;
  square: (name: string, content: string) => string;
}

export interface Premove {
  from: Square;
  to: Square;
  promotion?: PromotionType;
}

export interface BoardProps {
  position: Position;
  orientation?: Color;
  /** Side the person controls; `both` for analysis and local play. */
  movable?: Color | 'both' | null;
  onMove?: (move: Move, how: 'drag' | 'click' | 'keyboard') => void;
  lastMove?: { from: Square; to: Square } | null;
  premove?: Premove | null;
  onPremove?: (premove: Premove | null) => void;
  shapes?: readonly Shape[];
  /** Enables right-button (or Shift) drawing. */
  drawable?: boolean;
  /** Omit to inherit the page's theme variables. */
  theme?: BoardTheme;
  look?: PieceStyle;
  coordinates?: 'inside' | 'none';
  showTargets?: boolean;
  animation?: number;
  /** Promotes without asking. Hold Alt to choose anyway. */
  autoPromote?: PromotionType;
  /** Small marker on a square, e.g. a move classification. */
  badge?: { square: Square; node: ReactNode } | null;
  labels: BoardLabels;
  className?: string;
}

const PROMOTIONS: PromotionType[] = ['q', 'n', 'r', 'b'];
const place = (sq: Square, orientation: Color) => {
  const [col, row] = screenOf(sq, orientation);
  return `translate(${col * 100}%, ${row * 100}%)`;
};

export function Board({
  position, orientation = 'w', movable = null, onMove, lastMove, premove, onPremove, shapes, drawable = false,
  theme, look = 'roque', coordinates = 'inside', showTargets = true, animation = 140, autoPromote, badge, labels, className,
}: BoardProps) {
  const root = useRef<HTMLDivElement>(null);
  const sprites = useRef<Sprite[]>([]);
  const [selected, setSelected] = useState<Square | null>(null);
  const [cursor, setCursor] = useState<Square | null>(null);
  const [hover, setHover] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square; premove: boolean } | null>(null);
  const [drawn, setDrawn] = useState<Shape[]>([]);
  const [instantKey, setInstantKey] = useState<number | null>(null);
  const drag = useRef<{ id: number; from: Square; element: HTMLElement; startX: number; startY: number; moved: boolean; wasSelected: boolean } | null>(null);
  const askAnyway = useRef(false);
  const pen = useRef<{ id: number; from: Square } | null>(null);

  const shown = useMemo(() => {
    sprites.current = reconcile(sprites.current, position);
    return sprites.current;
  }, [position]);

  // A new position clears everything tied to the previous one.
  const [lastPosition, setLastPosition] = useState(position);
  if (lastPosition !== position) {
    setLastPosition(position);
    setDrawn([]);
    setPromotion(null);
    if (selected !== null) {
      const piece = position.at(selected);
      const mine = piece && (movable === 'both' ? piece.color === position.turn : piece.color === movable);
      if (!mine) setSelected(null);
    }
  }

  const canMoveNow = useCallback((color: Color) => (movable === 'both' || movable === color) && position.turn === color && Boolean(onMove), [movable, position, onMove]);
  const canPremove = useCallback((color: Color) => movable === color && position.turn !== color && Boolean(onPremove), [movable, position, onPremove]);

  const targets = useMemo(() => {
    if (selected === null) return [];
    const piece = position.at(selected);
    if (!piece) return [];
    if (canMoveNow(piece.color)) return [...new Set(position.legalMoves(selected).flatMap((m) => (m.castle === undefined ? [m.to] : m.to === m.from ? [m.castle] : [m.to, m.castle])))];
    if (canPremove(piece.color)) return premoveTargets(position, selected);
    return [];
  }, [selected, position, canMoveNow, canPremove]);

  const attempt = useCallback((from: Square, to: Square, how: 'drag' | 'click' | 'keyboard'): boolean => {
    const piece = position.at(from);
    if (!piece || from === to) return false;
    if (canMoveNow(piece.color)) {
      const promotes = position.needsPromotion(from, to);
      if (promotes && (!autoPromote || askAnyway.current)) { setPromotion({ from, to, premove: false }); return true; }
      const move = position.resolve(from, to, promotes ? autoPromote : undefined);
      if (!move) return false;
      if (how === 'drag') setInstantKey(sprites.current.find((s) => s.square === from)?.key ?? null);
      else setInstantKey(null);
      setSelected(null);
      onMove!(move, how);
      return true;
    }
    if (canPremove(piece.color) && premoveTargets(position, from).includes(to)) {
      const last = piece.color === 'w' ? 7 : 0;
      if (piece.type === 'p' && rankOf(to) === last) {
        if (autoPromote && !askAnyway.current) onPremove!({ from, to, promotion: autoPromote });
        else setPromotion({ from, to, premove: true });
      }
      else onPremove!({ from, to });
      setSelected(null);
      return true;
    }
    return false;
  }, [position, canMoveNow, canPremove, onMove, onPremove, autoPromote]);

  const choose = (type: PromotionType) => {
    if (!promotion) return;
    if (promotion.premove) onPremove?.({ from: promotion.from, to: promotion.to, promotion: type });
    else {
      const move = position.resolve(promotion.from, promotion.to, type);
      if (move) { setInstantKey(null); onMove?.(move, 'click'); }
    }
    setPromotion(null);
    setSelected(null);
  };

  const at = (event: { clientX: number; clientY: number }) => squareFromPoint(event.clientX, event.clientY, root.current!.getBoundingClientRect(), orientation);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    askAnyway.current = event.altKey;
    if (promotion) return;
    const square = at(event);
    if (square === null) return;
    if (drawable && (event.button === 2 || (event.button === 0 && event.shiftKey))) {
      pen.current = { id: event.pointerId, from: square };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if (event.button === 2) { onPremove?.(null); setSelected(null); return; }
    if (event.button !== 0 || !event.isPrimary) return;
    if (drawn.length) setDrawn([]);
    setCursor(null);
    if (selected !== null && selected !== square && attempt(selected, square, 'click')) return;
    const piece = position.at(square);
    if (premove) onPremove?.(null);
    if (!piece || !(canMoveNow(piece.color) || canPremove(piece.color))) { setSelected(null); return; }
    const element = root.current!.querySelector<HTMLElement>(`[data-square="${square}"]`);
    if (!element) return;
    event.preventDefault();
    root.current!.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, from: square, element, startX: event.clientX, startY: event.clientY, moved: false, wasSelected: selected === square };
    setSelected(square);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    if (!d.moved && Math.hypot(event.clientX - d.startX, event.clientY - d.startY) < 4) return;
    const rect = root.current!.getBoundingClientRect();
    const size = rect.width / 8;
    if (!d.moved) {
      d.moved = true;
      d.element.classList.add('rb-dragging');
      if (event.pointerType === 'touch') d.element.classList.add('rb-lifted');
    }
    const lift = event.pointerType === 'touch' ? size * 0.55 : 0;
    d.element.style.transform = `translate(${event.clientX - rect.left - size / 2}px, ${event.clientY - rect.top - size / 2 - lift}px)`;
    const over = at(event);
    setHover((current) => (current === over ? current : over));
  };

  const release = (element: HTMLElement, square: Square) => {
    element.classList.remove('rb-dragging', 'rb-lifted');
    element.style.transform = place(square, orientation);
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const p = pen.current;
    if (p && p.id === event.pointerId) {
      pen.current = null;
      const to = at(event);
      if (to !== null) {
        const brush = event.altKey ? 'danger' : event.ctrlKey ? 'warning' : 'accent';
        const shape: Shape = to === p.from ? { from: to, brush } : { from: p.from, to, brush };
        setDrawn((list) => (list.some((s) => s.from === shape.from && s.to === shape.to) ? list.filter((s) => s.from !== shape.from || s.to !== shape.to) : [...list, shape]));
      }
      return;
    }
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    setHover(null);
    if (!d.moved) {
      if (d.wasSelected) setSelected(null);
      return;
    }
    const to = at(event);
    const accepted = to !== null && attempt(d.from, to, 'drag');
    d.element.classList.add('rb-instant');
    release(d.element, d.from);
    requestAnimationFrame(() => d.element.classList.remove('rb-instant'));
    if (!accepted && to !== d.from) setSelected(null);
  };

  const onPointerCancel = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d && d.id === event.pointerId) { release(d.element, d.from); drag.current = null; setHover(null); }
    pen.current = null;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const steps: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    if (event.key === 'Escape') {
      if (promotion || selected !== null || premove || cursor !== null) event.stopPropagation();
      setPromotion(null); setSelected(null); setCursor(null); onPremove?.(null);
      return;
    }
    if (movable === null || promotion) return;
    const step = steps[event.key];
    if (step && !event.altKey && !event.ctrlKey && !event.metaKey) {
      // Arrows steer the square cursor only once it has been summoned with Enter or Space.
      if (cursor === null) return;
      event.preventDefault();
      event.stopPropagation();
      const sign = orientation === 'w' ? 1 : -1;
      setCursor(squareAt(Math.min(7, Math.max(0, fileOf(cursor) + step[0] * sign)), Math.min(7, Math.max(0, rankOf(cursor) + step[1] * sign))));
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (cursor === null) { setCursor(selected ?? position.king(movable === 'both' ? position.turn : movable)); return; }
      if (selected !== null && attempt(selected, cursor, 'keyboard')) return;
      const piece = position.at(cursor);
      setSelected(piece && selected !== cursor && (canMoveNow(piece.color) || canPremove(piece.color)) ? cursor : null);
    }
  };

  // Transitions stay off for the piece just dropped, and when the board turns around.
  const previousOrientation = useRef(orientation);
  const [turning, setTurning] = useState(false);
  useLayoutEffect(() => {
    if (previousOrientation.current === orientation) return;
    previousOrientation.current = orientation;
    setTurning(true);
    const frame = requestAnimationFrame(() => setTurning(false));
    return () => cancelAnimationFrame(frame);
  }, [orientation]);
  useEffect(() => {
    if (instantKey === null) return;
    const timer = setTimeout(() => setInstantKey(null), 60);
    return () => clearTimeout(timer);
  }, [instantKey, position]);

  const describe = (sq: Square) => {
    const piece = position.at(sq);
    return labels.square(squareName(sq), piece ? `${labels.pieces[piece.type]} ${labels.colors[piece.color]}` : labels.empty);
  };
  const checked = position.inCheck() ? position.king(position.turn) : null;
  const files = orientation === 'w' ? 'abcdefgh' : 'hgfedcba';
  const ranks = orientation === 'w' ? '87654321' : '12345678';
  const style = { ...(theme ? themeVars(theme) : undefined), '--rb-animation': `${turning ? 0 : animation}ms` } as CSSProperties;
  const allShapes = drawn.length ? [...(shapes ?? []), ...drawn] : (shapes ?? []);

  return (
    <div
      ref={root}
      className={`rb ${movable ? 'rb-interactive' : ''} ${className ?? ''}`}
      style={style}
      role="application"
      aria-label={labels.board}
      aria-roledescription={labels.board}
      tabIndex={movable ? 0 : -1}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onKeyDown={onKeyDown}
      onBlur={() => setCursor(null)}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="rb-squares" aria-hidden="true" />
      {lastMove && [lastMove.from, lastMove.to].map((sq) => <div key={`l${sq}`} className="rb-mark rb-last" style={{ transform: place(sq, orientation) }} />)}
      {premove && [premove.from, premove.to].map((sq) => <div key={`p${sq}`} className="rb-mark rb-premove" style={{ transform: place(sq, orientation) }} />)}
      {selected !== null && <div className="rb-mark rb-selected" style={{ transform: place(selected, orientation) }} />}
      {checked !== null && <div className="rb-mark rb-check" style={{ transform: place(checked, orientation) }} />}
      {hover !== null && targets.includes(hover) && <div className="rb-mark rb-hover" style={{ transform: place(hover, orientation) }} />}
      {coordinates === 'inside' && (
        <div className="rb-coords" aria-hidden="true">
          {[...files].map((f, i) => <span key={f} className={`rb-file ${i % 2 ? 'rb-on-light' : 'rb-on-dark'}`} style={{ left: `${i * 12.5}%` }}>{f}</span>)}
          {[...ranks].map((r, i) => <span key={r} className={`rb-rank ${i % 2 ? 'rb-on-dark' : 'rb-on-light'}`} style={{ top: `${i * 12.5}%` }}>{r}</span>)}
        </div>
      )}
      {shown.map(({ key, piece, square }) => (
        <div key={key} data-square={square} data-piece={piece.color + piece.type} className={`rb-piece ${key === instantKey ? 'rb-instant' : ''} ${promotion?.from === square ? 'rb-hidden' : ''}`} style={{ transform: place(square, orientation) }}>
          <PieceGlyph color={piece.color} type={piece.type} look={look} />
        </div>
      ))}
      {showTargets && targets.map((sq) => (
        <div key={`t${sq}`} className={`rb-target ${position.at(sq) ? 'rb-take' : ''} ${squareShade(sq) ? 'rb-on-light' : 'rb-on-dark'}`} style={{ transform: place(sq, orientation) }} />
      ))}
      <Arrows shapes={allShapes} orientation={orientation} />
      {badge && <div className="rb-badge" style={{ transform: place(badge.square, orientation) }}><span>{badge.node}</span></div>}
      {cursor !== null && <div className="rb-mark rb-cursor" style={{ transform: place(cursor, orientation) }} />}
      {promotion && (
        <PromotionPicker
          to={promotion.to} color={position.at(promotion.from)?.color ?? opposite(position.turn)} orientation={orientation} look={look}
          labels={labels} onPick={choose} onCancel={() => { setPromotion(null); setSelected(null); }}
        />
      )}
      <div className="rb-sr" aria-live="polite">{cursor !== null ? describe(cursor) : ''}</div>
    </div>
  );
}

function PromotionPicker({ to, color, orientation, look, labels, onPick, onCancel }: {
  to: Square; color: Color; orientation: Color; look: PieceStyle; labels: BoardLabels; onPick: (type: PromotionType) => void; onCancel: () => void;
}) {
  const [col, row] = screenOf(to, orientation);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus({ preventScroll: true }), []);
  return (
    <div className="rb-promotion" role="dialog" aria-label={labels.promote} onPointerDown={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onCancel(); }}
      onKeyDown={(e) => {
        const buttons = [...e.currentTarget.querySelectorAll('button')];
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Tab') {
          e.preventDefault(); e.stopPropagation();
          buttons[(index + (e.key === 'ArrowUp' || e.shiftKey ? 3 : 1)) % 4]?.focus();
        } else if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
      }}>
      <div className="rb-promotion-list" style={{ left: `${col * 12.5}%`, ...(row === 0 ? { top: 0 } : { bottom: 0, flexDirection: 'column-reverse' }) }}>
        {PROMOTIONS.map((type, i) => (
          <button key={type} ref={i === 0 ? first : undefined} type="button" aria-label={labels.pieces[type]} onClick={() => onPick(type)}>
            <PieceGlyph color={color} type={type} look={look} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** Every square the piece could reach if the opponent's reply cleared the way. */
export function premoveTargets(position: Position, from: Square): Square[] {
  const piece = position.at(from);
  if (!piece) return [];
  const [f0, r0] = [fileOf(from), rankOf(from)];
  const out: Square[] = [];
  const dir = piece.color === 'w' ? 1 : -1;
  for (let sq = 0; sq < 64; sq++) {
    if (sq === from) continue;
    const df = fileOf(sq) - f0;
    const dr = rankOf(sq) - r0;
    const [af, ar] = [Math.abs(df), Math.abs(dr)];
    const diagonal = af === ar;
    const straight = df === 0 || dr === 0;
    const ok =
      piece.type === 'p' ? (dr === dir && af <= 1) || (df === 0 && dr === 2 * dir && r0 === (piece.color === 'w' ? 1 : 6))
      : piece.type === 'n' ? af * ar === 2
      : piece.type === 'b' ? diagonal
      : piece.type === 'r' ? straight
      : piece.type === 'q' ? diagonal || straight
      : Math.max(af, ar) === 1;
    if (ok) out.push(sq);
  }
  if (piece.type === 'k') for (const side of ['k', 'q'] as const) {
    const rook = position.castlingRook(piece.color, side);
    if (rook !== -1) out.push(rook, squareAt(side === 'k' ? 6 : 2, r0));
  }
  return [...new Set(out)].filter((sq) => sq !== from);
}
