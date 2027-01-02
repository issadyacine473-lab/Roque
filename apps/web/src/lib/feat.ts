import { PERSONA_ORDER, type PersonaId } from '@roque/chess-engine';
import { PLACEMENT, personaOf, scoreOf, standing, tierOf, type LadderId, type TierId } from './standing';
import { database, getGame } from './storage';

/** What deserves a scene of its own: an opponent beaten for the first time, or a new tier. */
export type Feat = { kind: 'beaten'; persona: PersonaId; /** The next one nobody has beaten here. */ next: PersonaId | null } | { kind: 'tier'; from: TierId | null; to: TierId; value: number; ladder: LadderId };

export async function featOf(id: string | null): Promise<Feat | null> {
  if (!id) return null;
  // The game is being written as this runs.
  let game = await getGame(id);
  for (let i = 0; !game && i < 8; i++) { await new Promise((r) => setTimeout(r, 80)); game = await getGame(id); }
  if (!game) return null;
  const games = await (await database()).getAll('games'), persona = personaOf(game);
  if (persona && scoreOf(game) === 1) {
    const beaten = new Set(games.filter((g) => g.id !== id && scoreOf(g) === 1).map(personaOf));
    if (!beaten.has(persona)) { beaten.add(persona); return { kind: 'beaten', persona, next: PERSONA_ORDER.find((p) => !beaten.has(p)) ?? null }; }
  }
  const own = standing(games), change = own.changes.get(id), ladder = change && own.ladders[change.ladder];
  if (!change || !ladder || ladder.games < PLACEMENT) return null;
  const to = tierOf(change.after), from = change.placing ? null : tierOf(change.before);
  return from && to.index <= from.index ? null : { kind: 'tier', from: from?.id ?? null, to: to.id, value: change.after, ladder: change.ladder };
}
