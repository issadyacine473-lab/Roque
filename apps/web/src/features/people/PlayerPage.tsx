'use client';

import { RATING_CATEGORIES } from '@roque/shared';
import { MoreHorizontal } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Textarea } from '@/components/ui/Field';
import { Lost } from '@/components/ui/Lost';
import { Menu } from '@/components/ui/Menu';
import { Empty, PageHead } from '@/components/ui/Page';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { Segmented } from '@/components/ui/Segmented';
import { toast } from '@/components/ui/Toast';
import { useLocale, useT } from '@/i18n';
import { rpc } from '@/lib/supabase';
import { usePath } from '@/lib/usePath';
import { useRemote } from '@/lib/useRemote';
import { useIdentity } from '@/stores/identity';
import { ChallengeDialog } from './ChallengeDialog';
import { applaud, GameCards, playerHref, ratingText } from './parts';
import type { GameCard, PublicPlayer } from './types';

const REASONS = ['cheating', 'name', 'behaviour', 'other'] as const;

/** The name comes from the address, not from the route: a static site has one page for all players. */
export function PlayerPage() {
  const name = decodeURIComponent(usePath().split('/')[2] ?? '');
  useEffect(() => { document.title = `${name} · ROQUE`; }, [name]);
  return <Player key={name} name={name} />;
}

