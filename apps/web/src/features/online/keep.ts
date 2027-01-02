import { parseTimeControl, type GameView } from '@roque/shared';
import { nameOf } from '@/features/people/parts';
import type { Messages } from '@/i18n/messages/index';
import { getGame, saveGame, type GameRecord } from '@/lib/storage';
import type { OnlineGame } from '@/stores/online';

/** Time both sides spent, read back from the clocks. */
function seconds(view: GameView): number | undefined {
  const control = parseTimeControl(view.timeControl);
  if (!control?.initial) return undefined;
  const last = (parity: number) => view.clocks.filter((_, i) => i % 2 === parity).at(-1) ?? control.initial!;
  return Math.max(0, Math.round(control.initial * 2 + view.moves.length * (control.increment ?? 0) - last(0) - last(1)));
}

/** Online games join the same history as the others, once. Someone else's game can be kept too, to analyse it. */
export async function keepOnline(t: Messages, me: string, { view, you }: Pick<OnlineGame, 'view' | 'you'>): Promise<boolean> {
  if (view.status !== 'ended' || !view.outcome || view.moves.length < 2) return false;
  if (await getGame(view.id)) return true;
  const side = (color: 'w' | 'b') => { const p = color === 'w' ? view.white : view.black; return color === you ? { name: me, id: p.id, rating: p.rating } : { name: nameOf(t, p), id: p.id, rating: p.rating, avatar: p.avatar }; };
  const change = you && view.ratingChange?.[you];
  await saveGame({
    id: view.id, source: you ? 'online' : 'import', playedAt: you ? Date.now() : view.createdAt, startFen: view.startFen, chess960: view.variant === 'chess960', moves: [...view.moves], clocks: [...view.clocks],
    timeControl: view.timeControl, category: view.category, rated: view.rated, white: side('w'), black: side('b'), you, result: view.outcome.result, reason: view.outcome.reason as GameRecord['reason'], seconds: seconds(view),
    ...(change && { points: { change: change.after - change.before, after: change.after } }),
  });
  return true;
}
