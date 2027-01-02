'use client';

import { isUsernameAllowed } from '@roque/shared';
import { Copy, Download, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Button, IconButton } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { PageHead } from '@/components/ui/Page';
import { Segmented } from '@/components/ui/Segmented';
import { BigPiece, Stage } from '@/components/ui/Stage';
import { toast } from '@/components/ui/Toast';
import { useT } from '@/i18n';
import type { Messages } from '@/i18n/messages';
import { hasAccount } from '@/lib/supabase';
import { recover, signIn, signUp, type Failure } from './actions';

type Mode = 'create' | 'in' | 'recover';
export const failureText = (t: Messages, code: Failure): string => (code === 'wrong' ? t.account.wrong : t.errors[code] ?? t.errors.other!);

/** One screen for coming in, whichever way. Leads back to where the person was. */
export function AccountView() {
  const t = useT(), a = t.account, router = useRouter(), params = useSearchParams();
  const asked = params.get('next'), next = asked && /^\/(?![/\\])/.test(asked) ? asked : '/profile';
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'in' ? 'in' : 'create');
  const [name, setName] = useState(''), [password, setPassword] = useState(''), [code, setCode] = useState('');
  const [failure, setFailure] = useState<Failure | null>(null), [busy, setBusy] = useState(false), [secret, setSecret] = useState<string | null>(null);
  useEffect(() => { if (hasAccount() && !secret && !busy) router.replace(next); }, [busy, next, router, secret]);

  const clean = name.trim(), badName = failure === 'badName' || failure === 'nameTaken';
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (mode === 'create' && !isUsernameAllowed(clean)) return setFailure('badName');
    setBusy(true);
    setFailure(null);
    const done = mode === 'in' ? await signIn(clean, password) : mode === 'create' ? await signUp(clean, password) : await recover(clean, code, password);
    if (!done.ok) { setBusy(false); return setFailure(done.code); }
    if ('recovery' in done) setSecret(done.recovery as string); else { toast(a.welcome(clean)); router.replace(next); }
    setBusy(false);
  };
  const turn = (to: Mode) => { setMode(to); setFailure(null); };

  return (
    <div className="col pb-12 pt-5 desk:pt-10">
      <PageHead title={secret ? a.codeTitle : mode === 'recover' ? a.recover : a.title} back={mode === 'recover' ? undefined : '/profile'} />
      <div className="duo">
        <Stage cut className="poster max-sm:hidden"><BigPiece type="k" /></Stage>
        {secret ? <Recovery name={clean} code={secret} onDone={() => { toast(a.welcome(clean)); router.replace(next); }} /> : (
          <form onSubmit={(e) => void submit(e)} className="grid content-center gap-5">
            {mode !== 'recover' && <Segmented label={a.title} value={mode} onChange={turn} options={[{ value: 'create', label: a.create }, { value: 'in', label: a.signIn }]} />}
            <p className="max-w-[46ch] text-ink-2">{mode === 'create' ? a.why : mode === 'in' ? a.whyIn : a.recoverHint}</p>
            <Field label={a.name} hint={mode === 'create' ? a.nameHint : undefined} error={badName ? failureText(t, failure!) : null}>{({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} value={name} required maxLength={20} autoComplete="username" autoCapitalize="none" spellCheck={false} onChange={(e) => setName(e.target.value)} />}</Field>
            {mode === 'recover' && <Field label={a.code}>{({ id }) => <Input id={id} value={code} required maxLength={40} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="XXXXX-XXXXX-XXXXX-XXXXX" className="font-mono" onChange={(e) => setCode(e.target.value)} />}</Field>}
            <Password label={mode === 'recover' ? a.newPassword : a.password} value={password} onChange={setPassword} fresh={mode !== 'in'} />
            {failure && !badName && <p role="alert" className="text-small text-danger">{failureText(t, failure)}</p>}
            <Button type="submit" variant="primary" size="xl" disabled={busy || !clean || password.length < 8}>{busy ? a.working : mode === 'create' ? a.create : mode === 'in' ? a.signIn : a.recoverGo}</Button>
            {mode === 'create' ? <p className="text-small text-ink-2">{a.agree} <Link href="/privacy" className="underline decoration-line-strong underline-offset-4 hover:text-ink">{a.rules}</Link>.</p>
              : <button type="button" onClick={() => turn(mode === 'in' ? 'recover' : 'in')} className="min-h-9 justify-self-start rounded-sm font-medium text-ink-2 hover:text-ink">{mode === 'in' ? a.forgot : a.signIn}</button>}
          </form>
        )}
      </div>
    </div>
  );
}

export function Password({ label, value, onChange, fresh }: { label: string; value: string; onChange: (value: string) => void; /** A new one, as opposed to the current one. */ fresh?: boolean }) {
  const t = useT(), [shown, setShown] = useState(false);
  return (
    <Field label={label} hint={fresh ? t.account.passwordHint : undefined}>{({ id, describedBy }) => (
      <span className="relative block"><Input id={id} aria-describedby={describedBy} type={shown ? 'text' : 'password'} value={value} required minLength={8} maxLength={72} autoComplete={fresh ? 'new-password' : 'current-password'} className="pr-12" onChange={(e) => onChange(e.target.value)} /><IconButton label={shown ? t.account.hide : t.account.show} size="sm" side="end" className="!absolute right-1 top-1" onClick={() => setShown(!shown)}>{shown ? <EyeOff size={20} /> : <Eye size={20} />}</IconButton></span>
    )}</Field>
  );
}

/** Shown once: the only key to an account without an email address. */
export function Recovery({ name, code, onDone }: { name: string; code: string; onDone: () => void }) {
  const t = useT(), a = t.account;
  const copy = async () => { await navigator.clipboard.writeText(code); toast(t.common.copied); };
  const save = () => {
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([a.fileText(name, code)], { type: 'text/plain' })), download: `roque-${name}.txt` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  return (
    <div className="grid content-center gap-5">
      <p className="max-w-[46ch] text-ink-2">{a.codeText}</p>
      <output aria-label={a.code} className="sheet block select-all !py-5 text-center font-mono text-[1.25rem] font-medium leading-8 [overflow-wrap:anywhere]">{code}</output>
      <div className="grid grid-cols-2 gap-2"><Button size="bar" icon={<Copy size={16} />} className="min-w-0 !shrink !px-3" onClick={() => void copy()}>{a.copy}</Button><Button size="bar" icon={<Download size={16} />} className="min-w-0 !shrink !px-3" onClick={save}>{t.common.save}</Button></div>
      <Button variant="primary" size="xl" onClick={onDone}>{a.kept}</Button>
    </div>
  );
}
