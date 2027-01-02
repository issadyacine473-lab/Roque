'use client';

import { useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input } from '@/components/ui/Field';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { toast } from '@/components/ui/Toast';
import { useT } from '@/i18n';
import { useIdentity } from '@/stores/identity';
import { useSettings } from '@/stores/settings';
import { failureText, Password, Recovery } from './AccountView';
import { changePassword, deleteAccount, newRecovery, signOut } from './actions';

type Open = 'password' | 'out' | 'remove' | { code: string } | null;

/** Everything about the account itself, at the top of the data settings. */
export function AccountSettings() {
  const t = useT(), a = t.account;
  const signedIn = useIdentity((s) => s.signedIn), { name, avatar } = useSettings();
  const [open, setOpen] = useState<Open>(null), [password, setPassword] = useState(''), [typed, setTyped] = useState(''), [busy, setBusy] = useState(false);
  const close = () => { setOpen(null); setPassword(''); setTyped(''); };
  const run = async (action: () => Promise<void>) => { setBusy(true); await action(); setBusy(false); };
  const fail = (code: Parameters<typeof failureText>[1]) => toast(failureText(t, code), { tone: 'danger' });
  if (!signedIn) return <div className="flex flex-wrap items-center justify-between gap-4 py-4"><p className="max-w-[40ch] text-ink-2">{a.offerText}</p><ButtonLink href="/account?next=/settings" variant="primary">{a.offer}</ButtonLink></div>;
  return (
    <>
      <div className="flex items-center gap-4 py-4"><PlayerAvatar name={name} avatar={avatar} size={48} /><p className="grid min-w-0"><span className="truncate font-semibold">{name}</span><span className="text-small text-ink-2">{a.synced}</span></p></div>
      <div className="flex flex-wrap gap-2 py-4">
        <Button onClick={() => setOpen('password')}>{a.change}</Button>
        <Button disabled={busy} onClick={() => void run(async () => { const done = await newRecovery(); if (done.ok) setOpen({ code: done.recovery }); else fail(done.code); })}>{a.newCode}</Button>
        <Button onClick={() => setOpen('out')}>{a.out}</Button>
        <Button variant="danger" onClick={() => setOpen('remove')}>{a.remove}</Button>
      </div>
      <Dialog open={open === 'password'} onClose={close} title={a.change} footer={<><Button onClick={close}>{t.common.cancel}</Button><Button variant="primary" disabled={busy || password.length < 8} onClick={() => void run(async () => { const done = await changePassword(password); if (!done.ok) return fail(done.code); close(); toast(a.changed); })}>{t.common.save}</Button></>}>
        <Password label={a.newPassword} value={password} onChange={setPassword} fresh />
      </Dialog>
      <Dialog open={typeof open === 'object' && open !== null} onClose={close} title={a.codeTitle}>{typeof open === 'object' && open !== null && <Recovery name={name} code={open.code} onDone={close} />}</Dialog>
      <Dialog open={open === 'out'} onClose={close} title={a.out}>
        <div className="grid gap-5"><p className="text-ink-2">{a.outText}</p><div className="grid gap-2"><Button variant="primary" size="bar" disabled={busy} onClick={() => void run(async () => { await signOut(false); close(); })}>{a.out}</Button><Button size="bar" disabled={busy} onClick={() => void run(() => signOut(true))}>{a.outErase}</Button></div></div>
      </Dialog>
      <Dialog open={open === 'remove'} onClose={close} title={a.remove} footer={<><Button onClick={close}>{t.common.cancel}</Button><Button variant="danger" disabled={busy || typed.trim().toLowerCase() !== name.toLowerCase()} onClick={() => void run(async () => { const done = await deleteAccount(typed.trim()); if (!done.ok) return fail(done.code); close(); toast(a.removed); })}>{a.remove}</Button></>}>
        <div className="grid gap-4"><p className="text-ink-2">{a.removeText}</p><Field label={a.name}>{({ id }) => <Input id={id} value={typed} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={(e) => setTyped(e.target.value)} />}</Field></div>
      </Dialog>
    </>
  );
}
