'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { toast } from '@/components/ui/Toast';
import { controlText, nameOf } from '@/features/people/parts';
import { useT } from '@/i18n';
import { hasAccount } from '@/lib/supabase';
import { keepInSync } from '@/lib/sync';
import { usePath } from '@/lib/usePath';
import { useIdentity } from '@/stores/identity';
import { connect, online, useOnline, worthConnecting } from '@/stores/online';
import { useSettings } from '@/stores/settings';
import { keepOnline } from './keep';

const QUIET = ['slowSeek', 'started', 'declined'];

/** Leads to the board when a game is ready, files finished games and shows invitations, wherever the person is. */
export function OnlineBridge() {
  const t = useT(), router = useRouter(), path = usePath();
  const { goTo, games, incoming, outgoing, notice } = useOnline();
  const running = useOnline((s) => s.active.find((g) => g.live)), signedIn = useIdentity((s) => s.signedIn);
  const name = useSettings((s) => s.name);
  useEffect(() => { useIdentity.setState({ signedIn: hasAccount() }); if (worthConnecting()) connect(); }, []);
  useEffect(() => (signedIn ? keepInSync() : undefined), [signedIn]);
  useEffect(() => { if (!goTo) return; online.arrive(); router.push(`/play/online?id=${goTo}`, { transitionTypes: ['game'] }); }, [goTo, router]);
  useEffect(() => { for (const game of Object.values(games)) if (game.you) void keepOnline(t, name || t.common.you, game).catch(() => undefined); }, [games, name, t]);
  useEffect(() => { if (notice) toast(t.errors[notice.code] ?? t.errors.other!, { tone: QUIET.includes(notice.code) ? 'neutral' : 'danger' }); }, [notice, t]);

  const playing = path === '/play/online' || path === '/play/board';
  const invitation = playing && running ? undefined : incoming[0], waiting = outgoing?.to && path !== '/play/online' ? outgoing : null;
  const line = (c: NonNullable<typeof invitation>) => [controlText(t, c.setup.timeControl), c.setup.rated ? t.quick.rated : t.quick.casual, c.from.rating !== undefined && c !== outgoing && `${c.from.provisional ? '≈ ' : ''}${c.from.rating}`].filter(Boolean).join(', ');
  if (invitation) return (
    <Bar className="flex-wrap"><PlayerAvatar name={invitation.from.name} avatar={invitation.from.avatar} size={40} /><p className="grid min-w-0 flex-1 basis-40"><span className="truncate font-semibold">{t.people.invites(nameOf(t, invitation.from))}</span><span className="truncate text-small text-ink-2">{line(invitation)}</span></p>
      <span className="grid grow grid-cols-2 gap-2"><Button onClick={() => online.decline(invitation.id)}>{t.friend.decline}</Button><Button variant="primary" onClick={() => void online.accept(invitation.id)}>{t.friend.accept}</Button></span></Bar>
  );
  if (running && path !== '/play/online') return (
    <button type="button" onClick={() => router.push(`/play/online?id=${running.id}`, { transitionTypes: ['game'] })} className={`${place} flex h-12 items-center justify-between rounded-full bg-brand px-5 font-semibold text-brand-ink shadow-pop desk:w-80`}><span>{t.online.running}</span><span>{t.online.back}</span></button>
  );
  if (waiting) return <Bar><p className="grid min-w-0 flex-1 pl-1"><span className="truncate font-semibold">{t.people.waiting(waiting.to!.name)}</span><span className="truncate text-small text-ink-2">{line(waiting)}</span></p><Button size="sm" onClick={() => online.cancel(waiting.id)}>{t.common.cancel}</Button></Bar>;
  return null;
}

const place = 'fixed inset-x-4 top-[calc(64px+env(safe-area-inset-top))] z-40 mx-auto max-w-sm desk:bottom-6 desk:left-auto desk:right-6 desk:top-auto desk:mx-0';
const Bar = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div role="status" className={`${place} ${className} flex min-h-16 items-center gap-3 rounded-lg bg-raised p-3 shadow-pop desk:w-[25rem] desk:max-w-none`}>{children}</div>;
