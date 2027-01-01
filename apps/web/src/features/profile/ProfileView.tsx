'use client';

import { DNA_MINIMUM } from '@roque/analysis';
import { isProvisional } from '@roque/ratings';
import { Icon, type IconName } from '@roque/ui/icons';
import { ChevronRight, Settings } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { Card, cardClass } from '@/components/ui/Card';
import { Empty } from '@/components/ui/Page';
import { PlayerAvatar } from '@/components/ui/PlayerAvatar';
import { GameRows } from '@/features/home/GameRows';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { dnaFrom, insights } from '@/lib/insights';
import { personal } from '@/lib/personal';
import { useStored } from '@/lib/useStored';
import { useSettings } from '@/stores/settings';
import { EditProfile } from './EditProfile';
import { MedalStrip } from './Medals';
import { PlayTime } from './PlayTime';
import { Radar } from './Radar';

const Title = ({ children, href, more }: { children: string; href?: string; more?: string }) => (
  <div className="mb-3 flex items-center justify-between pl-1"><h2 className="text-[1.3125rem] leading-7">{children}</h2>{href && <Link href={href} className="flex h-9 items-center gap-0.5 rounded-md pl-2.5 pr-1 text-ink-2 transition-colors duration-100 hover:text-ink">{more}<ChevronRight size={18} strokeWidth={1.8} /></Link>}</div>
);

function Stat({ icon, label, value, href }: { icon: IconName; label: string; value: string; href: string }) {
  return (
    <Link href={href} className={cx(cardClass, 'grid justify-items-center px-2 pb-4 pt-5 text-center transition-colors duration-100 hover:bg-raised')}>
      <Icon name={icon} size={34} className="text-emerald" />
      <span className="tabular mt-3 text-[1.375rem] font-semibold leading-7">{value}</span>
      <span className="w-full truncate text-small text-ink-2">{label}</span>
    </Link>
  );
}

export function ProfileView() {
  const t = useT();
  const { name, avatar } = useSettings();
  const [editing, setEditing] = useState(false);
  const own = useStored(personal);
  const reviewed = useStored(insights);
  const dna = useMemo(() => (reviewed && reviewed.analysed.length >= DNA_MINIMUM ? dnaFrom(reviewed.analysed) : null), [reviewed]);
  const shown = name || t.you.anonymous;
  const best = own ? Math.max(0, ...Object.values(own.progress.best)) : 0;
  const tried = own?.progress.attempts.some((a) => a.kind === 'tactic' && a.rating);
  return (
    <div className="mx-auto grid w-full max-w-[680px] gap-8 px-4 pb-10 pt-2 min-[900px]:pt-9 min-[1160px]:max-w-[1080px] min-[1160px]:grid-cols-2 min-[1160px]:gap-x-10">
      <div className="grid content-start gap-8">
        <Card as="section" className="grid gap-5">
          <button type="button" onClick={() => setEditing(true)} aria-label={t.you.edit} className="-m-2 flex items-center gap-4 rounded-lg p-2 text-left transition-colors duration-100 hover:bg-raised">
            <span className="grid shrink-0 place-items-center rounded-full border-[3px] border-line-strong p-[3px]"><PlayerAvatar name={shown} avatar={avatar} size={68} /></span>
            <span className="grid min-w-0 flex-1 gap-0.5"><span role="heading" aria-level={1} className="line-clamp-2 break-words text-[1.25rem] font-semibold leading-7">{shown}</span><span className="text-body text-ink-2">{t.you.local}</span></span>
            <ChevronRight size={24} strokeWidth={2} className="shrink-0 text-ink" />
          </button>
          <ButtonLink size="bar" variant="outline" href="/settings" icon={<Settings size={20} strokeWidth={2} />}>{t.you.settings}</ButtonLink>
        </Card>
        <section>
          <Title>{t.you.numbers}</Title>
          <div className="grid grid-cols-3 gap-3">
            <Stat icon="puzzle" label={t.you.puzzles} href="/training/tactics" value={own && tried ? `${Math.round(own.progress.rating.rating)}${isProvisional(own.progress.rating) ? '?' : ''}` : '?'} />
            <Stat icon="blitz" label={t.you.rush} href="/training/rush" value={best ? String(best) : '?'} />
            <Stat icon="medal" label={t.you.accuracy} href="/profile/dna" value={own?.averageAccuracy != null ? `${Math.round(own.averageAccuracy)} %` : '?'} />
          </div>
        </section>
        {own && <MedalStrip medals={own.medals} />}
      </div>
      <div className="grid content-start gap-8">
        {own && <PlayTime time={own.time} />}
        <section>
          <Title href="/profile/dna" more={t.you.dnaOpen}>{t.you.dna}</Title>
          <Card>{dna ? <div className="mx-auto max-w-sm"><Radar dna={dna} />{dna.profile && <p className="mt-2 text-center text-section font-semibold">{t.dna.profiles[dna.profile]}</p>}</div>
            : <p className="text-ink-2">{reviewed ? t.you.dnaNeed(Math.max(1, DNA_MINIMUM - reviewed.analysed.length)) : ' '}</p>}</Card>
        </section>
        <section>
          <Title href={own && own.games.length > 5 ? '/profile/games' : undefined} more={t.hub.all}>{t.you.history}</Title>
          <div className={cx(cardClass, 'p-2')}>{own && (own.games.length ? <GameRows games={own.games.slice(0, 5)} /> : <Empty title={t.you.none}>{t.you.noneHint}</Empty>)}</div>
        </section>
      </div>
      <EditProfile open={editing} onClose={() => setEditing(false)} />
    </div>
  );
}
