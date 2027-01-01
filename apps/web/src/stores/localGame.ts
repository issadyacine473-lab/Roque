'use client';

import { Game, type Color, type Move, type Outcome } from '@roque/chess-core';
import { PERSONAS, reply, thinkingTime, toCentipawns, type PersonaId } from '@roque/chess-engine';
import { categoryOf, parseTimeControl } from '@roque/shared';
import { create } from 'zustand';
import { engine } from '@/lib/engine';
import { play, playMove } from '@/lib/sound';
import { saveGame, type GameRecord } from '@/lib/storage';

export interface LocalConfig {
  mode: 'computer' | 'local';
  persona: PersonaId | null;
  /** Side held against the computer; null when two people share the board. */
  you: Color | null;
  fen: string | null;
  chess960: boolean;
  control: string | null;
  autoFlip: boolean;
}

export interface ClockState {
  w: number;
  b: number;
  running: Color | null;
  at: number;
}

export type Mood = 'start' | 'ahead' | 'behind' | 'won' | 'lost';

interface Snapshot {
  v: 1;
  id: string;
  config: LocalConfig;
  moves: string[];
  clocks: number[];
  clock: ClockState | null;
  seconds?: number;
  names?: { white: string; black: string };
}

interface State {
  id: string | null;
  config: LocalConfig | null;
  game: Game | null;
  /** `game` is mutated in place; this number changes with it. */
  revision: number;
  clock: ClockState | null;
  clocks: number[];
  outcome: Outcome | null;
  thinking: boolean;
  engineError: boolean;
  mood: Mood | null;
  names: { white: string; black: string };
  begin: (config: LocalConfig, names: { you: string; white: string; black: string }) => void;
  restore: () => boolean;
  move: (move: Move) => void;
  takeBack: () => void;
  resign: () => void;
  agreeDraw: () => void;
  claimDraw: () => void;
  pause: () => void;
  resume: () => void;
  close: () => void;
  retryEngine: () => void;
}

