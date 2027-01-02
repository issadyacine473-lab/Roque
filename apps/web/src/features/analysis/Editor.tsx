'use client';

import { opposite, Position, squareName, squareShade, type Color, type Piece, type PieceType, type Square } from '@roque/chess-core';
import { PieceGlyph } from '@roque/ui/pieces';
import { ArrowLeft, Eraser } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Button, IconButton } from '@/components/ui/Button';
import { Field, Input, Switch } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { GameLayout } from '@/features/game/GameLayout';
import { useBoardLabels } from '@/features/game/useBoardLabels';
import { useT } from '@/i18n';
import { useSettings } from '@/stores/settings';

type Tool = Piece | 'erase' | null;
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const TYPES: PieceType[] = ['k', 'q', 'r', 'b', 'n', 'p'];

function readBoard(fen: string): (Piece | null)[] {
  const board: (Piece | null)[] = Array.from({ length: 64 }, () => null);
  fen.split(' ')[0]!.split('/').forEach((row, i) => {
    let file = 0;
    for (const c of row) {
      if (/\d/.test(c)) file += Number(c);
      else { const type = c.toLowerCase() as PieceType; if (TYPES.includes(type) && file < 8 && i < 8) board[(7 - i) * 8 + file] = { type, color: c === type ? 'b' : 'w' }; file++; }
    }
  });
  return board;
}
function writeBoard(board: (Piece | null)[]): string {
  return Array.from({ length: 8 }, (_, i) => {
    let out = '', gap = 0;
    for (let f = 0; f < 8; f++) { const p = board[(7 - i) * 8 + f]; if (!p) { gap++; continue; } if (gap) { out += gap; gap = 0; } out += p.color === 'w' ? p.type.toUpperCase() : p.type; }
    return out + (gap || '');
  }).join('/');
}

