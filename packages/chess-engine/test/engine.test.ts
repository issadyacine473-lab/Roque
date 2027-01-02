import { Game, parseSan, Position } from '@roque/chess-core';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { decide, Engine, formatScore, parseInfo, PERSONAS, PERSONA_ORDER, reply, thinkingTime, traits, winPercent } from '../src/index.ts';
import { createNodeEngine } from '../src/node.ts';

const engine = createNodeEngine();
afterAll(() => engine.close());

describe('UCI client', () => {
  it('parses info lines and skips bounds', () => {
    expect(parseInfo('info depth 12 seldepth 18 multipv 2 score mate -3 nodes 100 nps 5 pv e2e4 e7e5')).toMatchObject({ rank: 2, depth: 12, score: { type: 'mate', value: -3 }, pv: ['e2e4', 'e7e5'] });
    expect(parseInfo('info depth 12 multipv 1 score cp 20 lowerbound nodes 1 pv e2e4')).toBeNull();
    expect(parseInfo('info string hello')).toBeNull();
  });
  it('finds mate in one and reports ranked lines', async () => {
    const mate = await engine.search({ fen: '6k1/5ppp/8/8/8/8/8/K2R4 w - - 0 1', depth: 6 }).result;
    expect(mate.best).toBe('d1d8');
    expect(mate.lines[0]!.score).toEqual({ type: 'mate', value: 1 });
    const many = await engine.search({ fen: new Game().startFen, depth: 8, multiPv: 3 }).result;
    expect(many.lines.map((l) => l.rank)).toEqual([1, 2, 3]);
  });
  it('can be stopped, queued and reused', async () => {
    const endless = engine.search({ fen: new Game().startFen });
    const second = engine.search({ fen: new Game().startFen, depth: 5 });
    setTimeout(() => endless.stop(), 60);
    expect((await endless.result).complete).toBe(false);
    expect((await second.result).complete).toBe(true);
  });
  it('castles king-takes-rook in Chess960', async () => {
    const result = await engine.search({ fen: 'bbq1rkrn/pppppppp/8/8/8/8/PPPPPPPP/BBQ1RKRN w KQkq - 0 1', depth: 4, chess960: true, searchMoves: ['f1g1'] }).result;
    expect(result.best).toBe('f1g1');
  });
});

describe('a silent engine', () => {
  it('is given up instead of waited for', async () => {
    vi.useFakeTimers();
    let say = (_: string) => {};
    const made = () => new Engine({ send: () => {}, close: () => {}, listen: (on) => { say = on; } });
    const mute = made(), first = mute.search({ fen: 'x' }).result.catch((e: Error) => e.message);
    vi.advanceTimersByTime(46_000);
    expect(await first).toMatch(/answer/);
    expect(mute.failed).toBe(true);
    // Once started, a review that stops moving is given up too, but not one that reports.
    const slow = made();
    say('uciok'); say('readyok');
    const second = slow.search({ fen: 'x', depth: 16 }).result.catch((e: Error) => e.message);
    vi.advanceTimersByTime(50_000);
    say('info string still here');
    vi.advanceTimersByTime(50_000);
    expect(slow.failed).toBe(false);
    vi.advanceTimersByTime(15_000);
    expect(await second).toMatch(/answer/);
    vi.useRealTimers();
  });
});

describe('scores', () => {
  it('maps to expected score and text', () => {
    expect(winPercent({ type: 'cp', value: 0 })).toBe(50);
    expect(winPercent({ type: 'mate', value: 3 })).toBeGreaterThan(97);
    expect([{ type: 'cp', value: 134 }, { type: 'cp', value: -40 }, { type: 'cp', value: 2 }, { type: 'mate', value: -2 }].map((s) => formatScore(s as never))).toEqual(['+1.3', '-0.4', '0.0', '-M2']);
  });
});

describe('opponents', () => {
  it('have playable opening lines', () => {
    for (const persona of Object.values(PERSONAS)) for (const line of [...persona.openings.white, ...persona.openings.black]) {
      const game = new Game();
      for (const san of line.split(' ')) game.play(parseSan(game.position, san) ?? expect.fail(`${persona.name}: ${line} at ${san}`));
    }
  });
  it('all answer legally, standard and Chess960', async () => {
    for (const id of PERSONA_ORDER.filter((p) => p !== 'architect')) {
      const game = new Game(id === 'noa' ? { fen: 'nrbkqbrn/pppppppp/8/8/8/8/PPPPPPPP/NRBKQBRN w KQkq - 0 1', chess960: true } : {});
      for (let i = 0; i < 20 && !game.outcome; i++) game.play((await reply(engine, game, PERSONAS[id])).move);
      expect(game.ply).toBeGreaterThan(4);
    }
  });
  it('recognise a sacrifice, and weigh it by temperament', () => {
    const position = Position.fromFen('r1bq1rk1/pppn1ppp/4pn2/3p4/1bPP4/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 1');
    const bxh7 = parseSan(position, 'Bxh7+')!;
    expect(traits(position, bxh7)).toMatchObject({ sacrifice: 0.4, check: 1, capture: 1 });
    const a3 = parseSan(position, 'a3')!;
    const line = (rank: number) => ({ rank, depth: 1, nodes: 1, nps: 1, pv: [], score: { type: 'cp' as const, value: 0 } });
    const options = [{ move: a3, uci: 'a2a3', loss: 0, line: line(1) }, { move: bxh7, uci: 'd3h7', loss: 3, line: line(2) }];
    const count = (id: 'viktor' | 'elias') => Array.from({ length: 300 }, (_, i) => decide(position, options, PERSONAS[id], () => ((Math.sin(i * 12.9898 + 1) * 43758.5453) % 1 + 1) % 1)).filter((c) => c.move === bxh7).length;
    expect(count('viktor')).toBeGreaterThan(count('elias') + 60);
  });
  it('spend less time when short of it', () => {
    const r = { move: new Game().position.legalMoves()[0]!, source: 'search' as const, line: null, candidates: [] };
    const at = (clock: number) => thinkingTime(PERSONAS.elena, { clock, increment: 0, reply: r, legalMoves: 30, ply: 30 }, () => 0.5);
    expect(at(600_000)).toBeGreaterThan(at(60_000));
    expect(at(2000)).toBeLessThanOrEqual(240);
  });
});