const KEY = 'roque:current';
const newId = () => `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
let flagTimer: ReturnType<typeof setTimeout> | undefined;
/** Bumped whenever the position stops being the one the engine was asked about. */
let epoch = 0;
/** Time actually spent on the game. A move that took longer than five minutes counts as an absence. */
let seconds = 0;
let movedAt = 0;
const spend = () => { const now = Date.now(); if (movedAt) seconds += Math.min(300, (now - movedAt) / 1000); movedAt = now; };

function saved(): Snapshot | null {
  try {
    const snapshot = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Snapshot | null;
    return snapshot?.v === 1 ? snapshot : null;
  } catch {
    return null;
  }
}
/** A game worth offering to resume: one where something was played. */
export const hasSavedGame = (): Snapshot | null => { const snapshot = saved(); return snapshot?.moves.length ? snapshot : null; };

export const useLocalGame = create<State>()((set, get) => {
  const persist = () => {
    const { id, config, game, clocks, clock, names } = get();
    if (!id || !config || !game) return;
    const snapshot: Snapshot = { v: 1, id, config, names, moves: game.history.map((h) => h.uci), clocks, clock, seconds: Math.round(seconds) };
    try { localStorage.setItem(KEY, JSON.stringify(snapshot)); } catch { /* storage full or disabled: the game goes on */ }
  };

  const left = (clock: ClockState, color: Color, now = Date.now()) => clock[color] - (clock.running === color ? now - clock.at : 0);

  const armFlag = () => {
    clearTimeout(flagTimer);
    const { clock, outcome } = get();
    if (!clock?.running || outcome) return;
    const color = clock.running;
    flagTimer = setTimeout(() => {
      const state = get();
      if (!state.game || state.outcome || !state.clock || left(state.clock, color) > 0) return armFlag();
      finish(state.game.flag(color));
    }, Math.max(0, left(clock, color)) + 15);
  };

  const finish = (outcome: Outcome) => {
    epoch++;
    spend();
    clearTimeout(flagTimer);
    const { clock, config, game, id, clocks, names } = get();
    const now = Date.now();
    const stopped = clock && { w: Math.max(0, left(clock, 'w', now)), b: Math.max(0, left(clock, 'b', now)), running: null, at: now };
    const you = config?.you ?? null;
    set((s) => ({ outcome, clock: stopped, thinking: false, revision: s.revision + 1, mood: config?.persona ? (outcome.winner === null ? null : outcome.winner === you ? 'lost' : 'won') : null }));
    play('end');
    localStorage.removeItem(KEY);
    if (!game || !id || !config || game.ply < 2) return;
    const tc = config.control ? parseTimeControl(config.control) : null;
    const record: GameRecord = {
      id, source: config.mode, playedAt: now, startFen: game.startFen, chess960: game.chess960, moves: game.history.map((h) => h.uci), clocks: clocks.length ? clocks : undefined,
      timeControl: config.control, category: tc ? categoryOf(tc, config.chess960 ? 'chess960' : 'standard') : null, rated: false,
      white: { name: names.white, persona: config.persona && you === 'b' ? config.persona : undefined }, black: { name: names.black, persona: config.persona && you === 'w' ? config.persona : undefined },
      you, result: outcome.result, reason: outcome.reason, seconds: Math.round(seconds),
    };
    void saveGame(record).catch(() => undefined);
  };

  const commit = (move: Move) => {
    const { game, clock, config } = get();
    if (!game || game.outcome) return;
    spend();
    const mover = game.turn;
    const before = game.position;
    const entry = game.play(move);
    epoch++;
    const now = Date.now();
    let nextClock = clock;
    if (clock && config?.control) {
      const increment = (parseTimeControl(config.control)?.increment ?? 0) * 1000;
      const first = game.ply === 1;
      const remaining = first ? clock[mover] : left(clock, mover, now) + increment;
      nextClock = { ...clock, [mover]: remaining, running: game.turn, at: now };
    }
    set((s) => ({ revision: s.revision + 1, clock: nextClock, clocks: nextClock ? [...s.clocks, Math.round(nextClock[mover] / 100) / 10] : s.clocks }));
    playMove({ capture: before.isCapture(move), castle: move.castle !== undefined, check: entry.position.inCheck(), promotion: move.promotion !== undefined });
    if (game.outcome) return finish(game.outcome);
    persist();
    armFlag();
    void respond();
  };

  const respond = async () => {
    const { game, config } = get();
    if (!game || !config?.persona || game.outcome || game.turn === config.you) return;
    const persona = PERSONAS[config.persona];
    const ticket = epoch;
    const asked = performance.now();
    set({ thinking: true, engineError: false });
    try {
      const choice = await reply(engine(), game, persona);
      if (ticket !== epoch) return;
      const { clock } = get();
      const wait = thinkingTime(persona, {
        clock: clock ? left(clock, game.turn) : null, increment: (config.control ? (parseTimeControl(config.control)?.increment ?? 0) : 0) * 1000,
        reply: choice, legalMoves: game.position.legalMoves().length, ply: game.ply,
      }) - (performance.now() - asked);
      if (wait > 0) await new Promise((done) => setTimeout(done, wait));
      if (ticket !== epoch) return;
      set({ thinking: false });
      if (choice.line && game.ply > 12 && game.ply % 6 < 2) {
        const cp = toCentipawns(choice.line.score);
        const mood = cp > 250 ? 'ahead' : cp < -250 ? 'behind' : null;
        if (mood && mood !== get().mood) set({ mood });
      }
      commit(choice.move);
    } catch {
      if (ticket === epoch) set({ thinking: false, engineError: true });
    }
  };

  return {
    id: null, config: null, game: null, revision: 0, clock: null, clocks: [], outcome: null, thinking: false, engineError: false, mood: null, names: { white: '', black: '' },

    begin(config, names) {
      epoch++;
      seconds = 0;
      movedAt = Date.now();
      clearTimeout(flagTimer);
      const tc = config.control ? parseTimeControl(config.control) : null;
      const initial = tc?.initial ? tc.initial * 1000 : null;
      const game = new Game({ fen: config.fen ?? undefined, chess960: config.chess960 });
      set((s) => ({
        id: newId(), config, game, revision: s.revision + 1, outcome: game.outcome, thinking: false, engineError: false, mood: config.persona ? 'start' : null, clocks: [], names,
        clock: initial === null ? null : { w: initial, b: initial, running: null, at: Date.now() },
      }));
      engineNewGame();
      persist();
      play('start');
      void respond();
    },

    restore() {
      if (get().game) return true;
      const snapshot = saved();
      if (!snapshot) return false;
      try {
        const game = Game.fromUci(snapshot.moves, { fen: snapshot.config.fen ?? undefined, chess960: snapshot.config.chess960 });
        if (game.outcome) { localStorage.removeItem(KEY); return false; }
        epoch++;
        seconds = snapshot.seconds ?? 0;
        movedAt = Date.now();
        // Time away from a local game is not charged to anyone.
        const clock = snapshot.clock && { ...snapshot.clock, running: null, at: Date.now() };
        set((s) => ({ id: snapshot.id, config: snapshot.config, game, clock, clocks: snapshot.clocks, outcome: null, thinking: false, engineError: false, mood: null, names: snapshot.names ?? s.names, revision: s.revision + 1 }));
        return true;
      } catch {
        localStorage.removeItem(KEY);
        return false;
      }
    },

    move: commit,

    takeBack() {
      const { game, config, outcome } = get();
      if (!game || outcome || game.ply === 0) return;
      const plies = config?.persona && game.turn === config.you ? 2 : 1;
      if (game.ply < plies) return;
      epoch++;
      game.undo(plies);
      set((s) => ({ revision: s.revision + 1, clocks: s.clocks.slice(0, game.ply), thinking: false, clock: s.clock && { ...s.clock, w: left(s.clock, 'w'), b: left(s.clock, 'b'), running: game.ply ? game.turn : null, at: Date.now() } }));
      persist();
      armFlag();
      void respond();
    },

    resign() {
      const { game, config } = get();
      if (game && !game.outcome) finish(game.resign(config?.you ?? game.turn));
    },
    agreeDraw() {
      const { game } = get();
      if (game && !game.outcome) finish(game.agreeDraw());
    },
    claimDraw() {
      const outcome = get().game?.claimDraw();
      if (outcome) finish(outcome);
    },

    pause() {
      epoch++;
      clearTimeout(flagTimer);
      set((s) => ({ thinking: false, clock: s.clock && { w: left(s.clock, 'w'), b: left(s.clock, 'b'), running: null, at: Date.now() } }));
      if (!get().outcome) persist();
    },
    resume() {
      const { game, clock, outcome } = get();
      if (!game || outcome) return;
      if (clock && game.ply > 0) set({ clock: { ...clock, running: game.turn, at: Date.now() } });
      armFlag();
      void respond();
    },
    close() {
      epoch++;
      clearTimeout(flagTimer);
      localStorage.removeItem(KEY);
      set((s) => ({ id: null, config: null, game: null, outcome: null, clock: null, clocks: [], thinking: false, mood: null, revision: s.revision + 1 }));
    },
    retryEngine: () => void respond(),
  };
});

function engineNewGame() {
  try { engine().newGame(); } catch { /* reported when the first reply fails */ }
}

