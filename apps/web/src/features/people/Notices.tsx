'use client';

import { useEffect } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { Blank, PageHead } from '@/components/ui/Page';
import { useLocale, useT } from '@/i18n';
import { ago } from '@/lib/time';
import { useRemote } from '@/lib/useRemote';
import { useIdentity } from '@/stores/identity';
import { Retry } from './Community';
import { PersonRow, playerHref } from './parts';
import type { Notice } from './types';

/** Reading the list marks it as read. */
export function Notices() {
  const t = useT(), n = t.notices, locale = useLocale(), signedIn = useIdentity((s) => s.signedIn);
  const { data, failed, reload } = useRemote<Notice[]>(signedIn ? 'notices' : null);
  useEffect(() => { if (data) useIdentity.setState({ unread: 0 }); }, [data]);
  const href = (x: Notice) => (x.kind === 'challenge' && x.open ? `/play/friend?id=${x.ref}` : x.kind === 'game' || x.kind === 'kudos' ? `/play/online?id=${x.ref}` : playerHref(x.name!));
  const list = data?.filter((x) => x.name);
  return (
    <div className="col pb-12 pt-5 desk:pt-10">
      <PageHead title={n.title} back="/home" root />
      {signedIn === false ? <Blank piece="k" title={t.people.needAccount} action={<ButtonLink variant="primary" size="xl" href="/account?next=/notifications">{t.account.offer}</ButtonLink>}>{t.account.offerText}</Blank>
        : !list ? failed ? <Retry run={reload} /> : <div className="skeleton h-64 max-w-3xl rounded-lg" aria-busy="true" />
        : !list.length ? <Blank piece="b" title={n.none} action={<ButtonLink variant="primary" size="xl" href="/community">{t.nav.community}</ButtonLink>}>{n.noneText}</Blank>
        : <ul className="sheet max-w-3xl">{list.map((x) => <PersonRow key={x.id} name={n[x.kind](x.name!)} avatar={x.avatar} href={href(x)} note={x.kind === 'challenge' && !x.open ? n.over : ago(t, locale, x.at)} aside={!x.read && <span className="size-2 shrink-0 rounded-full bg-accent" />} />)}</ul>}
    </div>
  );
}
