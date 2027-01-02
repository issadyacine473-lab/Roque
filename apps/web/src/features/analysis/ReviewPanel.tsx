'use client';

import type { Lesson, Review } from '@roque/analysis';
import type { Color } from '@roque/chess-core';
import { X } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button, ButtonLink, IconButton } from '@/components/ui/Button';
import type { useSolver } from '@/features/training/useSolver';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { localSan } from '@/lib/san';
import type { GameRecord } from '@/lib/storage';
import { QualityMark } from './quality';

/** What can be read scrolls; what can be done stays at the bottom, under the thumb. */
const Panel = ({ children, actions }: { children: ReactNode; actions?: ReactNode }) => (
  <div className="flex min-h-0 flex-1 flex-col">
    <div className="scroll-slim min-h-0 flex-1 overflow-y-auto">{children}</div>
    {actions && <div className="flex gap-2 pt-3">{actions}</div>}
  </div>
);
export { Panel };

/** Your side first. */
const sidesOf = (game: GameRecord): [Color, Color] => (game.you === 'b' ? ['b', 'w'] : ['w', 'b']);
const nameOf = (game: GameRecord, color: Color) => (color === 'w' ? game.white : game.black).name;
const of = (review: Review, color: Color) => (color === 'w' ? review.white : review.black);

/** How well each side played, where the game turned, and the tally. */
export function Overview({ game, review, chart }: { game: GameRecord; review: Review; chart: ReactNode }) {
  const t = useT(), r = t.review;
  const sides = sidesOf(game);
  const rows = (['brilliant', 'best', 'excellent', 'good', 'inaccuracy', 'miss', 'mistake', 'blunder'] as const).filter((q) => review.white.counts[q] + review.black.counts[q] > 0);
  const phases = (['opening', 'middlegame', 'endgame'] as const).filter((p) => review.white.phases[p].moves + review.black.phases[p].moves > 0);
  const whole = (v: number | null) => (v === null ? '–' : Math.round(v));
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 pb-2">
      <dl className="flex items-end justify-between gap-4">
        {sides.map((color, i) => (
          <div key={color} className={cx('grid min-w-0 gap-1.5', i > 0 && 'justify-items-end text-right')}>
            <dt className="max-w-full truncate text-small text-ink-2">{i ? nameOf(game, color) : game.you ? r.yours : nameOf(game, color)}</dt>
            <dd className={cx('figure', i ? 'text-[2rem] text-ink-2' : 'text-[3.5rem]')}>{whole(of(review, color).accuracy)}<span className="ml-0.5 text-[0.5em]">%</span></dd>
          </div>
        ))}
      </dl>
      {chart}
      <table className="w-full text-body">
        <thead className="text-small text-ink-2"><tr><td />{sides.map((color) => <th key={color} scope="col" className="w-20 max-w-20 truncate pb-1 text-right font-normal">{color === game.you ? t.common.you : nameOf(game, color)}</th>)}</tr></thead>
        <tbody className="[&_td]:text-right [&_td]:font-semibold [&_td]:tabular-nums [&_th]:text-left [&_th]:font-normal">
          {rows.map((q) => <tr key={q}><th scope="row"><span className="flex items-center gap-3 py-1.5"><QualityMark quality={q} size={20} />{t.analysis.quality[q]}</span></th>{sides.map((c) => <td key={c}>{of(review, c).counts[q]}</td>)}</tr>)}
          {phases.length > 1 && phases.map((p, i) => <tr key={p} className="text-ink-2"><th scope="row" className={cx('py-1.5', !i && 'pt-4')}>{t.analysis.phase[p]}</th>{sides.map((c) => <td key={c} className={cx(!i && 'pt-4')}>{whole(of(review, c).phases[p].accuracy)}{of(review, c).phases[p].accuracy !== null && ' %'}</td>)}</tr>)}
        </tbody>
      </table>
      <p className="text-small"><Link href="/method" className="text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink">{t.analysis.method}</Link></p>
    </div>
  );
}

export interface Guide { lessons: readonly Lesson[]; /** One past the last: the end. */ index: number; results: Readonly<Record<number, boolean>>; go: (index: number) => void; leave: () => void }

const Progress = ({ guide }: { guide: Guide }) => {
  const r = useT().review;
  return (
    <div className="flex h-10 items-center gap-3">
      <div role="img" aria-label={r.step(Math.min(guide.index + 1, guide.lessons.length), guide.lessons.length)} className="flex flex-1 gap-1">{guide.lessons.map((l, i) => <span key={l.move.ply} className={cx('h-1 flex-1 rounded-full transition-colors duration-200', i <= guide.index ? 'bg-accent' : 'bg-hover')} />)}</div>
      <IconButton label={r.leave} side="end" className="-mr-2" onClick={guide.leave}><X size={20} /></IconButton>
    </div>
  );
};

