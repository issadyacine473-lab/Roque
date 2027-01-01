import type { BoardLabels } from '@roque/ui/board';
import { useT } from '@/i18n';

export function useBoardLabels(): BoardLabels {
  const { board } = useT();
  return { board: board.label, promote: board.promote, empty: board.empty, pieces: board.pieces, colors: board.colors, square: board.square };
}
