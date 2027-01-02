'use client';

import { PERSONAS, type PersonaId } from '@roque/chess-engine';
import { REVIEW_VERSION, type Review } from '@roque/analysis';
import { Icon, type IconName } from '@roque/ui/icons';
import { Portrait } from '@roque/ui/portraits';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { Heading } from '@/components/ui/Card';
import { RowLink, Section } from '@/components/ui/Page';
import { BigPiece, Stage } from '@/components/ui/Stage';
import { GameRows, opponentOf, outcomeOf } from '@/features/home/games';
import { useLocale, useT } from '@/i18n';
import { database, recentGames, type GameRecord } from '@/lib/storage';
import { ago } from '@/lib/time';
import { useStored } from '@/lib/useStored';
import { AnalysisView } from './AnalysisView';
import { ImportDialog } from './ImportDialog';
import { analysis } from './store';

/** The board when an address asks for one, otherwise your games. */
export function AnalysisEntry() {
  const params = useSearchParams();
  return ['board', 'fen', 'study', 'classic'].some((key) => params.has(key)) ? <AnalysisView mode="free" /> : <AnalysisHub importing={params.has('import')} />;
}

/** One thing to do: go through your last game. */
function AnalysisHub({ importing }: { importing: boolean }) {
  const t = useT(), r = t.review, locale = useLocale(), router = useRouter();
  const [open, setOpen] = useState(importing);
  useEffect(() => { if (importing) setOpen(true); }, [importing]);
  const games = useStored(() => recentGames(9));
  const accuracy = useStored(async () => {
    const db = await database(), you = new Map((await db.getAll('games')).map((g) => [g.id, g.you]));
    return new Map((await db.getAll('analyses')).filter((a) => a.version === REVIEW_VERSION).flatMap((a) => { const color = you.get(a.id), review = a.data as Review, value = color && (color === 'w' ? review.white : review.black).accuracy; return value ? [[a.id, value] as const] : []; }));
  });
  const studies = useStored(async () => (await (await database()).getAll('studies')).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 20));
  return (
    <div className="col pb-12 pt-5 desk:pt-10">
      <h1 className="headline mb-5 text-[2.25rem] desk:mb-8 desk:text-display">{t.analysis.title}</h1>
      <div className="duo">
        {games ? <Last game={games[0]} /> : <Stage className="poster hand:min-h-[300px]" />}
        <ul className="sheet side:grid desk:grid">
          <Mode href="/analysis?board=1" icon="analysis" title={r.board} />
          <li><button type="button" onClick={() => setOpen(true)} className="flex h-14 w-full items-center gap-4 rounded-[16px] px-3 text-left transition-colors duration-100 hover:bg-raised desk:h-[71px]"><Icon name="feed" size={22} className="shrink-0 text-ink-2" /><span className="min-w-0 flex-1 truncate text-[1.0625rem] font-semibold">{r.import}</span><ChevronRight size={18} className="shrink-0 text-ink-3" /></button></li>
          <Mode href="/analysis/editor" icon="puzzle" title={t.analysis.editor} />
          <Mode href="/training/history" icon="classical" title={r.famous} />
        </ul>
      </div>
      <div className="mt-9 grid gap-9 desk:mt-12 desk:gap-12">
        {games && games.length > 1 && <section><Heading href="/profile/games" more={t.hub.all}>{t.analysis.fromGames}</Heading><GameRows games={games.slice(1)} accuracy={accuracy} /></section>}
        {studies && studies.length > 0 && (
          <Section title={t.analysis.saves}>
            <ul>{studies.map((s) => <li key={s.id}><RowLink href={`/analysis?study=${s.id}`} chevron><span className="min-w-0 flex-1 truncate font-medium">{s.title}</span><span className="shrink-0 text-small text-ink-2">{ago(t, locale, s.updatedAt)}</span></RowLink></li>)}</ul>
          </Section>
        )}
      </div>
      <ImportDialog open={open} onClose={() => { setOpen(false); if (importing) router.replace('/analysis', { scroll: false }); }} onTree={(made) => void analysis.importTree(made).then((id) => router.push(id ? `/analysis/game?id=${id}` : '/analysis?board=1'))} />
    </div>
  );
}

const Mode = ({ href, icon, title }: { href: string; icon: IconName; title: string }) => <li><Link href={href} className="flex h-14 items-center gap-4 transition-colors duration-100 hover:bg-raised desk:h-[71px]"><Icon name={icon} size={22} className="shrink-0 text-ink-2" /><span className="min-w-0 flex-1 truncate text-[1.0625rem] font-semibold">{title}</span><ChevronRight size={18} className="shrink-0 text-ink-3" /></Link></li>;

function Last({ game }: { game: GameRecord | undefined }) {
  const t = useT(), r = t.review, locale = useLocale();
  const opponent = game && opponentOf(game), persona = opponent?.persona && opponent.persona in PERSONAS ? (opponent.persona as PersonaId) : null, outcome = game && outcomeOf(game);
  return (
    <Stage as="section" className="poster hand:min-h-[300px]">
      {persona ? <Portrait id={persona} size="100%" bare relief className="stand [--tall:0.7] desk:[--tall:0.84]" /> : <BigPiece type={game ? 'n' : 'b'} className="stand [--tall:0.7] desk:[--tall:0.84]" />}
      <div className="relative flex h-full flex-col justify-between p-5 desk:p-8">
        {game ? (
          <div className="grid max-w-[70%] gap-2"><p className="text-ink-2">{r.last}</p><h2 className="headline truncate pb-1 text-[2.25rem] desk:text-[3.25rem]">{opponent?.name ?? `${game.white.name}, ${game.black.name}`}</h2><p className="text-ink-2">{outcome ? `${t.common[outcome]}, ` : ''}{ago(t, locale, game.playedAt)}</p></div>
        ) : <div className="grid max-w-[64%] gap-2"><h2 className="headline text-[2.25rem] desk:text-[3.25rem]">{r.emptyTitle}</h2><p className="max-w-[20ch] text-ink-2">{r.emptyText}</p></div>}
        <ButtonLink href={game ? `/analysis/game?id=${game.id}` : '/play'} variant="primary" size="xl" className="self-start desk:min-w-48">{game ? r.open : t.front.play}</ButtonLink>
      </div>
    </Stage>
  );
}