/** One moment: a question to answer on the board, or something to look at. */
export function GuideStep({ guide, solver, game, best, onShow, demo }: { guide: Guide; solver: ReturnType<typeof useSolver>; game: GameRecord; /** The engine's choice, written out. */ best: string | null; onShow: () => void; /** The line being played on the board. */ demo: ReactNode }) {
  const t = useT(), r = t.review, locale = useLocale();
  const { move, ask } = guide.lessons[guide.index]!;
  const played = localSan(move.san, locale), motif = move.explanation?.motif;
  const label = `${Math.ceil(move.ply / 2)}${move.color === 'w' ? '.' : '…'} ${played}`;
  const mover = (move.color === 'w' ? game.white : game.black).name, mine = move.color === game.you;
  const next = <Button variant="primary" size="bar" className="flex-1" onClick={() => guide.go(guide.index + 1)}>{guide.index + 1 < guide.lessons.length ? r.next : r.finish}</Button>;
  const show = <Button size="bar" className="flex-1" onClick={onShow}>{t.analysis.show}</Button>;
  const title = 'headline flex items-center gap-3 text-[1.75rem]', body = 'text-[1.0625rem] leading-6 text-ink-2';
  const open = ask && !solver.finished;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Progress guide={guide} />
      <Panel actions={open ? (
        <><Button size="bar" className="flex-1" disabled={solver.phase !== 'think' || solver.hintLevel > 1} onClick={solver.hint}>{r.hint}</Button><Button size="bar" className="flex-1" disabled={solver.phase !== 'think'} onClick={solver.reveal}>{r.reveal}</Button></>
      ) : <>{show}{next}</>}>
        <div className="grid gap-2 pt-1" aria-live="polite">
          {open ? (
            <>
              <h2 className={title}><QualityMark quality={move.quality} size={28} label={t.analysis.quality[move.quality]} />{label}</h2>
              <p className={body}>{solver.phase === 'wrong' ? r.wrong : solver.phase === 'judge' ? r.judging : solver.failed ? r.again : game.you ? r.ask : r.askOther(mover)}</p>
            </>
          ) : ask ? (
            <>
              <h2 className={title}><QualityMark quality="best" size={28} label={t.analysis.quality.best} />{solver.phase === 'solved' ? r.right : best}</h2>
              {demo ?? <p className={body}><span className="block text-ink">{r.why(played)}</span>{motif ? t.motif(motif) : r.noReason}</p>}
            </>
          ) : (
            <>
              <h2 className={title}><QualityMark quality={move.quality} size={28} label={t.analysis.quality[move.quality]} />{label}</h2>
              {demo ?? <p className={body}>{move.quality === 'brilliant' ? t.analysis.sacrificeNote : r.chance(mover, Math.round(100 - move.before), Math.round(100 - move.after))}{mine && motif ? ` ${t.motif(motif)}` : ''}</p>}
            </>
          )}
        </div>
      </Panel>
    </div>
  );
}

/** What was found again, and where the rest goes. */
export function GuideEnd({ guide, game, onMoves }: { guide: Guide; game: GameRecord; onMoves: () => void }) {
  const t = useT(), r = t.review;
  const asked = guide.lessons.filter((l) => l.ask), found = asked.filter((l) => guide.results[l.move.ply]).length;
  const persona = game.you ? (game.you === 'w' ? game.black : game.white).persona : undefined;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Progress guide={guide} />
      <Panel actions={<><Button size="bar" className="flex-1" onClick={onMoves}>{t.analysis.moves}</Button>{persona ? <ButtonLink variant="primary" size="bar" className="flex-1" href={`/play/computer?opponent=${persona}`}>{r.replay}</ButtonLink> : <ButtonLink variant="primary" size="bar" className="flex-1" href="/play">{t.front.play}</ButtonLink>}</>}>
        <div className="grid gap-2 pt-1" role="status">
          <h2 className="headline text-[1.75rem]">{asked.length ? r.found(found, asked.length) : r.over}</h2>
          {asked.length > 0 && game.you && <p className="text-[1.0625rem] leading-6 text-ink-2">{r.later} <Link href="/training/review" className="font-semibold text-ink underline decoration-line-strong underline-offset-4">{t.learn.mistakes}</Link></p>}
        </div>
      </Panel>
    </div>
  );
}
