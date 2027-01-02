'use client';

import { evaluateGame, review as makeReview, REVIEW_VERSION, type Evaluated, type Review } from '@roque/analysis';
import { addMove, createTree, Game, mainline, nodeAt, parsePgn, parseUci, Position, promoteNode, removeNode, writePgn, type GameTree, type Move } from '@roque/chess-core';
import { create } from 'zustand';
import { engine } from '@/lib/engine';
import { cardsFromReview } from '@/lib/insights';
import { identify, openingBook } from '@/lib/openings';
import { database, getGame, notifyStorage, type GameRecord } from '@/lib/storage';

interface State {
  tree: GameTree;
  /** Id of the node on the board. The tree is mutated in place; `revision` follows it. */
  at: string;
  revision: number;
  game: GameRecord | null;
  study: { id: string; title: string } | null;
  review: Review | null;
  /** The review under way, and what it has found so far. */
  running: { done: number; total: number; found: readonly Evaluated[] } | null;
  failed: boolean;
}

const blank = (fen?: string): Omit<State, 'revision'> => ({ tree: createTree(fen), at: '', game: null, study: null, review: null, running: null, failed: false });
export const useAnalysis = create<State>(() => ({ ...blank(), revision: 0 }));
const { setState: set, getState: get } = useAnalysis;
let job: { stop: () => void } | null = null;

const bump = (patch: Partial<State> = {}) => set((s) => ({ ...patch, revision: s.revision + 1 }));
const halt = () => { job?.stop(); job = null; };

export function treeOf(record: GameRecord): GameTree {
  const game = Game.fromUci(record.moves, { fen: record.startFen, chess960: record.chess960 });
  const tree = createTree(record.startFen, record.chess960);
  let node = tree.root;
  game.history.forEach(({ move }, i) => { node = addMove(node, move, record.chess960); node.clock = record.clocks?.[i]; });
  const date = new Date(record.playedAt).toISOString().slice(0, 10).replaceAll('-', '.');
  tree.headers = { Event: record.title ?? 'ROQUE', Site: 'ROQUE', Date: date, White: record.white.name, Black: record.black.name, Result: record.result, ...(record.timeControl ? { TimeControl: record.timeControl } : {}) };
  return tree;
}

export async function storedReview(id: string): Promise<Review | null> {
  const row = await (await database()).get('analyses', id);
  return row?.version === REVIEW_VERSION ? (row.data as Review) : null;
}

/** What the last reviews had worked out when they were stopped: the next screen goes on from there. */
const begun = new Map<string, readonly Evaluated[]>();

/** Runs and stores the review of one game. Resolves to null when stopped. */
export function reviewGame(record: GameRecord, depth: number, onProgress?: (done: number, total: number, found: readonly Evaluated[]) => void): { result: Promise<Review | null>; stop: () => void } {
  const input = { startFen: record.startFen, chess960: record.chess960, moves: record.moves, clocks: record.clocks };
  const key = `${record.id} ${depth}`;
  const run = evaluateGame(engine(), input, { depth, known: begun.get(key), onProgress(done, total, evaluations) { begun.set(key, evaluations); onProgress?.(done, total, evaluations); } });
  const result = run.result.then(async (evaluations) => {
    if (!evaluations) return null;
    const standard = record.startFen === Position.initial().toFen();
    const book = standard ? await openingBook().then((b) => identify(b, record.moves).ply, () => 0) : 0;
    const made = makeReview({ ...input, book }, evaluations);
    for (const e of made.evaluations) e.line = e.line.slice(0, 12);
    begun.clear();
    await (await database()).put('analyses', { id: record.id, at: Date.now(), version: REVIEW_VERSION, data: made });
    await cardsFromReview(record, made);
    notifyStorage();
    return made;
  });
  return { result, stop: run.stop };
}

