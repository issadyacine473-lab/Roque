'use client';

import { PieceGlyph } from '@roque/ui/pieces';
import { Lock, Shuffle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Banner, BANNERS, unlocked } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input } from '@/components/ui/Field';
import { AVATAR_COLORS, AVATAR_PIECES, parseAvatar, plateVars, PlayerAvatar, type AvatarColor } from '@/components/ui/PlayerAvatar';
import { toast } from '@/components/ui/Toast';
import { saveProfile, type Profile } from '@/features/account/actions';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { rpc } from '@/lib/supabase';
import { useIdentity } from '@/stores/identity';
import { useSettings } from '@/stores/settings';

const choice = 'grid size-12 place-items-center rounded-md outline-2 outline-offset-2 transition-[outline-color] duration-100';
interface Feats { wins: number; streak: number }
const BACKS = Object.keys(AVATAR_COLORS) as AvatarColor[];

export function EditProfile({ open, onClose, feats }: { open: boolean; onClose: () => void; feats: Feats }) {
  return open ? <Form onClose={onClose} feats={feats} /> : null;
}
function Form({ onClose, feats }: { onClose: () => void; feats: Feats }) {
  const t = useT();
  const s = useSettings();
  const [name, setName] = useState(s.name);
  const [banner, setBanner] = useState(s.banner);
  const [look, setLook] = useState(() => parseAvatar(s.avatar, s.name));
  const avatar = `${look.type}.${look.color}.${look.back}`;
  const any = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;
  const signedIn = useIdentity((i) => i.signedIn), [bio, setBio] = useState('');
  useEffect(() => { if (signedIn) rpc<Profile | null>('my_profile').then((p) => p && setBio(p.bio)).catch(() => undefined); }, [signedIn]);
  const save = async () => {
    if (signedIn && !(await saveProfile(avatar, bio))) { toast(t.errors.network!, { tone: 'danger' }); return; }
    s.set({ name: signedIn ? s.name : name.trim(), avatar, banner });
    onClose();
  };
  return (
    <Dialog open onClose={onClose} title={t.you.edit} width={440} footer={<><Button variant="quiet" onClick={onClose}>{t.common.cancel}</Button><Button variant="primary" onClick={() => void save()}>{t.common.save}</Button></>}>
      <form className="grid gap-6" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <div className="flex items-center gap-4">
          <PlayerAvatar name={name} avatar={avatar} size={88} />
          <Button icon={<Shuffle size={16} />} onClick={() => setLook({ type: any(AVATAR_PIECES), color: any(['w', 'b'] as const), back: any(BACKS) })}>{t.common.random}</Button>
        </div>
        {signedIn ? <Field label={t.account.bio} hint={t.account.bioHint}>{({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} value={bio} maxLength={160} onChange={(e) => setBio(e.target.value)} />}</Field> : <Field label={t.you.name} hint={t.you.nameHint}>{({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} value={name} maxLength={24} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />}</Field>}
        <fieldset><legend className="mb-3 text-small text-ink-2">{t.you.avatarPiece}</legend>
          <div className="flex flex-wrap gap-3">{(['w', 'b'] as const).flatMap((color) => AVATAR_PIECES.map((type) => {
            const on = look.type === type && look.color === color;
            return <button key={color + type} type="button" aria-pressed={on} aria-label={`${t.board.pieces[type]} ${t.board.colors[color]}`} onClick={() => setLook({ ...look, type, color })} className={cx(choice, 'size-10', on ? 'outline-ink' : 'outline-transparent hover:outline-line-strong')} style={{ ...plateVars(look.back), background: AVATAR_COLORS[look.back] }}><span className="size-7"><PieceGlyph color={color} type={type} simple /></span></button>;
          }))}</div>
        </fieldset>
        <fieldset><legend className="mb-3 text-small text-ink-2">{t.you.avatarColor}</legend>
          <div className="flex flex-wrap gap-3">{BACKS.map((back, i) => <button key={back} type="button" aria-pressed={look.back === back} aria-label={`${t.you.avatarColor} ${i + 1}`} onClick={() => setLook({ ...look, back })} className={cx(choice, 'size-10', look.back === back ? 'outline-ink' : 'outline-transparent hover:outline-line-strong')} style={{ background: AVATAR_COLORS[back] }} />)}</div>
        </fieldset>
        <fieldset><legend className="mb-3 text-small text-ink-2">{t.me.banner}</legend>
          <div className="grid grid-cols-2 gap-3">{BANNERS.map((id) => { const free = unlocked(id, feats); return (
            <button key={id} type="button" disabled={!free} aria-pressed={banner === id} onClick={() => setBanner(id)} className="group grid gap-1.5 text-left"><span className={cx('relative block overflow-hidden rounded-md outline-2 outline-offset-2', banner === id ? 'outline-ink' : 'outline-transparent group-enabled:group-hover:outline-line-strong')}><Banner id={id} className={cx('h-16', !free && 'opacity-40')} />{!free && <Lock size={18} className="absolute inset-0 m-auto text-white" />}</span><span className="text-small font-medium">{t.me.banners[id]}{!free && <span className="block font-normal text-ink-2">{t.me.locked[id]}</span>}</span></button>); })}</div>
        </fieldset>
      </form>
    </Dialog>
  );
}
