import { fileOf, opposite, rankOf, toUci, type Color, type Move, type PieceType, type Position, type Square } from '@roque/chess-core';
import type { Score } from '@roque/chess-engine';
import { balance, exchange, threatened, VALUE } from './exchange.ts';
import type { Phase } from './phases.ts';

/**
 * What a mistake did, stated only when it can be checked on the board. `line`
 * starts from the position the explanation talks about and can be played out.
 */
export type Motif =
  | { kind: 'allowsMate'; moves: number; backRank: boolean }
  | { kind: 'missesMate'; moves: number }
  | { kind: 'hangs'; piece: PieceType; square: Square; loss: number }
  | { kind: 'allowsFork'; by: PieceType; square: Square; targets: PieceType[] }
  | { kind: 'missesFork'; by: PieceType; square: Square; targets: PieceType[] }
  | { kind: 'missesCapture'; piece: PieceType; square: Square; gain: number }
  | { kind: 'allowsPin' | 'missesPin'; by: PieceType; pinned: PieceType; square: Square; behind: PieceType }
  | { kind: 'losesMaterial'; points: number; moves: number }
  | { kind: 'missesMaterial'; points: number; moves: number }
  | { kind: 'allowsPromotion'; square: Square }
  | { kind: 'weakensKing'; square: Square }
  | { kind: 'staysUndeveloped' }
  | { kind: 'badTrade'; ahead: boolean }
  | { kind: 'drift' };

export interface Explanation { motif: Motif; /** UCI moves from the position after the mistake (`after`) or before it (`instead`). */ from: 'after' | 'instead'; line: string[] }

const moveOf = (position: Position, uci: string | undefined): Move | null => (uci ? position.legalMoves().find((m) => toUci(m, false) === uci || toUci(m, true) === uci) ?? null : null);

/** Plays a variation as far as it is legal. */
export function playLine(position: Position, line: readonly string[], limit = line.length): { positions: Position[]; moves: Move[] } {
  const positions: Position[] = [];
  const moves: Move[] = [];
  let current = position;
  for (const uci of line.slice(0, limit)) {
    const move = moveOf(current, uci);
    if (!move) break;
    current = current.play(move);
    positions.push(current);
    moves.push(move);
  }
  return { positions, moves };
}

function fork(before: Position, move: Move): { by: PieceType; targets: PieceType[] } | null {
  const after = before.play(move);
  const piece = after.at(move.to);
  if (!piece || piece.type === 'k') return null;
  const targets = threatened(after, move.to);
  if (targets.length < 2) return null;
  // A forking piece that can simply be taken is no fork.
  if (after.legalMoves().some((m) => m.to === move.to && exchange(after, m) > 0)) return null;
  return { by: piece.type, targets: targets.map((sq) => after.at(sq)!.type).sort((a, b) => VALUE[b] - VALUE[a]) };
}

const DIRECTIONS = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] } as const;

/** A line piece that now aims at a piece with something dearer right behind it. */
function pin(before: Position, move: Move): { by: PieceType; pinned: PieceType; square: Square; behind: PieceType } | null {
  const after = before.play(move);
  const piece = after.at(move.to);
  if (!piece || !['b', 'r', 'q'].includes(piece.type)) return null;
  const directions = [...(piece.type !== 'r' ? DIRECTIONS.b : []), ...(piece.type !== 'b' ? DIRECTIONS.r : [])];
  for (const [df, dr] of directions) {
    let first: { type: PieceType; square: Square } | null = null;
    for (let f = fileOf(move.to) + df, r = rankOf(move.to) + dr; f >= 0 && f < 8 && r >= 0 && r < 8; f += df, r += dr) {
      const sq = r * 8 + f;
      const hit = after.at(sq);
      if (!hit) continue;
      if (hit.color === piece.color) break;
      if (!first) { if (hit.type === 'k' || hit.type === 'p') break; first = { type: hit.type, square: sq }; continue; }
      if (hit.type === 'k' || VALUE[hit.type] > Math.max(VALUE[first.type], VALUE[piece.type])) return { by: piece.type, pinned: first.type, square: first.square, behind: hit.type };
      break;
    }
  }
  return null;
}

/** Material swing for `color` once a line has gone quiet. */
function swing(position: Position, line: readonly string[], color: Color): { points: number; moves: number } {
  const start = balance(position, color);
  const { positions, moves } = playLine(position, line, 10);
  let settled = { points: 0, moves: 0 };
  let current = position;
  positions.forEach((next, i) => {
    const noisy = current.isCapture(moves[i]!) || moves[i]!.promotion !== undefined;
    const reply = positions[i + 1] && (next.isCapture(moves[i + 1]!) || moves[i + 1]!.promotion !== undefined);
    if (noisy && !reply) settled = { points: balance(next, color) - start, moves: Math.ceil((i + 1) / 2) };
    current = next;
  });
  return settled;
}

