import { parseTimeControl, type GameView, type PlayerView } from '@roque/shared';
import type { Messages } from '@/i18n/messages/index';
import { getGame, saveGame, type GameRecord } from '@/lib/storage';

export const nameOf = (t: Messages, player: PlayerView): string => (player.guest ? t.online.guest(player.name) : player.name);

/** Time both sides spent, read back from the clocks. */
function seconds(view: GameView): number | undefined {
  const control = parseTimeControl(view.timeControl);
  if (!control?.initial) return undefined;
  const last = (parity: number) => view.clocks.filter((_, i) => i % 2 === parity).at(-1) ?? control.initial!;
  return Math.max(0, Math.round(control.initial * 2 + view.moves.length * (control.increment ?? 0) - last(0) - last(1)));
}

/** Online games join the same history as the others, once, on this device. */
export async function keepOnline(t: Messages, me: string, view: GameView): Promise<void> {
  if (view.status !== 'ended' || !view.you || !view.outcome || view.moves.length < 2 || (await getGame(view.id))) return;
  const side = (color: 'w' | 'b') => { const p = color === 'w' ? view.white : view.black; return color === view.you ? { name: me, id: p.id } : { name: nameOf(t, p), id: p.id, rating: p.rating }; };
  await saveGame({
    id: view.id, source: 'online', playedAt: Date.now(), startFen: view.startFen, chess960: view.variant === 'chess960', moves: [...view.moves], clocks: [...view.clocks],
    timeControl: view.timeControl, category: view.category, rated: view.rated, white: side('w'), black: side('b'), you: view.you, result: view.outcome.result, reason: view.outcome.reason as GameRecord['reason'], seconds: seconds(view),
  });
}