export function Editor() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const labels = useBoardLabels();
  const look = useSettings((s) => s.pieces);
  const initial = params.get('fen') ?? START;
  const [board, setBoard] = useState(() => readBoard(initial));
  const [turn, setTurn] = useState<Color>(() => (initial.split(' ')[1] === 'b' ? 'b' : 'w'));
  const [rights, setRights] = useState(() => initial.split(' ')[2] ?? '-');
  const [tool, setTool] = useState<Tool>(null);
  const [held, setHeld] = useState<Square | null>(null);
  const [text, setText] = useState<string | null>(null);

  // A castling right only makes sense with king and rook at home.
  const possible = useMemo(() => {
    const is = (sq: number, type: PieceType, color: Color) => board[sq]?.type === type && board[sq]?.color === color;
    return { K: is(4, 'k', 'w') && is(7, 'r', 'w'), Q: is(4, 'k', 'w') && is(0, 'r', 'w'), k: is(60, 'k', 'b') && is(63, 'r', 'b'), q: is(60, 'k', 'b') && is(56, 'r', 'b') };
  }, [board]);
  const castling = (['K', 'Q', 'k', 'q'] as const).filter((r) => possible[r] && rights.includes(r)).join('') || '-';
  const fen = `${writeBoard(board)} ${turn} ${castling} - 0 1`;
  const position = useMemo(() => Position.tryFen(fen), [fen]);
  const valid = position !== null && !position.inCheck(opposite(turn));

  const put = (sq: Square, piece: Piece | null) => setBoard((b) => b.map((p, i) => (i === sq ? piece : p)));
  const press = (sq: Square) => {
    if (tool === 'erase') return put(sq, null);
    if (tool) { const same = board[sq]?.type === tool.type && board[sq]?.color === tool.color; return put(sq, same ? null : tool); }
    if (held === null) { if (board[sq]) setHeld(sq); return; }
    if (held !== sq) setBoard((b) => b.map((p, i) => (i === sq ? b[held]! : i === held ? null : p)));
    setHeld(null);
  };
  const load = (value: string) => { setBoard(readBoard(value)); setTurn(value.split(' ')[1] === 'b' ? 'b' : 'w'); setRights(value.split(' ')[2] ?? '-'); setHeld(null); };
  useEffect(() => { if (text !== null && Position.tryFen(text)) load(text); }, [text]);

  // The trays are squares of the board, so that every set can be told apart on them.
  const tray = (color: Color) => (
    <div className="grid grid-cols-6 overflow-hidden rounded-md" style={{ background: color === 'w' ? 'var(--sq-dark)' : 'var(--sq-light)' }}>
      {TYPES.map((type) => {
        const active = tool !== null && tool !== 'erase' && tool.type === type && tool.color === color;
        return <button key={type} type="button" aria-pressed={active} aria-label={`${t.board.pieces[type]} ${t.board.colors[color]}`} onClick={() => { setHeld(null); setTool(active ? null : { type, color }); }} className="relative mx-auto aspect-square w-full max-w-16 p-0.5 outline-offset-[-3px]">{active && <span className="absolute inset-0 rounded-md" style={{ background: 'var(--sq-select)' }} />}<span className="relative block"><PieceGlyph color={color} type={type} look={look} /></span></button>;
      })}
    </div>
  );
  const body = (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <div className="grid gap-2" role="group" aria-label={t.editor.tray}>{tray('b')}{tray('w')}
        <div className="flex items-center gap-1">
          <IconButton label={t.editor.erase} active={tool === 'erase'} onClick={() => setTool(tool === 'erase' ? null : 'erase')}><Eraser size={20} /></IconButton>
          <Button size="sm" variant="quiet" onClick={() => load('8/8/8/8/8/8/8/8 w - - 0 1')}>{t.editor.clear}</Button>
          <Button size="sm" variant="quiet" onClick={() => load(START)}>{t.editor.start}</Button>
        </div>
      </div>
      <Segmented label={t.editor.turn} value={turn} onChange={setTurn} options={[{ value: 'w', label: `${t.editor.turn} : ${t.common.white}` }, { value: 'b', label: `${t.editor.turn} : ${t.common.black}` }]} />
      {Object.values(possible).some(Boolean) && (
        <div role="group" aria-label={t.editor.castling}>
          {([['K', t.editor.whiteShort], ['Q', t.editor.whiteLong], ['k', t.editor.blackShort], ['q', t.editor.blackLong]] as const).filter(([r]) => possible[r]).map(([r, label]) => <Switch key={r} label={label} checked={rights.includes(r)} onChange={(on) => setRights((v) => (on ? v.replace('-', '') + r : v.replace(r, '') || '-'))} />)}
        </div>
      )}
      <Field label={t.editor.fen} error={valid ? null : t.editor.invalid}>{({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} spellCheck={false} className="font-mono text-small" value={text ?? fen} onFocus={() => setText(fen)} onBlur={() => setText(null)} onChange={(e) => setText(e.target.value)} />}</Field>
      <div className="grid gap-2">
        <Button variant="primary" size="lg" disabled={!valid} onClick={() => router.push(`/analysis?fen=${encodeURIComponent(fen)}`)}>{t.editor.analyse}</Button>
        <Button size="lg" disabled={!valid || !position!.hasLegalMove()} onClick={() => router.push(`/play/computer?fen=${encodeURIComponent(fen)}`)}>{t.editor.play}</Button>
      </div>
    </div>
  );

  return (
    <GameLayout
      fit solo="exercise"
      top={<div className="box-content flex h-12 items-center gap-1 px-2 pt-[env(safe-area-inset-top)] desk:px-0"><Link href="/analysis" aria-label={t.common.back} className="grid size-10 place-items-center rounded-full text-ink transition-colors duration-100 hover:bg-hover desk:-ml-2"><ArrowLeft size={20} /></Link><h1 className="text-section">{t.editor.title}</h1></div>}
      board={
        <div className="grid aspect-square grid-cols-8 overflow-hidden desk:rounded-sm" role="group" aria-label={t.board.label}>
          {Array.from({ length: 64 }, (_, i) => (7 - (i >> 3)) * 8 + (i & 7)).map((sq) => {
            const piece = board[sq];
            return <button key={sq} type="button" aria-label={labels.square(squareName(sq), piece ? `${labels.pieces[piece.type]} ${labels.colors[piece.color]}` : labels.empty)} onClick={() => press(sq)} className="relative outline-offset-[-3px]" style={{ background: squareShade(sq) ? 'var(--sq-light)' : 'var(--sq-dark)' }}>{held === sq && <span className="absolute inset-0" style={{ background: 'var(--sq-select)' }} />}{piece && <span className="absolute inset-0"><PieceGlyph color={piece.color} type={piece.type} look={look} /></span>}</button>;
          })}
        </div>
      }
      bottom={<p className="flex h-12 items-center px-4 text-small text-ink-2 desk:px-0">{t.editor.help}</p>}
      bar={<div className="p-4">{body}</div>}
      side={<div className="scroll-slim -mx-1 min-h-0 flex-1 overflow-y-auto px-1 hand:hidden">{body}</div>}
    />
  );
}
