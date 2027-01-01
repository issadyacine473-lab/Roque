'use client';

import { PERSONAS, type PersonaId } from '@roque/chess-engine';
import { parseTimeControl } from '@roque/shared';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { useT } from '@/i18n';
import { useLocalGame } from '@/stores/localGame';
import { useSettings } from '@/stores/settings';

/** Starts a game against the computer and opens the board. Whatever is left out comes from the last setup. */
export function useStart() {
  const t = useT();
  const router = useRouter();
  const begin = useLocalGame((s) => s.begin);
  return useCallback((choice: { persona?: PersonaId; control?: string | null; fen?: string | null; chess960?: boolean } = {}) => {
    const { color, opponent, control, name } = useSettings.getState();
    const chosen = choice.control === undefined ? control : choice.control;
    const safeControl = chosen && parseTimeControl(chosen)?.days ? '5+0' : chosen;
    const persona = choice.persona ?? opponent, me = name || t.common.you, other = PERSONAS[persona].name;
    const you = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color === 'white' ? 'w' : 'b';
    begin({ mode: 'computer', persona, you, fen: choice.fen ?? null, chess960: choice.chess960 ?? false, control: safeControl, autoFlip: false }, { you: me, white: you === 'w' ? me : other, black: you === 'b' ? me : other });
    router.push('/play/board');
  }, [begin, router, t]);
}
