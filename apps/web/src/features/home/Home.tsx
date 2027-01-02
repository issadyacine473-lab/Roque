'use client';

import { PERSONAS } from '@roque/chess-engine';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { Knight } from '@/components/ui/Knight';
import { Goals } from '@/features/compete/Challenges';
import { ActiveGames } from '@/features/people/ActiveGames';
import { useStart } from '@/features/play/useStart';
import { useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { known, remember } from '@/lib/known';
import { personal, type Personal } from '@/lib/personal';
import { placed, tierOf } from '@/lib/standing';
import { useStored } from '@/lib/useStored';
import { hasSavedGame } from '@/stores/localGame';
import { useSettings } from '@/stores/settings';
import { Delta, GameRows } from './games';

/** One thing to do: play. The rating says where you stand, the knight does the rest. */
type Saved = ReturnType<typeof hasSavedGame>;
function Hero({ own, saved }: { own: Personal | undefined; saved: Saved }) {
  const t = useT();
  const start = useStart(), router = useRouter();
  const { control, opponent } = useSettings();
  const against = saved && (saved.config.persona ? PERSONAS[saved.config.persona].name : null);
  const main = own?.standing.main ?? null, last = main?.points.at(-1);
  return (
    <section className="hero stage relative isolate overflow-hidden">
      <div className="hero-in flex flex-col gap-7 side:justify-center desk:justify-center desk:gap-9 desk:p-14">
        <div className="grid min-h-0 flex-1 place-items-center side:absolute side:inset-y-8 side:right-8 desk:absolute desk:inset-y-14 desk:right-14"><Knight className="h-full max-h-[300px] w-auto side:max-h-none desk:max-h-none" /></div>
        {main && own ? (
          <Link href="/compete" className="justify-self-start rounded-md">
            <span className="block font-medium text-ink-2">{t.compete.ratingIn(t.time[main.id])}{placed(main) && `, ${t.compete.tier[tierOf(main.value).id]}`}</span>
            <span className="mt-2 flex items-baseline gap-4"><span className="figure text-[6.25rem] desk:text-[9rem]">{main.value}</span>{last && <Delta change={own.standing.changes.get(last.id)} className="text-[1.125rem]" />}</span>
          </Link>
        ) : <h2 className={cx('headline max-w-[9ch] text-[3.25rem] max-[359px]:text-[2.75rem] desk:text-[clamp(3.75rem,5.8vw,6rem)]', !own && 'first-visit')}>{saved ? t.front.waits(against) : t.front.line}</h2>}
        <div className="grid gap-4 side:flex side:items-center side:gap-6 desk:flex desk:items-center desk:gap-7">
          {saved ? <ButtonLink href="/play/board" variant="primary" size="xl" className="desk:min-w-64">{t.front.resume}</ButtonLink> : <Button variant="primary" size="xl" className="desk:min-w-64" onClick={() => (known() ? start() : router.push('/start'))}>{t.front.play}</Button>}
          <Link href="/play" className="justify-self-center rounded-sm py-1 font-medium text-ink-2 underline decoration-line-strong underline-offset-[6px] transition-colors duration-100 hover:text-ink">{saved ? t.game.newGame : `${control} ${t.front.versus(PERSONAS[opponent].name)}`}</Link>
        </div>
      </div>
    </section>
  );
}

export function Home() {
  const t = useT();
  const [saved, setSaved] = useState<Saved>(null);
  const own = useStored(personal);
  useEffect(() => setSaved(hasSavedGame()), []);
  useEffect(() => { if (own?.games.length) remember(); }, [own]);
  return (
    <div className="desk:pt-6">
      <h1 className="sr-only">{t.nav.home}</h1>
      <div className="col !px-0"><Hero own={own} saved={saved} /></div>
      <div className={cx('col grid gap-9 pb-12 pt-6 desk:gap-10 desk:pt-10', Boolean(own?.games.length) && 'side:grid-cols-2 side:gap-6 desk:grid-cols-2')}>
        <ActiveGames className="side:col-span-full desk:col-span-full" />
        {own ? <><Goals own={own} wide={!own.games.length} />{own.games.length > 0 && <section><Heading href="/profile/games" more={t.hub.all}>{t.front.recent}</Heading><GameRows games={own.games.slice(0, 3)} changes={own.standing.changes} accuracy={own.accuracy} /></section>}</> : <div className="h-64" aria-busy="true" />}
      </div>
    </div>
  );
}
