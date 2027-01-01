'use client';

import type { Review } from '@roque/analysis';
import type { TreeNode } from '@roque/chess-core';
import { Fragment, useEffect, useRef, type ReactNode } from 'react';
import { useLocale, useT } from '@/i18n';
import { cx } from '@/lib/cx';
import { localSan } from '@/lib/san';
import { analysis } from './store';
import { NOTABLE, QualityMark } from './quality';

export const NAGS: Record<number, string> = { 1: '!', 2: '?', 3: '!!', 4: '??', 5: '!?', 6: '?!' };

/** The game reads down in two columns; variations and comments open a full-width line underneath. */
export function TreeView({ root, at, review, revision, className }: { root: TreeNode; at: string; review: Review | null; revision: number; className?: string }) {
  const t = useT();
  const locale = useLocale();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const current = box.current?.querySelector<HTMLElement>('[aria-current]');
    const frame = box.current;
    if (!current || !frame) return;
    const top = current.offsetTop - frame.offsetTop;
    if (top < frame.scrollTop + 32 || top > frame.scrollTop + frame.clientHeight - 48) frame.scrollTo({ top: top - frame.clientHeight / 2 });
  }, [at, revision]);

  const move = (node: TreeNode, main: boolean) => {
    const judged = main && review?.moves[node.ply - root.ply - 1]?.uci === node.uci ? review.moves[node.ply - root.ply - 1]! : null;
    return (
      <button type="button" aria-current={node.id === at ? 'true' : undefined} onClick={() => analysis.go(node.id)} className={cx('inline-flex items-center gap-1.5 rounded-sm px-1.5 text-left transition-colors duration-75', main ? 'h-7 w-full' : 'h-6 text-small', node.id === at ? 'bg-hover text-ink' : main ? 'text-ink-2 hover:bg-raised hover:text-ink' : 'text-ink-3 hover:bg-raised hover:text-ink')}>
        <span>{localSan(node.san, locale)}{node.nags.filter((n) => NAGS[n]).map((n) => NAGS[n]).join('')}</span>
        {judged && NOTABLE.has(judged.quality) && <QualityMark quality={judged.quality} size={15} label={t.analysis.quality[judged.quality]} />}
      </button>
    );
  };
  const number = (ply: number) => `${Math.ceil(ply / 2)}${ply % 2 ? '.' : '…'}`;

  /** A side line, flat; its own branches follow in parentheses. */
  const side = (first: TreeNode): ReactNode => {
    const out: ReactNode[] = [];
    let node: TreeNode | undefined = first;
    let fresh = true;
    while (node) {
      const here: TreeNode = node;
      out.push(<Fragment key={here.id}>{(fresh || here.ply % 2 === 1) && <span className="tabular pl-1 font-mono text-meta text-ink-3">{number(here.ply)}</span>}{move(here, false)}{here.comment && <span className="px-1 text-small text-ink-2">{here.comment}</span>}</Fragment>);
      fresh = Boolean(here.comment);
      const parent: TreeNode = here;
      for (const branch of parent.children.slice(1)) { out.push(<span key={`b${branch.id}`} className="text-ink-3">( {side(branch)} )</span>); fresh = true; }
      node = parent.children[0];
    }
    return out;
  };

  const rows: ReactNode[] = [];
  let pair: [ReactNode, ReactNode] = [null, null];
  let pairNumber = 0;
  const flush = (key: string) => {
    if (pair[0] === null && pair[1] === null) return;
    rows.push(<div key={key} className="grid grid-cols-[2.25rem_1fr_1fr] items-center"><span className="tabular pr-2 text-right font-mono text-meta text-ink-3">{pairNumber}</span><span>{pair[0] ?? <span className="px-1.5 text-ink-3">…</span>}</span><span>{pair[1]}</span></div>);
    pair = [null, null];
  };
  let node: TreeNode = root;
  while (node.children[0]) {
    const next: TreeNode = node.children[0];
    pairNumber = Math.ceil(next.ply / 2);
    pair[next.ply % 2 ? 0 : 1] = move(next, true);
    const branches = node.children.slice(1);
    if (next.ply % 2 === 0) flush(next.id);
    if (next.comment || branches.length) {
      flush(`${next.id}-`);
      rows.push(
        <div key={`${next.id}+`} className="my-1 ml-9 grid gap-1 border-l border-line pl-2">
          {next.comment && <p className="text-small text-ink-2">{next.comment}</p>}
          {branches.map((b) => <div key={b.id} className="flex flex-wrap items-center">{side(b)}</div>)}
        </div>,
      );
    }
    node = next;
  }
  flush('end');
  return <div ref={box} className={cx('scroll-slim overflow-y-auto', className)} aria-label={t.game.moves} role="group">{rows}</div>;
}
