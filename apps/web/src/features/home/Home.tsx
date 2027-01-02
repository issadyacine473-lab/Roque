'use client';

import { PERSONAS } from '@roque/chess-engine';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { Knight } from '@/components/ui/Knight';
import { Goals } from '@/features/compete/Challenges';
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
function Hero({ own, resume }: { own: Personal | undefined; resume: boolean }) {
  const t = useT();
  const start = useStart(), router = useRouter();
  const { control, opponent } = useSettings();
  const main = own?.standing.main ?? null, last = main?.points.at(-1);
  return (
    <section className="hero stage relative isolate overflow-hidden">
      <div className="flex h-[calc(min(600px,100svh-150px)+var(--hero-top)-12px)] min-h-[480px] flex-col gap-7 p-5 pt-[calc(var(--hero-top)+8px)] min-[900px]:h-[460px] min-[900px]:justify-center min-[900px]:gap-9 min-[900px]:p-14">
        <div className="grid min-h-0 flex-1 place-items-center min-[900px]:absolute min-[900px]:inset-y-14 min-[900px]:right-14"><Knight className="h-full max-h-[300px] w-auto min-[900px]:max-h-none" /></div>
        {main && own ? (
          <Link href="/compete" className="justify-self-start rounded-md">
            <span className="block font-medium text-ink-2">{t.compete.ratingIn(t.time[main.id])}{placed(main) && `, ${t.compete.tier[tierOf(main.value).id]}`}</span>
            <span className="mt-2 flex items-baseline gap-4"><span className="figure text-[6.25rem] min-[900px]:text-[9rem]">{main.value}</span>{last && <Delta change={own.standing.changes.get(last.id)} className="text-[1.125rem]" />}</span>
          </Link>
        ) : <h2 className={cx('headline max-w-[9ch] text-[3.25rem] min-[900px]:text-[5.25rem]', !own && 'first-visit')}>{t.front.line}</h2>}
        <div className="grid gap-4 min-[900px]:flex min-[900px]:items-center min-[900px]:gap-7">
          {resume ? <ButtonLink href="/play/board" variant="primary" size="xl" className="min-[900px]:min-w-64">{t.front.resume}</ButtonLink> : <Button variant="primary" size="xl" className="min-[900px]:min-w-64" onClick={() => (known() ? start() : router.push('/start'))}>{t.front.play}</Button>}
          <Link href="/play" className="justify-self-center rounded-sm py-1 font-medium text-ink-2 underline decoration-line-strong underline-offset-[6px] transition-colors duration-100 hover:text-ink">{control} {t.front.versus(PERSONAS[opponent].name)}</Link>
        </div>
      </div>
    </section>
  );
}

export function Home() {
  const t = useT();
  const [resume, setResume] = useState(false);
  const own = useStored(personal);
  useEffect(() => setResume(hasSavedGame() !== null), []);
  useEffect(() => { if (own?.games.length) remember(); }, [own]);
  return (
    <div className="min-[900px]:pt-6">
      <h1 className="sr-only">{t.nav.home}</h1>
      <div className="mx-auto max-w-[1180px] min-[900px]:px-10"><Hero own={own} resume={resume} /></div>
      <div className="mx-auto grid max-w-[1180px] gap-9 px-4 pb-12 pt-6 min-[900px]:grid-cols-2 min-[900px]:gap-8 min-[900px]:px-10 min-[900px]:pt-9">
        {own ? <><Goals own={own} />{own.games.length > 0 && <section><Heading href="/profile/games" more={t.hub.all}>{t.front.recent}</Heading><GameRows games={own.games.slice(0, 3)} changes={own.standing.changes} accuracy={own.accuracy} /></section>}</> : <div className="h-64" aria-busy="true" />}
      </div>
    </div>
  );
}