export const analysis = {
  reset(fen?: string) { halt(); bump(blank(fen)); },

  async openGame(id: string): Promise<boolean> {
    if (get().game?.id === id) return true;
    halt();
    const record = await getGame(id);
    if (!record) return false;
    bump({ ...blank(), game: record, tree: treeOf(record), review: await storedReview(id) });
    return true;
  },
  async openStudy(id: string): Promise<boolean> {
    halt();
    const row = await (await database()).get('studies', id);
    if (!row) return false;
    bump({ ...blank(), tree: parsePgn(row.pgn), study: { id, title: row.title } });
    return true;
  },
  /** An imported game becomes an ordinary stored game, so that it can be reviewed like any other. */
  async importTree(tree: GameTree): Promise<string | null> {
    const nodes = mainline(tree.root);
    halt();
    if (!nodes.length) { bump({ ...blank(), tree }); return null; }
    const h = tree.headers;
    const result = h.Result === '1-0' || h.Result === '0-1' || h.Result === '1/2-1/2' ? h.Result : '*';
    const clocks = nodes.every((n) => n.clock !== undefined) ? nodes.map((n) => n.clock!) : undefined;
    const id = `i${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const rating = (key: string) => (Number(h[key]) > 0 ? Number(h[key]) : undefined);
    const side = (name: string | undefined, fallback: string) => (name && name !== '?' ? name : fallback);
    const record: GameRecord = {
      id, source: 'import', playedAt: /^\d{4}\.\d\d\.\d\d$/.test(h.Date ?? '') ? Date.parse(h.Date!.replaceAll('.', '-')) : Date.now(), startFen: tree.root.position.toFen(), chess960: tree.chess960, moves: nodes.map((n) => n.uci), clocks,
      timeControl: null, category: null, rated: false, white: { name: side(h.White, '1'), rating: rating('WhiteElo') }, black: { name: side(h.Black, '2'), rating: rating('BlackElo') }, you: null, result, reason: null, title: h.Event && h.Event !== '?' ? h.Event : undefined,
    };
    await (await database()).put('games', record);
    notifyStorage();
    bump({ ...blank(), game: record, tree });
    return id;
  },

  go(id: string) { if (nodeAt(get().tree.root, id)) set({ at: id }); },
  play(move: Move) { const { tree, at } = get(); const node = addMove(nodeAt(tree.root, at) ?? tree.root, move, tree.chess960); bump({ at: node.id }); },
  /** Plays a whole line as a variation and stops on its first move. */
  insert(from: string, line: readonly string[]) {
    const { tree } = get();
    let node = nodeAt(tree.root, from) ?? tree.root;
    for (const uci of line) {
      const move = parseUci(node.position, uci);
      if (!move) break;
      node = addMove(node, move, tree.chess960);
    }
    bump();
    return node.id;
  },
  remove(id: string) { const { tree, at } = get(); const parent = removeNode(tree.root, id); bump({ at: at.startsWith(id) ? parent : at }); },
  promote(id: string) { promoteNode(get().tree.root, id); bump(); },
  annotate(id: string, patch: { comment?: string; nag?: number }) {
    const node = nodeAt(get().tree.root, id);
    if (!node) return;
    if (patch.comment !== undefined) node.comment = patch.comment;
    if (patch.nag !== undefined) node.nags = node.nags.includes(patch.nag) ? node.nags.filter((x) => x !== patch.nag) : [...node.nags.filter((x) => x > 6), patch.nag];
    bump();
  },

  /** A second try with a fresh engine costs nothing: what was worked out is kept. */
  async run(depth: number, tries = 2) {
    const { game } = get();
    if (!game || get().running) return;
    set({ running: { done: 0, total: game.moves.length + 1, found: [] }, failed: false });
    const mine = reviewGame(game, depth, (done, total, found) => job === mine && set({ running: { done, total, found } }));
    job = mine;
    try {
      const review = await mine.result;
      if (job === mine) bump({ running: null, review: review ?? get().review });
    } catch {
      if (job !== mine) return;
      set({ running: null, failed: tries <= 1 });
      if (tries > 1) void analysis.run(depth, tries - 1);
    }
  },
  stop() { halt(); set({ running: null }); },

  async save(title: string) {
    const { tree, study } = get();
    const id = study?.id ?? `s${Date.now().toString(36)}`;
    await (await database()).put('studies', { id, title, updatedAt: Date.now(), pgn: writePgn(tree) });
    notifyStorage();
    set({ study: { id, title } });
  },
  pgn: () => writePgn(get().tree),
};
