'use client';

import { parseUci, Position, toSan, toUci, type Color, type Move } from '@roque/chess-core';
import { newSchedule } from '@roque/coaching';
import { ArrowLeft, Check, ChevronRight, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { Button, ButtonLink, IconButton } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { toast } from '@/components/ui/Toast';
import { GameLayout } from '@/features/game/GameLayout';
import { HistoryNav } from '@/features/game/HistoryNav';
import { PlayBoard } from '@/features/game/PlayBoard';
import { useHistoryKeys } from '@/features/game/useHistoryKeys';
import { outcomeOf } from '@/features/home/games';
import { LineTrainer, type LineData } from '@/features/training/LineTrainer';
import { useLocale, useT } from '@/i18n';
import { identify, openingBook, openingName, type Opening } from '@/lib/openings';
import { localSan } from '@/lib/san';
import { playMove } from '@/lib/sound';
import { database, notifyStorage, recentGames, type Card } from '@/lib/storage';
import { gradeCard, recordAttempt, removeCard } from '@/lib/training';
import { useStored } from '@/lib/useStored';

const START = Position.initial().toFen();
const fold = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const cardId = (side: Color, line: readonly string[]) => `o:${side}:${line.join(' ')}`;
const repertoire = async () => (await (await database()).getAll('cards')).filter((c) => c.kind === 'opening');

/** Follows a line of moves as far as it is legal. */
function follow(line: readonly string[]) {
  const positions = [Position.initial()];
  const moves: Move[] = [];
  const san: string[] = [];
  for (const uci of line) {
    const at = positions.at(-1)!, move = parseUci(at, uci);
    if (!move) break;
    moves.push(move); san.push(toSan(at, move)); positions.push(at.play(move));
  }
  return { positions, moves, san };
}

export function OpeningsView() {
  const params = useSearchParams();
  const train = params.get('train');
  const cards = useStored(repertoire);
  const card = train ? cards?.find((c) => c.id === train) : null;
  if (train && card) return <Training key={card.id} card={card} />;
  return <Explorer key={params.get('line') ?? ''} line={(params.get('line') ?? '').split(' ').filter(Boolean)} side={params.get('side') === 'b' ? 'b' : 'w'} cards={cards} />;
}

function Training({ card }: { card: Card }) {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const data = card.data as LineData;
  const since = useMemo(() => Date.now(), []);
  return (
    <LineTrainer
      data={data} title={t.explorer.train} back="/openings"
      onDone={(ok) => { void recordAttempt({ kind: 'opening', ref: card.id, solved: ok, seconds: Math.round((Date.now() - since) / 1000) }); void gradeCard(card, ok ? 'good' : 'again'); }}
      actions={() => <Button variant="primary" onClick={() => router.push('/openings')}>{t.common.close}</Button>}
      panel={<div><p className="text-section font-semibold">{openingName(data.name, locale)}</p><p className="text-small text-ink-2">{data.eco}, {data.side === 'w' ? t.common.white : t.common.black}</p></div>}
    />
  );
}

function Explorer({ line: initial, side: from, cards }: { line: string[]; side: Color; cards: Card[] | undefined }) {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const [line, setLine] = useState(() => initial);
  const [ply, setPly] = useState(initial.length);
  const [side, setSide] = useState<Color>(from);
  const [query, setQuery] = useState('');
  const book = useStored(openingBook);
  const games = useStored(() => recentGames(5000));
  const path = useMemo(() => follow(line), [line]);
  const last = path.moves.length, at = Math.min(ply, last);
  const here = line.slice(0, at), key = here.join(' ');
  const position = path.positions[at]!;
  const go = useCallback((n: number) => setPly(Math.max(0, n)), []);
  useHistoryKeys({ ply: at, last, go, flip: () => setSide((v) => (v === 'w' ? 'b' : 'w')) });

  const open = (moves: string[]) => { setLine(moves); setPly(moves.length); setQuery(''); history.replaceState(null, '', moves.length ? `/openings?line=${encodeURIComponent(moves.join(' '))}&side=${side}` : '/openings'); };
  const play = (move: Move) => {
    playMove({ capture: position.isCapture(move), castle: move.castle !== undefined, check: position.play(move).inCheck(), promotion: move.promotion !== undefined });
    const uci = toUci(move);
    if (line[at] === uci) setPly(at + 1); else open([...here, uci]);
  };
  const found = useMemo(() => (book ? identify(book, here) : null), [book, key]); // eslint-disable-line react-hooks/exhaustive-deps
  const named = found?.opening;

  const next = useMemo(() => {
    const out = new Map<string, { count: number; name: string | null }>();
    for (const { moves } of book?.list ?? []) {
      if (moves.length <= here.length || !here.every((m, i) => moves[i] === m)) continue;
      const uci = moves[here.length]!, row = out.get(uci) ?? { count: 0, name: book!.byLine.get([...here, uci].join(' '))?.name ?? null };
      row.count++; out.set(uci, row);
    }
    return [...out].sort(([, a], [, b]) => b.count - a.count);
  }, [book, key]); // eslint-disable-line react-hooks/exhaustive-deps

  const yours = useMemo(() => {
    const sum = { win: 0, draw: 0, loss: 0 };
    if (here.length) for (const g of games ?? []) if (g.you && g.startFen === START && here.every((m, i) => g.moves[i] === m)) { const o = outcomeOf(g); if (o) sum[o]++; }
    return sum;
  }, [games, key]); // eslint-disable-line react-hooks/exhaustive-deps
  const total = yours.win + yours.draw + yours.loss;

  const hits = useMemo<Opening[]>(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    if (!words.length || !book) return [];
    return book.list.filter((o) => { const text = fold(`${o.eco} ${o.name} ${openingName(o.name, locale)}`); return words.every((w) => text.includes(w)); }).sort((a, b) => a.moves.length - b.moves.length).slice(0, 40);
  }, [query, book, locale]);

  const saved = cards?.find((c) => c.id === cardId(side, here));
  const add = async () => {
    const data: LineData = { name: named?.name ?? t.explorer.outOfBook, eco: named?.eco ?? '', side, moves: here };
    await (await database()).put('cards', { id: cardId(side, here), kind: 'opening', ref: key, ...newSchedule(Date.now()), data });
    notifyStorage(); toast(t.explorer.added);
  };
  const row = 'flex min-h-12 w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors duration-100 hover:bg-raised';

  const body = (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <label className="relative block"><span className="sr-only">{t.explorer.search}</span><Search size={20} className="pointer-events-none absolute left-3.5 top-3 text-ink-3" /><Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.explorer.search} className="pl-10" autoComplete="off" /></label>
      {query ? (
        <ul className="-mx-1">{hits.map((o) => <li key={o.eco + o.name + o.moves.length}><button type="button" className={row} onClick={() => open(o.moves)}><span className="min-w-0 flex-1 truncate font-medium">{openingName(o.name, locale)}</span><span className="tabular shrink-0 text-small text-ink-2">{o.eco}</span></button></li>)}{book && !hits.length && <li className="px-3 py-3 text-ink-2">{t.explorer.noResult}</li>}</ul>
      ) : (
        <>
          <div>
            <div className="flex items-start gap-2"><div className="min-w-0 flex-1"><h2 className="text-section">{at === 0 ? t.explorer.start : named ? openingName(named.name, locale) : t.explorer.outOfBook}</h2>{named && <p className="text-small text-ink-2">{named.eco}{found!.ply < at && `, ${t.explorer.outOfBook.toLowerCase()}`}</p>}</div><HistoryNav ply={at} last={last} go={go} className="-mr-2 -mt-1" /></div>
            {at > 0 && <p className="mt-2 leading-6 text-ink-2">{path.san.slice(0, at).map((san, i) => <span key={i} className="mr-1.5 whitespace-nowrap">{i % 2 === 0 && <span className="tabular text-small text-ink-3">{i / 2 + 1}. </span>}{localSan(san, locale)}</span>)}</p>}
          </div>
          {next.length > 0 ? (
            <section><h3 className="mb-1 px-1 text-small font-medium text-ink-2">{t.explorer.continuations}</h3>
              <ul className="-mx-1">{next.slice(0, 12).map(([uci, { count, name }]) => { const move = parseUci(position, uci); return move && <li key={uci}><button type="button" className={row} onClick={() => play(move)}><span className="w-12 shrink-0 font-semibold">{localSan(toSan(position, move), locale)}</span><span className="min-w-0 flex-1 truncate text-ink-2">{name ? openingName(name, locale) : ''}</span><span className="shrink-0 text-small text-ink-3">{t.explorer.variations(count)}</span></button></li>; })}</ul>
            </section>
          ) : book && at > 0 && <p className="text-small text-ink-2">{t.explorer.leaf}</p>}
          {total > 0 && (
            <section className="rounded-lg bg-raised p-4"><h3 className="mb-2 text-body">{t.explorer.yours}</h3>
              <div aria-hidden="true" className="mb-2 flex h-2 gap-0.5 overflow-hidden rounded-[2px]">{([['win', 'bg-accent'], ['draw', 'bg-line-strong'], ['loss', 'bg-ink-3']] as const).map(([k, c]) => yours[k] > 0 && <span key={k} className={c} style={{ flex: yours[k] }} />)}</div>
              <p className="text-small text-ink-2">{t.explorer.yoursRow(yours.win, yours.draw, yours.loss)}</p>
            </section>
          )}
          {at > 0 && (
            <div className="flex flex-wrap gap-2">
              {saved ? <><ButtonLink variant="primary" href={`/openings?train=${encodeURIComponent(saved.id)}`}>{t.explorer.train}</ButtonLink><span className="flex h-10 items-center gap-2 px-1 text-small font-medium text-accent"><Check size={16} />{t.explorer.inRepertoire}</span></>
                : <Button variant="primary" icon={<Plus size={20} />} onClick={() => void add()}>{t.explorer.addAs[side]}</Button>}
              <Button onClick={() => router.push(`/play/computer?fen=${encodeURIComponent(position.toFen())}`)}>{t.explorer.full}</Button>
            </div>
          )}
          {at === 0 && (
            <section><h3 className="mb-1 px-1 text-section">{t.explorer.repertoire}</h3>
              {cards?.length ? <ul className="-mx-1">{cards.map((c) => { const d = c.data as LineData; return <li key={c.id} className="flex items-center"><button type="button" className={`${row} min-w-0 flex-1`} onClick={() => { setSide(d.side); open(d.moves); }}><span className="grid min-w-0 flex-1"><span className="truncate font-medium">{openingName(d.name, locale)}</span><span className="text-small text-ink-2">{t.explorer.addAs[d.side]}{c.due <= Date.now() && `, ${t.training.grade.again.toLowerCase()}`}</span></span></button><IconButton label={t.explorer.removeLine} side="end" onClick={() => void removeCard(c.id)}><Trash2 size={20} /></IconButton><ButtonLink variant="soft" size="sm" className="ml-1" href={`/openings?train=${encodeURIComponent(c.id)}`}>{t.explorer.train}<ChevronRight size={16} /></ButtonLink></li>; })}</ul>
                : <div className="px-1"><p className="font-medium">{t.explorer.repertoireEmpty}</p><p className="text-small text-ink-2">{t.explorer.repertoireEmptyHint}</p></div>}
            </section>
          )}
        </>
      )}
    </div>
  );
  return (
    <GameLayout
      solo="head"
      top={<div className="box-content flex h-12 items-center gap-1 px-2 pt-[env(safe-area-inset-top)] desk:px-0"><Link href="/training" aria-label={t.common.back} className="grid size-10 place-items-center rounded-full active:bg-hover desk:hidden"><ArrowLeft size={20} /></Link><h1 className="text-section desk:text-page">{t.explorer.title}</h1></div>}
      board={<PlayBoard position={position} orientation={side} movable={position.hasLegalMove() ? 'both' : null} onMove={play} lastMove={at ? path.moves[at - 1]! : null} drawable />}
      bottom={<div className="flex h-12 items-center justify-between px-2 desk:px-0"><span className="px-2 text-small text-ink-2 desk:px-0">{t.training.turn[position.turn]}</span><IconButton label={t.board.flip} side="end" onClick={() => setSide((v) => (v === 'w' ? 'b' : 'w'))}><RotateCcw size={20} /></IconButton></div>}
      bar={<div className="p-3">{body}</div>}
      side={<div className="scroll-slim -mx-2 min-h-0 flex-1 overflow-y-auto px-2 hand:hidden">{body}</div>}
    />
  );
}
