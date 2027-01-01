import type { Color } from '@roque/chess-core';
import type { Messages } from '@/i18n/messages/index';

export function resultText(t: Messages, outcome: { result: string; winner: Color | null; reason: string | null }, you: Color | null): { title: string; detail: string } {
  const detail = (t.end as Record<string, string>)[outcome.reason ?? ''] ?? '';
  if (outcome.result === '*') return { title: t.end.cancelled, detail };
  if (outcome.winner === null) return { title: t.end.draw, detail };
  if (you) return { title: outcome.winner === you ? t.end.youWin : t.end.youLose, detail };
  return { title: outcome.winner === 'w' ? t.end.whiteWins : t.end.blackWins, detail };
}
