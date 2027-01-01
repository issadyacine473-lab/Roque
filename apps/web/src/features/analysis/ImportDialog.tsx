'use client';

import { createTree, parsePgn, PgnError, Position, splitPgn, type GameTree } from '@roque/chess-core';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Textarea } from '@/components/ui/Field';
import { useT } from '@/i18n';

/** Takes PGN (one or many games) or FEN, and says precisely which move it could not read. */
export function ImportDialog({ open, onClose, onTree }: { open: boolean; onClose: () => void; onTree: (tree: GameTree) => void }) {
  const t = useT();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [many, setMany] = useState<string[]>([]);
  const finish = (tree: GameTree) => { setText(''); setError(null); setMany([]); onTree(tree); onClose(); };
  const read = (source: string) => {
    setError(null);
    const clean = source.trim();
    if (!clean) return;
    if (Position.tryFen(clean)) return finish(createTree(clean));
    const games = splitPgn(clean);
    if (games.length > 1) { setMany(games); return; }
    try {
      const tree = parsePgn(clean);
      if (!tree.root.children.length && !tree.headers.FEN) throw new Error('empty');
      finish(tree);
    } catch (e) { setError(e instanceof PgnError ? t.analysis.importMoveError(e.token, Math.ceil(e.ply / 2)) : t.analysis.importError); }
  };
  const label = (pgn: string) => { const tag = (k: string) => new RegExp(`\\[${k} "([^"]*)"`).exec(pgn)?.[1] ?? '?'; return [`${tag('White')}, ${tag('Black')}`, tag('Result')] as const; };
  return (
    <Dialog open={open} onClose={onClose} title={t.analysis.importTitle} width={520}>
      {many.length ? (
        <div>
          <p className="mb-2 text-small text-ink-3">{t.analysis.importMany(many.length)}</p>
          <ul className="scroll-slim max-h-80 overflow-y-auto">
            {many.slice(0, 200).map((pgn, i) => { const [names, result] = label(pgn); return <li key={i} className="border-t border-line"><button type="button" onClick={() => { setMany([]); read(pgn); }} className="flex w-full justify-between gap-4 rounded-sm px-2 py-2.5 text-left text-body hover:bg-hover"><span className="truncate">{names}</span><span className="font-mono text-small text-ink-3">{result}</span></button></li>; })}
          </ul>
        </div>
      ) : (
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); read(text); }}>
          <Field label={t.analysis.importHint} error={error}>{({ id, describedBy, invalid }) => <Textarea id={id} aria-describedby={describedBy} aria-invalid={invalid} rows={9} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} className="font-mono text-small" />}</Field>
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex h-9 items-center rounded-md px-2 text-body text-ink-2 hover:text-ink has-focus-visible:outline-2 has-focus-visible:outline-emerald">{t.analysis.importFile}<input type="file" accept=".pgn,.fen,.txt" className="sr-only" onChange={async (e) => { const file = e.target.files?.[0]; if (file) { const content = await file.text(); setText(content.slice(0, 200_000)); read(content); } e.target.value = ''; }} /></label>
            <Button variant="primary" type="submit" disabled={!text.trim()}>{t.analysis.importAction}</Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
