import { Game, parseSan, parseUci, Position, toUci } from '@roque/chess-core';
import { winPercent } from '@roque/chess-engine';
import { createNodeEngine } from '@roque/chess-engine/node';
import { afterAll, describe, expect, it } from 'vitest';
import { ENDGAMES } from '../src/features/training/content/endgames';
import { CLASSICS } from '../src/features/training/content/history';
import { LESSONS } from '../src/features/training/content/lessons';

const engine = createNodeEngine();
const play = (game: Game, san: string) => { const move = parseSan(game.position, san); if (move) game.play(move); return move !== null; };
afterAll(() => engine.close());

describe('lessons', () => {
  for (const lesson of LESSONS) for (const [i, step] of lesson.steps.entries()) if (step.play) {
    it(`${lesson.id} ${i + 1}`, async () => {
      const position = Position.fromFen(step.fen);
      for (const uci of step.play!) expect(parseUci(position, uci), uci).not.toBeNull();
      if (lesson.rule) return;
      const { lines } = await engine.search({ fen: step.fen, depth: 16, multiPv: 1 }).result;
      for (const uci of step.play!) {
        const { lines: [own] } = await engine.search({ fen: step.fen, depth: 16, searchMoves: [uci] }).result;
        expect(winPercent(lines[0]!.score) - winPercent(own!.score), uci).toBeLessThan(6);
      }
    });
  }
  it('uses each id once', () => expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length));
});

describe('endgames', () => {
  for (const e of ENDGAMES) it(`${e.id} is a ${e.goal}`, async () => {
    const { lines: [line] } = await engine.search({ fen: e.fen, depth: 30 }).result;
    const value = line!.score.type === 'mate' ? Math.sign(line!.score.value) * 10_000 : line!.score.value;
    if (e.goal === 'win') expect(value).toBeGreaterThan(150); // bishop and knight is won, but the small network rates it low
    else expect(Math.abs(value)).toBeLessThan(60);
  });
});

describe('classics', () => {
  for (const c of CLASSICS) it(c.id, () => {
    const game = new Game();
    for (const san of c.moves.split(' ')) expect(play(game, san), san).toBe(true);
    const last = game.position;
    if (c.moves.endsWith('#')) expect(last.isCheckmate()).toBe(true);
    for (const m of c.moments) { expect(game.history[m.ply - 1]!.san).toBe(m.san); expect(m.ply % 2 === 1 ? 'w' : 'b').toBe(c.side); }
    for (const { uci, move } of game.history) expect(toUci(move)).toBe(uci);
  });
});
