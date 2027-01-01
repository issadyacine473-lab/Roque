import { describe, expect, it } from 'vitest';
import { formatTimeControl, isUsernameAllowed, parseTimeControl, speedOf, TIME_CONTROLS } from '../src/index.ts';
import { clientMessage } from '../src/protocol.ts';

describe('time controls', () => {
  it('files every advertised control under its own category', () => {
    for (const [speed, list] of Object.entries(TIME_CONTROLS)) for (const text of list) {
      const tc = parseTimeControl(text)!;
      expect(formatTimeControl(tc)).toBe(text);
      expect(speedOf(tc), text).toBe(speed);
    }
  });
  it('bounds custom input', () => {
    for (const bad of ['0+0', '999+0', '5', '-1+0', '5+999', '0d', '15d', '']) expect(parseTimeControl(bad), bad).toBeNull();
    expect(parseTimeControl('0.5+0')).toEqual({ initial: 30, increment: 0 });
    expect(speedOf(parseTimeControl('3d')!)).toBe('correspondence');
  });
});

describe('protocol', () => {
  it('rejects malformed input', () => {
    for (const bad of [{}, { t: 'move', game: 'abcdef12', uci: 'e9e4', ply: 0 }, { t: 'seek', setup: { timeControl: '0+0' } }, { t: 'chat', game: 'abcdef12', text: '   ' }, { t: 'nope' }])
      expect(clientMessage.safeParse(bad).success).toBe(false);
    expect(clientMessage.parse({ t: 'seek', setup: { timeControl: '3+2' } })).toMatchObject({ setup: { rated: false, variant: 'standard', color: 'random' } });
  });
  it('usernames', () => {
    expect(['Magnus', 'a_b-c1'].every(isUsernameAllowed)).toBe(true);
    expect(['ab', '1abc', 'admin', 'Guest-1234', 'x'.repeat(21), 'é123'].some(isUsernameAllowed)).toBe(false);
  });
});
