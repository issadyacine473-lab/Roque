import { PERSONA_RATINGS, type PersonaId } from '@roque/chess-engine';
import type { Messages } from '@/i18n/messages/index';

/** Measured strength, or nothing: an opponent that could not be measured gets no number of its own. */
export const strength = (t: Messages, id: PersonaId): string => (id === 'architect' ? 'Max' : PERSONA_RATINGS[id] ? t.computer.estimate(PERSONA_RATINGS[id].elo) : '');
