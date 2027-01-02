'use client';

import { writePgn } from '@roque/chess-core';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { toast } from '@/components/ui/Toast';
import { storedReview, treeOf } from '@/features/analysis/store';
import { opponentOf, outcomeOf } from '@/features/home/games';
import { useT } from '@/i18n';
import { shareCard } from '@/lib/share-card';
import { getGame } from '@/lib/storage';

interface Card { file: File; url: string; pgn: string; text: string }

/** The picture of a finished game, ready to send or to keep. */
export function ShareDialog({ id, open, onClose }: { id: string; open: boolean; onClose: () => void }) {
  const t = useT(), a = t.after;
  const [card, setCard] = useState<Card | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!open) return;
    let live = true, url = '';
    setCard(null); setFailed(false);
    void (async () => {
      const game = await getGame(id);
      if (!game) throw new Error('no game');
      const foe = opponentOf(game), outcome = outcomeOf(game), review = game.you ? await storedReview(id) : null, accuracy = review && (game.you === 'w' ? review.white : review.black).accuracy;
      const names = `${game.white.name} – ${game.black.name}`, title = foe && outcome ? t.common[outcome] : game.result.replace('1/2-1/2', '½–½').replace('-', '–');
      const line = foe ? a.cardLine(foe.name, Math.ceil(game.moves.length / 2)) : names;
      const blob = await shareCard(game, { title, line, ...(accuracy != null && { figure: `${Math.round(accuracy)}%`, caption: a.accuracy }) });
      if (!live) return;
      url = URL.createObjectURL(blob);
      setCard({ file: new File([blob], 'roque.png', { type: 'image/png' }), url, pgn: writePgn(treeOf(game)), text: a.shareText(game.white.name, game.black.name, game.result) });
    })().catch(() => live && setFailed(true));
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [open, id]); // eslint-disable-line react-hooks/exhaustive-deps
  const sendable = card && typeof navigator.canShare === 'function' && navigator.canShare({ files: [card.file] });
  const save = () => { const link = document.createElement('a'); link.href = card!.url; link.download = card!.file.name; link.click(); };
  return (
    <Dialog open={open} onClose={onClose} title={a.share} width={400}>
      <div className="grid gap-4">
        <div className="mx-auto aspect-[4/5] w-full max-w-[min(100%,44dvh)] overflow-hidden rounded-lg bg-stage" aria-busy={!card && !failed}>{card && <img src={card.url} alt={a.cardAlt(card.text)} className="size-full" />}{failed && <p role="alert" className="p-5 text-stage-ink">{a.cardFailed}</p>}</div>
        <div className="grid grid-cols-2 gap-2">
          {sendable && <Button variant="primary" size="bar" className="col-span-2" onClick={() => void navigator.share({ files: [card.file], text: card.text }).catch(() => undefined)}>{a.send}</Button>}
          <Button variant={sendable ? 'soft' : 'primary'} size="bar" disabled={!card} onClick={save}>{a.saveImage}</Button>
          <Button size="bar" disabled={!card} onClick={() => void navigator.clipboard.writeText(card!.pgn).then(() => toast(a.copied))}>{t.analysis.copyPgn}</Button>
        </div>
      </div>
    </Dialog>
  );
}
