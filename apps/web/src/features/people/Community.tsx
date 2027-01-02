'use client';

import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Blank, Empty, PageHead } from '@/components/ui/Page';
import { Segmented } from '@/components/ui/Segmented';
import { useLocale, useT } from '@/i18n';
import { rpc } from '@/lib/supabase';
import { ago } from '@/lib/time';
import { useRemote } from '@/lib/useRemote';
import { useIdentity } from '@/stores/identity';
import { ChallengeDialog } from './ChallengeDialog';
import { applaud, GameCards, PersonRow } from './parts';
import type { Friend, GameCard, Person } from './types';

const TABS = ['friends', 'feed', 'live'] as const;
const wait = <div className="grid gap-3" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-16 rounded-lg" />)}</div>;

/** The people you follow, what they played, and who is playing now. */
export function Community() {
  const t = useT(), p = t.people, signedIn = useIdentity((s) => s.signedIn);
  const [tab, setTab] = useState<(typeof TABS)[number]>('friends');
  const [text, setText] = useState(''), query = text.trim();
  return (
    <div className="col pb-12 pt-5 desk:pt-10">
      <PageHead title={t.nav.community} back="/home" root actions={<label className="relative block max-sm:w-[calc(100vw-2*var(--pad))] sm:w-72"><span className="sr-only">{p.search}</span><Search size={20} className="pointer-events-none absolute left-3.5 top-3 text-ink-3" /><Input type="search" value={text} maxLength={20} autoCapitalize="none" autoComplete="off" spellCheck={false} placeholder={p.search} className="!rounded-full pl-11" onChange={(e) => setText(e.target.value)} /></label>} />
      {query.length >= 2 ? <Found query={query} /> : (
        <>
          <Segmented label={t.nav.community} value={tab} onChange={setTab} options={TABS.map((value) => ({ value, label: p[value] }))} className="mb-6 desk:mb-8 desk:max-w-xl" />
          {tab === 'live' ? <Live /> : signedIn === null ? wait : !signedIn ? <Blank piece="k" title={p.needAccount} action={<><ButtonLink variant="primary" size="xl" href="/account?next=/community">{t.account.offer}</ButtonLink><ButtonLink size="xl" href="/play/friend">{p.inviteLink}</ButtonLink></>}>{t.account.offerText}</Blank> : tab === 'friends' ? <Friends /> : <Feed />}
        </>
      )}
    </div>
  );
}

function Found({ query }: { query: string }) {
  const p = useT().people, [settled, settle] = useState(query);
  useEffect(() => { const timer = setTimeout(() => settle(query), 250); return () => clearTimeout(timer); }, [query]);
  const { data } = useRemote<Person[]>('find_players', { q: settled });
  return <div role="status" className="max-w-3xl">{!data ? wait : data.length ? <ul className="sheet">{data.map((person) => <PersonRow key={person.name} {...person} />)}</ul> : <Empty title={p.none} />}</div>;
}

function Friends() {
  const t = useT(), p = t.people, locale = useLocale();
  const { data, failed, reload } = useRemote<Friend[]>('friends'), [to, setTo] = useState<Friend | null>(null);
  useEffect(() => { const timer = setInterval(() => { if (document.visibilityState === 'visible') reload(); }, 30_000); return () => clearInterval(timer); }, [reload]);
  if (!data) return failed ? <Retry run={reload} /> : wait;
  if (!data.length) return <Blank piece="n" title={p.friendsNone} action={<ButtonLink variant="primary" size="xl" href="/play/friend">{p.inviteLink}</ButtonLink>}>{p.friendsNoneText}</Blank>;
  return (
    <div className="max-w-3xl">
      <ul className="sheet">{data.map((f) => <PersonRow key={f.id} name={f.name} avatar={f.avatar} online={f.online} note={f.playing ? p.playing : f.online ? p.online : p.seen(ago(t, locale, f.seen))} aside={f.playing ? <ButtonLink size="sm" href={`/play/online?id=${f.playing}`}>{p.watch}</ButtonLink> : <Button size="sm" onClick={() => setTo(f)}>{p.challenge}</Button>} />)}</ul>
      <div className="mt-5"><ButtonLink href="/play/friend">{p.inviteLink}</ButtonLink></div>
      {to && <ChallengeDialog to={to} onClose={() => setTo(null)} />}
    </div>
  );
}

function Feed() {
  const t = useT(), p = t.people, { data, failed, reload, set } = useRemote<GameCard[]>('feed'), [end, setEnd] = useState(false);
  if (!data) return failed ? <Retry run={reload} /> : wait;
  if (!data.length) return <Blank piece="b" title={p.feedNone} action={<ButtonLink variant="primary" size="xl" href="/rankings">{t.rankings.title}</ButtonLink>}>{p.feedNoneText}</Blank>;
  const older = async () => { const page = await rpc<GameCard[]>('feed', { before: data.at(-1)!.at }).catch(() => []); set((list) => [...list, ...page.filter((g) => !list.some((x) => x.id === g.id))]); if (page.length < 20) setEnd(true); };
  return <div className="max-w-3xl"><GameCards games={data} onLike={(g) => applaud(g, set)} />{!end && data.length >= 20 && <div className="mt-4 text-center"><Button onClick={() => void older()}>{p.more}</Button></div>}</div>;
}

function Live() {
  const t = useT(), p = t.people, { data, failed, reload } = useRemote<GameCard[]>('live_games');
  useEffect(() => { const timer = setInterval(() => { if (document.visibilityState === 'visible') reload(); }, 15_000); return () => clearInterval(timer); }, [reload]);
  if (!data) return failed ? <Retry run={reload} /> : wait;
  if (!data.length) return <Blank piece="r" title={p.liveNone} action={<ButtonLink variant="primary" size="xl" href="/play">{t.front.play}</ButtonLink>}>{p.liveNoneText}</Blank>;
  return <div className="max-w-3xl"><GameCards games={data} /></div>;
}

export function Retry({ run }: { run: () => void }) {
  const t = useT();
  return <Empty title={t.errors.network!} action={<Button onClick={run}>{t.common.retry}</Button>} />;
}
