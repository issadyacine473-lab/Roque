import { expect, it } from 'vitest';
import { DAY, newSchedule, recommend, reschedule, type CoachedGame } from '../src/index.ts';

const move = (ply: number, kind: string, cost: number, color = 'w', phase = 'middlegame') => ({ ply, color, phase, before: 60, after: 60 - cost, explanation: { motif: { kind }, from: 'after', line: [] } });
const game = (id: string, moves: unknown[]) => ({ id, you: 'w', review: { moves } }) as unknown as CoachedGame;

it('ranks recurring weaknesses by cost and ignores one-off slips and the opponent', () => {
  const list = recommend([game('a', [move(3, 'allowsFork', 20), move(9, 'hangs', 30), move(10, 'hangs', 50, 'b')]), game('b', [move(5, 'missesFork', 15), move(7, 'hangs', 25), move(21, 'missesMate', 30)])]);
  expect(list.map((r) => [r.weakness, r.count, r.cost])).toEqual([['hanging', 2, 55], ['fork', 2, 35]]);
});

it('spaces reviews out, and starts again after a lapse', () => {
  let card = newSchedule(0);
  const intervals = [];
  for (let i = 0; i < 4; i++) { card = reschedule(card, 'good', card.due); intervals.push(card.interval); }
  expect(intervals).toEqual([1, 4, 11, 30]);
  const lapsed = reschedule(card, 'again', 0);
  expect(lapsed).toMatchObject({ reps: 0, lapses: 1 });
  expect(lapsed.due).toBeLessThan(DAY);
});
