'use client';

import { Heading } from '@/components/ui/Card';
import { useT } from '@/i18n';
import type { Messages } from '@/i18n/messages';
import { useOnline } from '@/stores/online';
import { nameOf, PersonRow } from './parts';

const left = (t: Messages, due: number): string => { const hours = Math.max(0, due - Date.now()) / 3_600_000; return t.slow.left(hours >= 48 ? t.people.days(Math.floor(hours / 24)) : hours >= 1 ? `${Math.floor(hours)} h` : `${Math.ceil(hours * 60)} min`); };

/** Games played over several days, those waiting for you first. */
export function ActiveGames({ className }: { className?: string }) {
  const t = useT(), all = useOnline((s) => s.active), list = all.filter((g) => !g.live).sort((a, b) => Number(b.yours) - Number(a.yours) || a.due - b.due);
  if (!list.length) return null;
  return <section className={className}><Heading>{t.slow.title}</Heading><ul className="sheet">{list.map((g) => <PersonRow key={g.id} name={nameOf(t, g.foe)} avatar={g.foe.avatar} href={`/play/online?id=${g.id}`} note={g.yours ? `${t.slow.yours}, ${left(t, g.due)}` : t.slow.theirs} aside={g.yours && <span className="size-2 shrink-0 rounded-full bg-accent" />} />)}</ul></section>;
}
