'use client';

import type { Review, ReviewedMove } from '@roque/analysis';
import { writePgn } from '@roque/chess-core';
import type { PersonaId } from '@roque/chess-engine';
import { Portrait } from '@roque/ui/portraits';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Emblem } from '@/components/ui/Emblem';
import { Bar } from '@/components/ui/Spark';
import { BigPiece, Stage } from '@/components/ui/Stage';
import { toast } from '@/components/ui/Toast';
import { QualityMark } from '@/features/analysis/quality';
import { reviewGame, storedReview, treeOf } from '@/features/analysis/store';
import { Delta } from '@/features/home/games';
import { useLocale, useT } from '@/i18n';
import { localSan } from '@/lib/san';
import { PLACEMENT, standing, tierOf, type Change, type Ladder } from '@/lib/standing';
import { database, getGame, type GameRecord } from '@/lib/storage';
import { formatClock } from '@/lib/time';
import { useSettings } from '@/stores/settings';

/** The one move that cost the most, and the best one found under pressure. */
function moments(review: Review, you: 'w' | 'b'): ReviewedMove[] {
  const own = review.moves.filter((m) => m.color === you && !m.book);
  const worst = [...own].sort((a, b) => (b.before - b.after) - (a.before - a.after))[0];
  const best = own.filter((m) => ['brilliant', 'best'].includes(m.quality) && !m.forced && m !== worst).sort((a, b) => Number(b.quality === 'brilliant') - Number(a.quality === 'brilliant') || Number(b.critical) - Number(a.critical))[0];
  return [best, worst && worst.before - worst.after >= 8 ? worst : undefined].filter((m) => m !== undefined).sort((a, b) => a.ply - b.ply);
}

/** How it ended, what it was worth, and what to do next. The review starts on its own and is kept. */
export function ResultSheet({ open, onClose, id, title, detail, won, persona, onRematch, onNew, newHref, rematch, rematchDisabled, ratingChange }: { open: boolean; onClose: () => void; id: string | null; title: string; detail: string; won: boolean; persona: PersonaId | null; onRematch: () => void; onNew?: () => void; /** Used in place of `onNew`. */ newHref?: string; rematch?: string; rematchDisabled?: boolean; ratingChange?: { before: number; after: number } | null }) {
  const t = useT(), a = t.after;
  return (
    <Dialog open={open} onClose={onClose} title={title} width={520} bleed>
      <Stage cut={false}>
        <span aria-hidden="true" className={`cut-in absolute inset-0 ${won ? 'bg-emerald-deep' : 'bg-stage-3'}`} style={{ clipPath: 'polygon(0 100%, 100% 44%, 100% 100%)' }} />
        <div className="relative h-56">
          {persona && !won ? <Portrait id={persona} size="100%" bare relief className="absolute -bottom-[6%] right-[-1%] !h-[94%] !w-auto" /> : <BigPiece type="k" color={won ? 'w' : 'b'} className="-bottom-10 -right-6 h-[118%]" />}
          <div className="absolute inset-y-0 left-5 grid max-w-[62%] content-center gap-1"><p className="headline text-[2.75rem]">{title}</p><p className="font-medium">{detail}</p></div>
        </div>
      </Stage>
      <div className="grid gap-5 p-5">
        {ratingChange && (
          <div className="flex items-center justify-between gap-4 rounded-lg bg-raised px-4 py-3">
            <span className="text-small text-ink-2">{a.rating}</span>
            <span className="flex items-baseline gap-2.5">
              <Count from={ratingChange.before} to={ratingChange.after} />
              <span className={`tabular text-body font-semibold ${ratingChange.after > ratingChange.before ? 'text-emerald' : ratingChange.after < ratingChange.before ? 'text-danger' : 'text-ink-2'}`}>
                {ratingChange.after > ratingChange.before ? `+${ratingChange.after - ratingChange.before}` : ratingChange.after - ratingChange.before}
              </span>
            </span>
          </div>
        )}
        {id && <Facts id={id} />}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="primary" size="bar" disabled={rematchDisabled} onClick={onRematch}>{rematch ?? a.again}</Button>
          {id ? <ButtonLink variant="outline" size="bar" href={`/analysis/game?id=${id}`}>{a.analyse}</ButtonLink> : newHref ? <ButtonLink variant="outline" size="bar" href={newHref}>{a.fresh}</ButtonLink> : <Button variant="outline" size="bar" onClick={onNew}>{a.fresh}</Button>}
        </div>
        <div className="flex justify-between gap-2">
          <button type="button" onClick={onClose} className={quiet}>{a.close}</button>
          {id && (newHref ? <Link href={newHref} className={`${quiet} inline-flex items-center`}>{a.fresh}</Link> : <button type="button" onClick={onNew} className={quiet}>{a.fresh}</button>)}
          {id && <ShareButton id={id} />}
        </div>
      </div>
    </Dialog>
  );
}

const quiet = 'min-h-10 rounded-full px-2 text-small font-medium text-ink-2 transition-colors duration-100 hover:text-ink';

