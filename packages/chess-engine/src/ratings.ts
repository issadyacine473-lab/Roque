import calibration from './calibration.json' with { type: 'json' };
import type { PersonaId } from './personas.ts';

export interface PersonaRating { elo: number; margin: number; games: number }
/** Measured strengths. The Architect won every game it was measured on, which bounds nothing: it has no number. */
export const PERSONA_RATINGS: Partial<Record<PersonaId, PersonaRating>> = Object.fromEntries(Object.entries(calibration.opponents).filter(([id]) => id !== 'architect').map(([id, { elo, margin, games }]) => [id, { elo, margin, games }]));
