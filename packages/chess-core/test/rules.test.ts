import { describe, expect, it } from 'vitest';
import { Game, mainline, materialOf, parsePgn, parseSan, parseUci, Position, toSan, writePgn } from '../src/index.ts';

const playSan = (game: Game, line: string) => {
  for (const san of line.split(/\s+/)) game.play(parseSan(game.position, san) ?? expect.fail(`illegal ${san}`));
  return game;
};

describe('endings', () => {
  it('checkmate', () => expect(playSan(new Game(), 'f3 e5 g4 Qh4').outcome).toEqual({ result: '0-1', winner: 'b', reason: 'checkmate' }));
  it('stalemate', () => expect(new Game({ fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1' }).outcome?.reason).toBe('stalemate'));

  it('threefold is claimable, never automatic; fivefold is automatic', () => {
    const game = playSan(new Game(), 'Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1');
    expect(game.claimableDraw()).toBeNull();
    expect(game.claimableDraw(parseSan(game.position, 'Ng8')!)).toBe('threefoldRepetition');
    playSan(game, 'Ng8');
    expect(game.outcome).toBeNull();
    expect(game.claimableDraw()).toBe('threefoldRepetition');
    playSan(game, 'Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8');
    expect(game.outcome?.reason).toBe('fivefoldRepetition');
  });

  it('a lost castling right makes a different position', () => {
    const game = playSan(new Game({ fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1' }), 'Ra2 Ra7 Ra1 Ra8 Ra2 Ra7 Ra1 Ra8');
    expect(game.repetitions()).toBe(2);
  });

  it('en passant only counts when it can be played', () => {
    expect(playSan(new Game(), 'e4').position.key()).toContain('KQkq -');
    expect(playSan(new Game(), 'e4 a6 e5 d5').position.key()).toContain('KQkq d6');
    // The capture would expose the king along the fifth rank.
    const pinned = playSan(new Game({ fen: '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1' }), 'g3 Kg5 e4');
    expect(pinned.position.toFen()).toContain(' e3 ');
    const exposed = new Game({ fen: '8/8/8/K2pP2r/8/8/8/7k w - d6 0 1' });
    expect(exposed.position.toFen()).toContain(' w - - ');
  });

  it('fifty moves on claim, seventy-five automatically, mate first', () => {
    expect(new Game({ fen: '8/8/4k3/8/8/4K3/8/7R w - - 99 80' }).claimableDraw()).toBeNull();
    const fifty = new Game({ fen: '8/8/4k3/8/8/4K3/8/7R w - - 100 80' });
    expect(fifty.outcome).toBeNull();
    expect(fifty.claimDraw()?.reason).toBe('fiftyMoves');
    expect(playSan(new Game({ fen: '8/8/4k3/8/8/4K3/8/7R w - - 149 100' }), 'Rh2').outcome?.reason).toBe('seventyFiveMoves');
    expect(playSan(new Game({ fen: '7k/8/6K1/8/8/8/8/R7 w - - 149 100' }), 'Ra8').outcome?.reason).toBe('checkmate');
  });

  it('dead positions, blocked pawn chains included', () => {
    for (const fen of [
      '8/8/4k3/8/8/4K3/8/8 w - - 0 1', '8/8/4k3/8/8/4K3/8/6N1 w - - 0 1', '8/8/4kb2/8/8/4KB2/8/8 w - - 0 1'.replace('kb2', 'k1b1'),
      '8/8/3k4/1p1p1p1p/1P1P1P1P/3K4/8/8 w - - 0 1',
    ]) expect(Position.fromFen(fen).isDead(), fen).toBe(true);
    for (const fen of [
      '8/8/4kb2/8/8/4KB2/8/8 w - - 0 1', '8/8/4k3/8/8/4K3/8/5NN1 w - - 0 1', '8/8/4k3/8/8/4K3/7P/8 w - - 0 1',
      '8/8/3k4/1p1p4/1P1P4/3K4/8/8 w - - 0 1', '8/8/4kn2/8/8/4KN2/8/8 w - - 0 1',
    ]) expect(Position.fromFen(fen).isDead(), fen).toBe(false);
  });

  it('flag fall is a draw when mate is impossible', () => {
    expect(new Game({ fen: '8/8/4k3/8/8/4K3/7P/8 w - - 0 1' }).flag('w')).toMatchObject({ result: '1/2-1/2', reason: 'timeoutInsufficientMaterial' });
    expect(new Game({ fen: '8/8/4k3/8/8/4K3/7P/8 w - - 0 1' }).flag('b')).toMatchObject({ result: '1-0', reason: 'timeout' });
    expect(new Game({ fen: '8/8/4kn2/8/8/4K3/7P/8 w - - 0 1' }).flag('w')).toMatchObject({ result: '0-1' });
    expect(new Game({ fen: '8/8/4kn2/8/8/4K3/7Q/8 w - - 0 1' }).flag('w')).toMatchObject({ result: '1/2-1/2' });
  });

  it('ignores moves once over', () => {
    const game = new Game();
    game.resign('w');
    expect(() => playSan(game, 'e4')).toThrow();
    expect(game.agreeDraw()).toMatchObject({ result: '0-1', reason: 'resignation' });
  });
});

describe('moves', () => {
  it('all four promotions', () => {
    const p = Position.fromFen('8/P6k/8/8/8/8/8/K7 w - - 0 1');
    expect(['q', 'r', 'b', 'n'].map((t) => toSan(p, parseUci(p, `a7a8${t}`)!))).toEqual(['a8=Q', 'a8=R', 'a8=B', 'a8=N']);
    expect(parseUci(p, 'a7a8')).toBeNull();
    expect(p.needsPromotion(48, 56)).toBe(true);
  });
  it('castles by king move or by dropping the king on the rook', () => {
    const p = Position.fromFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    for (const uci of ['e1g1', 'e1h1']) expect(toSan(p, parseUci(p, uci)!)).toBe('O-O');
    for (const uci of ['e1c1', 'e1a1']) expect(toSan(p, parseUci(p, uci)!)).toBe('O-O-O');
  });
  it('rejects malformed positions', () => {
    for (const fen of ['', '8/8/8/8/8/8/8/8 w - - 0 1', 'P6k/8/8/8/8/8/8/K7 w - - 0 1', '9/8/8/8/8/8/8/K6k w - - 0 1', '6k1/6Q1/8/8/8/8/8/K7 w - - 0 1', 'kk6/8/8/8/8/8/8/K7 w - - 0 1'])
      expect(Position.tryFen(fen), fen).toBeNull();
  });
  it('material balance', () => {
    expect(materialOf(Position.fromFen('4k3/8/8/8/8/8/PP6/4K1N1 w - - 0 1'))).toEqual({ surplus: { w: { n: 1, p: 2 }, b: {} }, balance: 5 });
  });
});

describe('PGN', () => {
  const source = `[Event "Test \\"A\\""]
[White "A"]
[Black "B"]
[Result "1-0"]

{Opening note} 1. e4 {[%clk 0:03:00] best by test} e5 2. Nf3! (2. f4 exf4 (2... d5 3. exd5) 3. Nf3) 2... Nc6 $14 3. Bb5 a6 ; spanish
4. O-O?? 1-0`;
  it('reads comments, clocks, nags and nested variations', () => {
    const tree = parsePgn(source);
    expect(tree.headers.Event).toBe('Test "A"');
    expect(mainline(tree.root).map((n) => n.san)).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'O-O']);
    const [e4, e5, nf3, nc6, , a6, castle] = mainline(tree.root);
    expect(tree.root.comment).toBe('Opening note');
    expect(e4).toMatchObject({ clock: 180, comment: 'best by test' });
    expect(nf3!.nags).toEqual([1]);
    expect(nc6!.nags).toEqual([14]);
    expect(a6!.comment).toBe('spanish');
    expect(castle!.nags).toEqual([4]);
    expect(e5!.children.map((n) => n.san)).toEqual(['Nf3', 'f4']);
    expect(e5!.children[1]!.children.map((n) => n.san)).toEqual(['exf4', 'd5']);
  });
  it('round-trips', () => {
    const once = writePgn(parsePgn(source));
    expect(writePgn(parsePgn(once))).toBe(once);
    expect(once.replace(/\n/g, ' ')).toContain('2. Nf3 $1 (2. f4 exf4 (2... d5 3. exd5) 3. Nf3)');
  });
  it('round-trips Chess960 and custom starts', () => {
    const tree = parsePgn('[Variant "Chess960"]\n[FEN "bqnrkrnb/pppppppp/8/8/8/8/PPPPPPPP/BQNRKRNB w KQkq - 0 1"]\n\n1. Nb3 Nb6 2. Nf3 Nf6 3. O-O-O *');
    expect(writePgn(tree)).toContain('3. O-O-O');
    const black = parsePgn('[FEN "4k3/8/8/8/8/8/4P3/4K3 b - - 0 10"]\n\n10... Kd7 11. e4 *');
    expect(writePgn(black)).toContain('10... Kd7 11. e4');
  });
  it('reports the offending move', () => expect(() => parsePgn('1. e4 e5 2. Ke3 *')).toThrow(/Ke3/));
});