/** What everyone can see of a player. */
function Player({ name }: { name: string }) {
  const t = useT(), p = t.people, locale = useLocale(), router = useRouter();
  const { data: player, failed, reload, set } = useRemote<PublicPlayer | null>('player', { n: name });
  const games = useRemote<GameCard[]>('player_games', { n: name });
  const me = useIdentity((s) => s.me), signedIn = useIdentity((s) => s.signedIn);
  const [more, setMore] = useState<GameCard[]>([]), [end, setEnd] = useState(false), [inviting, setInviting] = useState(false), [asking, setAsking] = useState<'block' | 'report' | null>(null);
  const [reason, setReason] = useState<(typeof REASONS)[number]>('cheating'), [details, setDetails] = useState('');
  if (player === null) return <Lost title={p.none} />;
  if (!player) return failed ? <Lost retry={reload} /> : <div className="col h-[900px] pt-5" aria-busy="true"><div className="skeleton h-60 rounded-xl desk:h-72" /></div>;

  const own = me?.id === player.id, { you } = player, list = [...(games.data ?? []), ...more];
  const act = async (run: () => Promise<unknown>, said?: string) => { try { await run(); reload(); if (said) toast(said); } catch { toast(t.errors.other!, { tone: 'danger' }); } };
  const needAccount = () => router.push(`/account?next=${encodeURIComponent(playerHref(player.name))}`);
  const follow = () => { if (!signedIn) return needAccount(); set((d) => d && { ...d, followers: d.followers + (you.follows ? -1 : 1), you: { ...d.you, follows: !you.follows } }); void act(() => rpc('follow', { n: player.name, yes: !you.follows })); };
  const older = async () => { const page = await rpc<GameCard[]>('player_games', { n: name, before: list.at(-1)!.at }).catch(() => []); setMore([...more, ...page.filter((g) => !list.some((x) => x.id === g.id))]); if (page.length < 20) setEnd(true); };
  const rated = RATING_CATEGORIES.filter((c) => player.ratings[c]);
  return (
    <div className="col pb-12 pt-5 desk:pt-10">
      <PageHead title={player.name} back="/community" className="sr-only" />
      <Banner id="cut" className="rounded-xl">
        <div className="flex min-h-60 flex-col justify-between gap-8 p-4 min-[700px]:p-7 desk:min-h-72">
          <div className="flex min-h-11 justify-end gap-2">{!own && signedIn && (
            <Menu label={t.game.options} trigger={(props) => <Button variant="secondary" aria-label={t.game.options} className="px-3" {...props}><MoreHorizontal size={20} /></Button>} items={[
              { label: you.blocks ? p.unblock : p.block, onSelect: () => (you.blocks ? void act(() => rpc('block', { n: player.name, yes: false })) : setAsking('block')) }, { label: p.report, onSelect: () => setAsking('report'), danger: true },
            ]} />)}</div>
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="flex min-w-0 items-end gap-4 desk:gap-6">
              <PlayerAvatar name={player.name} avatar={player.avatar} size={88} online={player.online} />
              <div className="min-w-0 pb-1"><p aria-hidden="true" className="headline break-words text-[2rem] desk:text-[3.25rem]">{player.name}</p><p className="mt-1 text-small text-ink-2">{[player.playing ? p.playing : player.online && p.online, p.followers(player.followers), you.followed && p.follows].filter(Boolean).map((x, i) => (i ? String(x).charAt(0).toLowerCase() + String(x).slice(1) : x)).join(', ')}</p></div>
            </div>
            <div className="flex gap-2">{own ? <ButtonLink href="/profile">{t.nav.profile}</ButtonLink> : !you.blocks && <><Button variant="primary" onClick={() => (signedIn ? setInviting(true) : needAccount())}>{p.challenge}</Button><Button aria-pressed={you.follows} onClick={follow}>{you.follows ? p.following : p.follow}</Button></>}</div>
          </div>
        </div>
      </Banner>
      {(player.bio || player.playing) && <div className="mt-6 flex flex-wrap items-center justify-between gap-4">{player.bio && <p className="max-w-prose text-[1.0625rem] text-ink-2 [overflow-wrap:anywhere]">{player.bio}</p>}{player.playing && !own && <ButtonLink href={`/play/online?id=${player.playing}`}>{p.watch}</ButtonLink>}</div>}
      <div className="mt-9 grid gap-9 desk:mt-12 desk:grid-cols-2 desk:gap-10">
        <section><Heading>{p.ratings}</Heading>
          {rated.length ? <dl className="sheet">{rated.map((c) => { const s = player.ratings[c]!; return <div key={c} className="flex min-h-16 items-center justify-between gap-4 py-2"><dt className="grid"><span className="font-semibold">{t.time[c]}</span><span className="text-small text-ink-2">{p.record(s.wins, s.draws, s.losses)}</span></dt><dd className="figure text-[1.75rem]">{ratingText(s)}</dd></div>; })}</dl> : <Empty title={p.ratingsNone} />}
        </section>
        <section><Heading>{p.games}</Heading>
          {list.length ? <><GameCards games={list} subject={player.name} onLike={signedIn ? (g) => applaud(g, (change) => { games.set(change); setMore(change); }) : undefined} />{!end && list.length >= 20 && <div className="mt-4 text-center"><Button onClick={() => void older()}>{p.more}</Button></div>}</> : games.data && <Empty title={p.gamesNone} />}
        </section>
      </div>
      <p className="mt-9 text-small text-ink-2">{t.account.since(new Date(player.since).toLocaleDateString(locale, { month: 'long', year: 'numeric' }))}</p>
      {inviting && <ChallengeDialog to={player} onClose={() => setInviting(false)} />}
      <Dialog open={asking === 'block'} onClose={() => setAsking(null)} title={`${p.block} ${player.name}`} footer={<><Button onClick={() => setAsking(null)}>{t.common.cancel}</Button><Button variant="danger" onClick={() => { setAsking(null); void act(() => rpc('block', { n: player.name, yes: true }), p.blocked); }}>{p.block}</Button></>}><p className="text-ink-2">{p.blockText}</p></Dialog>
      <Dialog open={asking === 'report'} onClose={() => setAsking(null)} title={p.reportTitle(player.name)} footer={<><Button onClick={() => setAsking(null)}>{t.common.cancel}</Button><Button variant="primary" onClick={() => { setAsking(null); void act(() => rpc('report', { n: player.name, why: reason, more: details }), p.reported); setDetails(''); }}>{t.game.send}</Button></>}>
        <div className="grid gap-4"><Segmented label={p.report} value={reason} onChange={setReason} options={REASONS.map((value) => ({ value, label: p.reasons[value] }))} className="max-sm:grid max-sm:grid-cols-2 max-sm:!rounded-lg" /><Field label={p.details}>{({ id }) => <Textarea id={id} rows={4} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} />}</Field></div>
      </Dialog>
    </div>
  );
}
