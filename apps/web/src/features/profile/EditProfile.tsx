'use client';

import { PieceGlyph } from '@roque/ui/pieces';
import { Shuffle } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input } from '@/components/ui/Field';
import { AVATAR_COLORS, AVATAR_PIECES, parseAvatar, PlayerAvatar, type AvatarColor } from '@/components/ui/PlayerAvatar';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { useSettings } from '@/stores/settings';

const choice = 'grid size-12 place-items-center rounded-full outline-2 outline-offset-2 transition-[outline-color] duration-100';
const BACKS = Object.keys(AVATAR_COLORS) as AvatarColor[];

export function EditProfile({ open, onClose }: { open: boolean; onClose: () => void }) {
  return open ? <Form onClose={onClose} /> : null;
}
function Form({ onClose }: { onClose: () => void }) {
  const t = useT();
  const s = useSettings();
  const [name, setName] = useState(s.name);
  const [look, setLook] = useState(() => parseAvatar(s.avatar, s.name));
  const avatar = `${look.type}.${look.color}.${look.back}`;
  const any = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;
  const save = () => { s.set({ name: name.trim(), avatar }); onClose(); };
  return (
    <Dialog open onClose={onClose} title={t.you.edit} width={440} footer={<><Button variant="quiet" onClick={onClose}>{t.common.cancel}</Button><Button variant="primary" onClick={save}>{t.common.save}</Button></>}>
      <form className="grid gap-6" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="flex items-center gap-4">
          <PlayerAvatar name={name} avatar={avatar} size={88} />
          <Button icon={<Shuffle size={17} strokeWidth={1.9} />} onClick={() => setLook({ type: any(AVATAR_PIECES), color: any(['w', 'b'] as const), back: any(BACKS) })}>{t.common.random}</Button>
        </div>
        <Field label={t.you.name} hint={t.you.nameHint}>{({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} value={name} maxLength={24} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />}</Field>
        <fieldset><legend className="mb-3 text-small text-ink-2">{t.you.avatarPiece}</legend>
          <div className="flex flex-wrap gap-3">{(['w', 'b'] as const).flatMap((color) => AVATAR_PIECES.map((type) => {
            const on = look.type === type && look.color === color;
            return <button key={color + type} type="button" aria-pressed={on} aria-label={`${t.board.pieces[type]} ${t.board.colors[color]}`} onClick={() => setLook({ ...look, type, color })} className={cx(choice, 'size-10', on ? 'outline-emerald' : 'outline-transparent hover:outline-line-strong')} style={{ background: AVATAR_COLORS[look.back] }}><span className="size-7"><PieceGlyph color={color} type={type} simple /></span></button>;
          }))}</div>
        </fieldset>
        <fieldset><legend className="mb-3 text-small text-ink-2">{t.you.avatarColor}</legend>
          <div className="flex flex-wrap gap-3">{BACKS.map((back, i) => <button key={back} type="button" aria-pressed={look.back === back} aria-label={`${t.you.avatarColor} ${i + 1}`} onClick={() => setLook({ ...look, back })} className={cx(choice, 'size-10', look.back === back ? 'outline-emerald' : 'outline-transparent hover:outline-line-strong')} style={{ background: AVATAR_COLORS[back] }} />)}</div>
        </fieldset>
      </form>
    </Dialog>
  );
}
