import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Database } from '@roque/database';
import type { ClockView, GameView, PlayerView, RatingChange } from '@roque/shared';

/** All that is needed to rebuild a game; the position is always replayed from the moves. */
export interface SavedGame {
  v: 1;
  id: string;
  white: PlayerView;
  black: PlayerView;
  variant: 'standard' | 'chess960';
  timeControl: string;
  rated: boolean;
  startFen: string;
  moves: string[];
  clocks: number[];
  clock: ClockView;
  outcome: GameView['outcome'];
  rematchId: string | null;
  ratingChange?: { w: RatingChange; b: RatingChange } | null;
  createdAt: number;
}

export interface Store {
  save(game: SavedGame): void;
  find(id: string): Promise<SavedGame | null>;
  unfinished(): Promise<SavedGame[]>;
  /** Resolves once everything handed to `save` is written. */
  flush(): Promise<void>;
}

export class DatabaseStore implements Store {
  private readonly waiting = new Map<string, SavedGame>();
  private writing: Promise<void> | null = null;
  constructor(private readonly db: Database) {}

  save(game: SavedGame): void {
    this.waiting.set(game.id, structuredClone(game));
    this.writing ??= this.drain().finally(() => { this.writing = null; });
  }
  async find(id: string): Promise<SavedGame | null> {
    if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return null;
    const pending = this.waiting.get(id);
    if (pending) return structuredClone(pending);
    return this.db.findGame(id);
  }
  async unfinished(): Promise<SavedGame[]> {
    return this.db.unfinishedGames();
  }
  async flush(): Promise<void> {
    while (this.writing) await this.writing;
  }
  private async drain(): Promise<void> {
    for (;;) {
      const next = this.waiting.entries().next().value;
      if (!next) return;
      const [id, game] = next;
      try {
        await this.db.saveGame(game);
      } catch (error) {
        console.error('db save failed', id, error);
      }
      if (this.waiting.get(id) === game) this.waiting.delete(id);
    }
  }
}

const KEPT = 5000;

export class MemoryStore implements Store {
  private readonly games = new Map<string, SavedGame>();
  save(game: SavedGame): void {
    this.games.delete(game.id);
    this.games.set(game.id, structuredClone(game));
    if (this.games.size > KEPT) this.games.delete(this.games.keys().next().value!);
  }
  async find(id: string): Promise<SavedGame | null> { return structuredClone(this.games.get(id) ?? null); }
  async unfinished(): Promise<SavedGame[]> { return [...this.games.values()].filter((g) => !g.outcome).map((g) => structuredClone(g)); }
  async flush(): Promise<void> {}
}

/** One JSON file per game: enough for a single server, and readable without a database. */
export class FileStore implements Store {
  private readonly waiting = new Map<string, string>();
  private writing: Promise<void> | null = null;
  constructor(private readonly directory: string) {}

  save(game: SavedGame): void {
    this.waiting.set(game.id, JSON.stringify(game));
    this.writing ??= this.drain().finally(() => { this.writing = null; });
  }
  async find(id: string): Promise<SavedGame | null> {
    if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return null;
    const pending = this.waiting.get(id);
    if (pending) return JSON.parse(pending) as SavedGame;
    return readFile(join(this.directory, `${id}.json`), 'utf8').then((text) => JSON.parse(text) as SavedGame).catch(() => null);
  }
  async unfinished(): Promise<SavedGame[]> {
    await mkdir(this.directory, { recursive: true });
    const names = (await readdir(this.directory)).filter((name) => name.endsWith('.json'));
    const out: SavedGame[] = [];
    for (const name of names) {
      const game = await this.find(name.slice(0, -5));
      if (game && !game.outcome) out.push(game);
    }
    return out;
  }
  async flush(): Promise<void> { while (this.writing) await this.writing; }

  private async drain(): Promise<void> {
    await mkdir(this.directory, { recursive: true });
    for (;;) {
      const next = this.waiting.entries().next().value;
      if (!next) return;
      const [id, text] = next, path = join(this.directory, `${id}.json`);
      try {
        // Written aside then renamed, so a crash never leaves half a game.
        await writeFile(`${path}.tmp`, text);
        await rename(`${path}.tmp`, path);
      } catch (error) { console.error('save failed', id, error); }
      if (this.waiting.get(id) === text) this.waiting.delete(id);
    }
  }
}