function ShareButton({ id }: { id: string }) {
  const t = useT();
  const share = async () => {
    const game = await getGame(id);
    if (!game) return;
    const line = t.after.shareText(game.white.name, game.black.name, game.result), pgn = writePgn(treeOf(game));
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title: 'ROQUE', text: `${line}\n\n${pgn}` }); return; }
      await navigator.clipboard.writeText(`${line}\n\n${pgn}`);
      toast(t.after.copied);
    } catch { /* closed without sharing */ }
  };
  return <button type="button" onClick={() => void share()} className={quiet}>{t.after.share}</button>;
}

function Facts({ id }: { id: string }) {
  const t = useT(), a = t.after, locale = useLocale();
  const depth = useSettings((s) => s.reviewDepth);
  const [data, setData] = useState<{ game: GameRecord; change: Change | undefined; ladder: Ladder | null } | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let live = true, stop: (() => void) | undefined;
    void (async () => {
      // The game is being written as this opens.
      let game = await getGame(id);
      for (let i = 0; !game && live && i < 20; i++) { await new Promise((r) => setTimeout(r, 100)); game = await getGame(id); }
      if (!game || !live) return;
      const all = standing(await (await database()).getAll('games')), change = all.changes.get(id);
      if (!live) return;
      setData({ game, change, ladder: change ? all.ladders[change.ladder] : null });
      if (!game.you || game.moves.length < 16) return;
      const known = await storedReview(id);
      if (!live) return;
      if (known) { setReview(known); return; }
      const job = reviewGame(game, depth, (done, total) => live && setProgress(done / total));
      stop = job.stop;
      const made = await job.result.catch(() => null);
      if (live && made) setReview(made);
    })();
    return () => { live = false; stop?.(); };
  }, [id, depth]);
  if (!data) return <div className="h-24" aria-busy="true" />;
  const { game, change, ladder } = data, you = game.you;
  const accuracy = review && you ? (you === 'w' ? review.white : review.black).accuracy : null;
  const reviewing = Boolean(you) && game.moves.length >= 16;
  const keys = review && you ? moments(review, you) : [];
  const tier = ladder && ladder.games >= PLACEMENT ? tierOf(ladder.value) : null;
  return (
    <>
      {change && ladder && (
        <div className="flex items-center gap-4">
          {tier && <Emblem tier={tier.id} size={52} />}
          <div className="grid flex-1"><span className="text-small text-ink-2">{a.rating} {t.time[ladder.id].toLowerCase()}</span><span className="flex items-baseline gap-2.5"><Count from={change.placing ? change.after : change.before} to={change.after} /><Delta change={change} className="text-body" /></span></div>
          <span className="max-w-[17ch] text-right text-small text-ink-2">{tier ? tier.next && t.compete.toNext(tier.next.from - ladder.value, t.compete.tier[tier.next.id]) : t.compete.placement(PLACEMENT - ladder.games)}</span>
        </div>
      )}
      <dl className="sheet grid grid-cols-3 !py-4">
        {([[a.moves, Math.ceil(game.moves.length / 2)], [a.time, formatClock((game.seconds ?? 0) * 1000, false)], [a.accuracy, accuracy === null ? (reviewing ? '…' : '–') : `${Math.round(accuracy)} %`]] as const).map(([label, value]) => <div key={label} className="grid gap-1"><dt className="text-small text-ink-2">{label}</dt><dd className="figure text-[1.5rem]">{value}</dd></div>)}
      </dl>
      {reviewing && !review && <div className="grid gap-2" role="status"><span className="text-small text-ink-2">{a.analysing}</span><Bar value={progress} /></div>}
      {keys.length > 0 && (
        <div><h3 className="mb-1 text-small text-ink-2">{a.moments}</h3><ul className="sheet">{keys.map((m) => <li key={m.ply}><Link href={`/analysis/game?id=${id}&ply=${m.ply}`} className="flex min-h-12 items-center gap-3 hover:bg-raised"><QualityMark quality={m.quality} size={20} /><span className="tabular font-mono font-medium">{Math.ceil(m.ply / 2)}{m.color === 'w' ? '.' : '…'} {localSan(m.san, locale)}</span><span className="flex-1 text-right text-small text-ink-2">{t.analysis.quality[m.quality]}</span><ChevronRight size={16} className="text-ink-3" /></Link></li>)}</ul></div>
      )}
    </>
  );
}

/** Runs from one rating to the other. */
function Count({ from, to }: { from: number; to: number }) {
  const [value, setValue] = useState(from);
  useEffect(() => {
    if (document.documentElement.dataset.motion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches) { setValue(to); return; }
    const begun = performance.now(); let frame = 0;
    const tick = (now: number) => { const p = Math.min(1, (now - begun) / 600); setValue(Math.round(from + (to - from) * (1 - (1 - p) ** 3))); if (p < 1) frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from, to]);
  return <span className="figure text-[2.25rem]"><span aria-hidden="true">{value}</span><span className="sr-only">{to}</span></span>;
}
