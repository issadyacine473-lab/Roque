import type { Color, EndReason, Result } from '@roque/chess-core';
import type { RatingCategory } from '@roque/shared';
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface GameSide { name: string; rating?: number; persona?: string; id?: string; avatar?: string }

/** A finished game, whatever its origin. */
export interface GameRecord {
  id: string;
  source: 'computer' | 'local' | 'online' | 'import';
  playedAt: number;
  startFen: string;
  chess960: boolean;
  moves: string[];
  /** Seconds left after each ply, when a clock was running. */
  clocks?: number[];
  timeControl: string | null;
  category: RatingCategory | null;
  rated: boolean;
  white: GameSide;
  black: GameSide;
  you: Color | null;
  result: Result | '*';
  reason: EndReason | 'aborted' | null;
  title?: string;
  /** Time spent playing, measured move by move. Absent on imported games. */
  seconds?: number;
  /** Rating points won or lost in a rated game, and where they led. */
  points?: { change: number; after: number };
}

/** Spaced-repetition card. `kind` decides what `ref` points at. */
export interface Card {
  id: string;
  kind: 'puzzle' | 'mistake' | 'opening' | 'endgame';
  ref: string;
  due: number;
  interval: number;
  ease: number;
  reps: number;
  lapses: number;
  /** Self-contained payload for cards made from the person's own games. */
  data?: unknown;
}

export interface Attempt {
  id?: number;
  at: number;
  kind: 'tactic' | 'daily' | 'rush' | 'endgame' | 'mistake' | 'lesson' | 'history' | 'opening';
  ref: string;
  solved: boolean;
  seconds: number;
  rating?: number;
  themes?: string[];
}

interface Schema extends DBSchema {
  games: { key: string; value: GameRecord; indexes: { playedAt: number } };
  analyses: { key: string; value: { id: string; at: number; version: number; data: unknown } };
  studies: { key: string; value: { id: string; title: string; updatedAt: number; pgn: string } };
  cards: { key: string; value: Card; indexes: { due: number } };
  attempts: { key: number; value: Attempt; indexes: { at: number } };
  kv: { key: string; value: unknown };
}

let handle: Promise<IDBPDatabase<Schema>> | null = null;

export function database(): Promise<IDBPDatabase<Schema>> {
  return (handle ??= openDB<Schema>('roque', 1, {
    upgrade(db) {
      db.createObjectStore('games', { keyPath: 'id' }).createIndex('playedAt', 'playedAt');
      db.createObjectStore('analyses', { keyPath: 'id' });
      db.createObjectStore('studies', { keyPath: 'id' });
      db.createObjectStore('cards', { keyPath: 'id' }).createIndex('due', 'due');
      db.createObjectStore('attempts', { keyPath: 'id', autoIncrement: true }).createIndex('at', 'at');
      db.createObjectStore('kv');
    },
    blocking: () => { void handle?.then((db) => db.close()); handle = null; },
  }).catch((error: unknown) => { handle = null; throw error; }));
}

type Listener = () => void;
const listeners = new Set<Listener>();
/** Called after any write, so lists on screen stay current. */
export const onStorageChange = (listener: Listener): (() => void) => { listeners.add(listener); return () => listeners.delete(listener); };
export const notifyStorage = (): void => { for (const listener of listeners) listener(); };

export async function saveGame(record: GameRecord): Promise<void> {
  await (await database()).put('games', record);
  notifyStorage();
}
export const getGame = async (id: string): Promise<GameRecord | undefined> => (await database()).get('games', id);
export async function recentGames(limit = 20): Promise<GameRecord[]> {
  const db = await database();
  const out: GameRecord[] = [];
  let cursor = await db.transaction('games').store.index('playedAt').openCursor(null, 'prev');
  while (cursor && out.length < limit) {
    out.push(cursor.value);
    cursor = await cursor.continue();
  }
  return out;
}
export async function deleteGame(id: string): Promise<void> {
  const db = await database();
  await Promise.all([db.delete('games', id), db.delete('analyses', id)]);
  notifyStorage();
}

export async function exportEverything(): Promise<Record<string, unknown>> {
  const db = await database();
  const out: Record<string, unknown> = { format: 'roque-export', version: 1, exportedAt: new Date().toISOString(), settings: JSON.parse(localStorage.getItem('roque:settings') ?? 'null') };
  for (const name of ['games', 'analyses', 'studies', 'cards', 'attempts'] as const) out[name] = await db.getAll(name);
  return out;
}
export async function eraseEverything(): Promise<void> {
  const db = await database();
  for (const name of ['games', 'analyses', 'studies', 'cards', 'attempts', 'kv'] as const) await db.clear(name);
  for (const key of Object.keys(localStorage)) if (key.startsWith('roque:')) localStorage.removeItem(key);
  notifyStorage();
}