const isBackRankMate = (position: Position, loser: Color) => position.isCheckmate() && rankOf(position.king(loser)) === (loser === 'w' ? 0 : 7) && position.attackers(position.king(loser), opposite(loser)).some((sq) => rankOf(sq) === rankOf(position.king(loser)));

export function explain({ before, move, played, bestLine, replyLine, scoreBefore, scoreAfter, phase }: {
  before: Position; move: Move; played: Position; bestLine: readonly string[]; replyLine: readonly string[];
  /** Both from the mover's side. */
  scoreBefore: Score; scoreAfter: Score; phase: Phase;
}): Explanation {
  const mover = before.turn;
  const best = moveOf(before, bestLine[0]);
  const reply = moveOf(played, replyLine[0]);
  const after = (motif: Motif, length = 6): Explanation => ({ motif, from: 'after', line: replyLine.slice(0, length) });
  const instead = (motif: Motif, length = 7): Explanation => ({ motif, from: 'instead', line: bestLine.slice(0, length) });

  if (scoreAfter.type === 'mate' && scoreAfter.value < 0) {
    const moves = Math.abs(scoreAfter.value);
    const { positions } = playLine(played, replyLine);
    return after({ kind: 'allowsMate', moves, backRank: positions.length > 0 && isBackRankMate(positions.at(-1)!, mover) }, moves * 2 - 1);
  }
  if (scoreBefore.type === 'mate' && scoreBefore.value > 0 && scoreAfter.type !== 'mate') return instead({ kind: 'missesMate', moves: scoreBefore.value }, scoreBefore.value * 2 - 1);

  const lost = swing(played, replyLine, mover);
  const missed = best ? swing(before, bestLine, mover) : { points: 0, moves: 0 };
  if (reply) {
    if (reply.promotion && lost.points <= -2) return after({ kind: 'allowsPromotion', square: reply.to });
    const victim = reply.enPassant === undefined && reply.castle === undefined ? played.at(reply.to) : null;
    const loss = victim ? exchange(played, reply) : 0;
    if (victim && loss >= 2 && lost.points <= -2) return after({ kind: 'hangs', piece: victim.type, square: reply.to, loss });
    const forked = fork(played, reply);
    if (forked && lost.points <= -1) return after({ kind: 'allowsFork', by: forked.by, square: reply.to, targets: forked.targets });
    const pinned = pin(played, reply);
    if (pinned && lost.points <= -2) return after({ kind: 'allowsPin', ...pinned });
  }
  if (best && missed.points >= 2 && missed.points > lost.points + 1) {
    const victim = best.enPassant === undefined && best.castle === undefined ? before.at(best.to) : null;
    const gain = victim ? exchange(before, best) : 0;
    if (victim && gain >= 2) return instead({ kind: 'missesCapture', piece: victim.type, square: best.to, gain });
    const forked = fork(before, best);
    if (forked) return instead({ kind: 'missesFork', by: forked.by, square: best.to, targets: forked.targets });
    const pinned = pin(before, best);
    if (pinned) return instead({ kind: 'missesPin', ...pinned });
    return instead({ kind: 'missesMaterial', points: missed.points, moves: missed.moves });
  }
  if (lost.points <= -1) return after({ kind: 'losesMaterial', points: -lost.points, moves: Math.max(1, lost.moves) });

  // No material changes hands: say so in positional terms that can still be read off the board.
  const piece = before.at(move.from)!;
  const king = before.king(mover);
  if (phase !== 'endgame' && piece.type === 'p' && Math.abs(fileOf(move.from) - fileOf(king)) <= 1 && rankOf(king) === (mover === 'w' ? 0 : 7) && fileOf(king) !== 4) return instead({ kind: 'weakensKing', square: move.to });
  if (phase === 'opening' && best && ['n', 'b', 'k'].includes(before.at(best.from)!.type) && rankOf(best.from) === (mover === 'w' ? 0 : 7) && rankOf(move.from) !== (mover === 'w' ? 0 : 7)) return instead({ kind: 'staysUndeveloped' });
  if (before.isCapture(move) && piece.type !== 'p') return instead({ kind: 'badTrade', ahead: balance(before, mover) > 0 });
  return instead({ kind: 'drift' });
}

/** Tactical ideas present in a move the engine approves of, used to recognise skill. */
export function ideasOf(before: Position, move: Move): { fork: boolean; pin: boolean; sacrifice: number } {
  const net = exchange(before, move);
  return { fork: fork(before, move) !== null, pin: pin(before, move) !== null, sacrifice: net < 0 ? -net : 0 };
}
