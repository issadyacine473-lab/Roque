'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { Field, Input } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { BigPiece, Stage } from '@/components/ui/Stage';
import { toast } from '@/components/ui/Toast';
import { useT } from '@/i18n';
import { HANDLE_RE, loadMyAccount, signInWithEmail, signInWithOAuth, signOutAccount, signUpWithEmail, type PublicPlayer } from '@/lib/account';
import { AUTH_PROVIDERS, features } from '@/lib/env';
import { reconnect } from '@/stores/online';

export function AuthView() {
  const t = useT(), a = t.account;
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [handle, setHandle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [account, setAccount] = useState<PublicPlayer | null>(null);

  useEffect(() => {
    if (!features.accounts) return;
    void loadMyAccount().then(setAccount);
  }, []);

  if (!features.accounts) {
    return (
      <div className="mx-auto max-w-[1180px] px-4 pb-12 pt-5 min-[900px]:px-10 min-[900px]:pt-10">
        <h1 className="headline mb-5 text-[2.25rem] min-[900px]:mb-8 min-[900px]:text-display">{a.title}</h1>
        <div className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-10">
          <Stage cut={false} className="h-[264px] rounded-xl min-[900px]:h-[400px]">
            <BigPiece type="k" className="-bottom-[8%] right-[-4%] h-[96%]" />
          </Stage>
          <div className="flex flex-col justify-center gap-5">
            <h2 className="headline text-[1.75rem]">{a.disabled}</h2>
            <p className="max-w-prose text-ink-2">{a.disabledHint}</p>
            <ButtonLink variant="primary" size="xl" href="/play">{t.front.play}</ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null); setNotice(null); setBusy(true);
    try {
      if (mode === 'signIn') {
        const res = await signInWithEmail(email.trim(), password);
        if (res.error) setError(a.failed);
        else { reconnect(); setAccount(await loadMyAccount()); toast(a.profileSynced); }
      } else {
        if (!HANDLE_RE.test(handle.trim())) { setError(a.invalidHandle); return; }
        const res = await signUpWithEmail(email.trim(), password, handle.trim());
        if (res.error) setError(res.error === 'invalidHandle' ? a.invalidHandle : a.failed);
        else if (res.needsConfirmation) setNotice(a.checkInbox);
        else { reconnect(); setAccount(await loadMyAccount()); toast(a.profileSynced); }
      }
    } finally {
      setBusy(false);
    }
  };

  const oauth = AUTH_PROVIDERS.filter((p): p is 'google' | 'github' => p === 'google' || p === 'github');

  if (account) {
    return (
      <div className="mx-auto max-w-[1180px] px-4 pb-12 pt-5 min-[900px]:px-10 min-[900px]:pt-10">
        <h1 className="headline mb-5 text-[2.25rem] min-[900px]:mb-8 min-[900px]:text-display">{a.title}</h1>
        <div className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-10">
          <Stage cut={false} className="h-[264px] rounded-xl min-[900px]:h-[400px]">
            <BigPiece type="k" className="-bottom-[8%] right-[-4%] h-[96%]" />
            <div className="relative flex h-full flex-col justify-end p-5 min-[900px]:p-8">
              <p className="headline text-[2.25rem] min-[900px]:text-[3rem]">@{account.profile.handle}</p>
              <p className="mt-1 text-ink-2">{a.signedInAs(account.profile.handle)}</p>
            </div>
          </Stage>
          <div className="flex flex-col justify-center gap-6">
            {account.ratings.length > 0 && (
              <section>
                <Heading>{a.ratingsOfficial}</Heading>
                <dl className="sheet">{account.ratings.map((r) => (
                  <div key={r.category} className="flex min-h-14 items-center justify-between gap-4">
                    <dt className="text-ink-2">{t.time[r.category] ?? r.category}</dt>
                    <dd className="figure text-[1.5rem]">{Math.round(r.rating)}{r.deviation > 110 ? '?' : ''}</dd>
                  </div>
                ))}</dl>
              </section>
            )}
            <div className="flex flex-wrap gap-3">
              <ButtonLink variant="primary" size="lg" href={`/player?handle=${encodeURIComponent(account.profile.handle)}`}>{t.nav.profile}</ButtonLink>
              <Button variant="secondary" size="lg" onClick={async () => { await signOutAccount(); setAccount(null); reconnect(); }}>{a.signOut}</Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-12 pt-5 min-[900px]:px-10 min-[900px]:pt-10">
      <h1 className="headline mb-5 text-[2.25rem] min-[900px]:mb-8 min-[900px]:text-display">{mode === 'signIn' ? a.signIn : a.signUp}</h1>
      <div className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-10">
        <Stage cut={false} className="h-[220px] rounded-xl min-[900px]:h-[440px]">
          <BigPiece type="n" className="-bottom-[5%] right-[-4%] h-[90%]" />
        </Stage>
        <form onSubmit={(e) => void submit(e)} className="flex flex-col justify-center gap-5">
          <Segmented label={a.title} value={mode} onChange={(m) => { setMode(m); setError(null); setNotice(null); }} options={[{ value: 'signIn', label: a.signIn }, { value: 'signUp', label: a.signUp }]} />
          {mode === 'signUp' && (
            <Field label={a.handle} hint={a.handleHint}>{({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} required value={handle} maxLength={20} autoComplete="username" onChange={(e) => setHandle(e.target.value)} />}</Field>
          )}
          <Field label={a.email}>{({ id }) => <Input id={id} type="email" required value={email} autoComplete="email" onChange={(e) => setEmail(e.target.value)} />}</Field>
          <Field label={a.password}>{({ id }) => <Input id={id} type="password" required minLength={8} value={password} autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'} onChange={(e) => setPassword(e.target.value)} />}</Field>
          {error && <p role="alert" className="text-small text-danger">{error}</p>}
          {notice && <p role="status" className="text-small text-emerald">{notice}</p>}
          <Button type="submit" variant="primary" size="xl" disabled={busy}>{mode === 'signIn' ? a.signIn : a.signUp}</Button>
          {oauth.length > 0 && (
            <div className="grid gap-2">{oauth.map((provider) => (
              <Button key={provider} variant="secondary" size="lg" onClick={() => void signInWithOAuth(provider)}>{a.oauthWith(provider === 'google' ? 'Google' : 'GitHub')}</Button>
            ))}</div>
          )}
        </form>
      </div>
    </div>
  );
}
