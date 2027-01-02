/** Scharnagl numbering: 518 is the classical array. */
export const CLASSICAL_INDEX = 518;

export function chess960BackRank(index: number): string {
  if (!Number.isInteger(index) || index < 0 || index > 959) throw new RangeError('Chess960 index must be 0..959');
  const rank: string[] = Array(8).fill('');
  let n = index;
  rank[(n % 4) * 2 + 1] = 'b';
  n = Math.floor(n / 4);
  rank[(n % 4) * 2] = 'b';
  n = Math.floor(n / 4);
  const place = (piece: string, nth: number) => {
    for (let f = 0; f < 8; f++) if (rank[f] === '' && nth-- === 0) { rank[f] = piece; return; }
  };
  place('q', n % 6);
  n = Math.floor(n / 6);
  const [a, b] = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]][n]!;
  place('n', a!);
  place('n', b! - 1);
  place('r', 0);
  place('k', 0);
  place('r', 0);
  return rank.join('');
}

export function chess960Fen(index: number): string {
  const back = chess960BackRank(index);
  return `${back}/pppppppp/8/8/8/8/PPPPPPPP/${back.toUpperCase()} w KQkq - 0 1`;
}
