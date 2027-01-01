import { parseSan, toSan, toUci } from './notation.ts';
import { Position, START_FEN } from './position.ts';
import { sameMove, type Move } from './types.ts';

/** One move in a game tree. The first child of a node is its main continuation. */
export interface TreeNode {
  id: string;
  move: Move | null;
  san: string;
  uci: string;
  position: Position;
  ply: number;
  comment: string;
  nags: number[];
  /** `[%clk]` seconds left, when the source recorded it. */
  clock?: number;
  children: TreeNode[];
}

export interface GameTree {
  headers: Record<string, string>;
  root: TreeNode;
  chess960: boolean;
}

export function createTree(fen = START_FEN, chess960 = false): GameTree {
  const position = Position.fromFen(fen);
  const ply = (position.fullmoves - 1) * 2 + (position.turn === 'b' ? 1 : 0);
  return { headers: {}, chess960, root: { id: '', move: null, san: '', uci: '', position, ply, comment: '', nags: [], children: [] } };
}

/** Adds a move below `parent`, or returns the identical child already there. */
export function addMove(parent: TreeNode, move: Move, chess960 = false): TreeNode {
  const existing = parent.children.find((child) => child.move && sameMove(child.move, move));
  if (existing) return existing;
  const uci = toUci(move, chess960);
  const node: TreeNode = {
    id: `${parent.id}/${uci}`, move, uci, san: toSan(parent.position, move), position: parent.position.play(move),
    ply: parent.ply + 1, comment: '', nags: [], children: [],
  };
  parent.children.push(node);
  return node;
}

export function nodeAt(root: TreeNode, id: string): TreeNode | null {
  let node: TreeNode | undefined = root;
  for (const uci of id.split('/').slice(1)) {
    node = node.children.find((child) => child.uci === uci);
    if (!node) return null;
  }
  return node;
}

/** Nodes from the root (excluded) to `id` (included). */
export function pathTo(root: TreeNode, id: string): TreeNode[] {
  const out: TreeNode[] = [];
  let node: TreeNode | undefined = root;
  for (const uci of id.split('/').slice(1)) {
    node = node.children.find((child) => child.uci === uci);
    if (!node) break;
    out.push(node);
  }
  return out;
}

export function mainline(from: TreeNode): TreeNode[] {
  const out: TreeNode[] = [];
  for (let node = from.children[0]; node; node = node.children[0]) out.push(node);
  return out;
}

export function removeNode(root: TreeNode, id: string): string {
  const parentId = id.slice(0, id.lastIndexOf('/'));
  const parent = nodeAt(root, parentId);
  if (parent) parent.children = parent.children.filter((child) => child.id !== id);
  return parentId;
}

export function promoteNode(root: TreeNode, id: string): void {
  const parent = nodeAt(root, id.slice(0, id.lastIndexOf('/')));
  const index = parent?.children.findIndex((child) => child.id === id) ?? -1;
  if (parent && index > 0) parent.children.unshift(...parent.children.splice(index, 1));
}

/* ── PGN ─────────────────────────────────────────────────────────────────── */

const SEVEN_TAGS = ['Event', 'Site', 'Date', 'Round', 'White', 'Black', 'Result'];
const SUFFIXES: Record<string, number> = { '!': 1, '?': 2, '!!': 3, '??': 4, '!?': 5, '?!': 6 };

export class PgnError extends Error {
  constructor(message: string, readonly token: string, readonly ply: number) {
    super(message);
  }
}

/** Splits a file into games without validating moves. */
export function splitPgn(text: string): string[] {
  return text.replace(/\r/g, '').replace(/^\uFEFF/, '').split(/\n\s*\n(?=\s*\[)/).map((part) => part.trim()).filter(Boolean);
}

export function parsePgn(text: string): GameTree {
  const source = text.replace(/\r/g, '').replace(/^\uFEFF/, '').replace(/^%.*$/gm, '');
  const headers: Record<string, string> = {};
  let body = source;
  const tag = /^\s*\[\s*([A-Za-z0-9_]+)\s+"((?:[^"\\]|\\.)*)"\s*\]/;
  for (let match = tag.exec(body); match; match = tag.exec(body)) {
    headers[match[1]!] = match[2]!.replace(/\\(.)/g, '$1');
    body = body.slice(match[0].length);
  }
  const chess960 = /960|fischer/i.test(headers.Variant ?? '');
  const tree = createTree(headers.FEN ?? START_FEN, chess960);
  tree.headers = headers;

  const tokens = body.matchAll(/\{([^}]*)\}|;([^\n]*)|(\()|(\))|\$(\d+)|(1-0|0-1|1\/2-1\/2|\*)|(\d+\s*\.(?:\s*\.\.)?(?:\.)*)|([^\s(){};]+)/g);
  let node = tree.root;
  const parents = new Map<TreeNode, TreeNode>();
  const stack: TreeNode[] = [];
  for (const match of tokens) {
    const comment = match[1] ?? match[2];
    if (comment !== undefined) {
      const clock = /\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/.exec(comment);
      if (clock) node.clock = Number(clock[1]) * 3600 + Number(clock[2]) * 60 + Number(clock[3]);
      const clean = comment.replace(/\[%[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
      if (clean) node.comment = node.comment ? `${node.comment} ${clean}` : clean;
    } else if (match[3]) {
      stack.push(node);
      node = parents.get(node) ?? tree.root;
    } else if (match[4]) {
      node = stack.pop() ?? node;
    } else if (match[5]) {
      node.nags.push(Number(match[5]));
    } else if (match[6]) {
      if (stack.length === 0) { headers.Result ??= match[6]; break; }
    } else if (match[8]) {
      const raw = match[8].replace(/^\.+/, '');
      if (!raw) continue;
      const suffix = /[!?]+$/.exec(raw)?.[0];
      const move = parseSan(node.position, raw);
      if (!move) throw new PgnError(`unreadable move "${raw}"`, raw, node.ply + 1);
      const child = addMove(node, move, chess960);
      parents.set(child, node);
      if (suffix && SUFFIXES[suffix]) child.nags.push(SUFFIXES[suffix]);
      node = child;
    }
  }
  return tree;
}

const escapeTag = (value: string) => value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
const formatClock = (seconds: number) => {
  const s = Math.max(0, seconds);
  return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

export function writePgn(tree: GameTree): string {
  const headers: Record<string, string> = { Event: '?', Site: '?', Date: '????.??.??', Round: '?', White: '?', Black: '?', Result: '*', ...tree.headers };
  const fen = tree.root.position.toFen();
  if (tree.chess960) headers.Variant = 'Chess960';
  if (fen !== START_FEN) { headers.SetUp = '1'; headers.FEN = fen; }
  const order = [...SEVEN_TAGS, ...Object.keys(headers).filter((key) => !SEVEN_TAGS.includes(key))];
  const tags = order.map((key) => `[${key} "${escapeTag(headers[key]!)}"]`).join('\n');

  const words: string[] = [];
  const annotate = (node: TreeNode) => {
    for (const nag of node.nags) words.push(`$${nag}`);
    const notes = [node.clock === undefined ? '' : `[%clk ${formatClock(node.clock)}]`, node.comment.replace(/[{}]/g, '')].filter(Boolean).join(' ');
    if (notes) words.push(`{ ${notes} }`);
    return Boolean(notes);
  };
  const number = (node: TreeNode, force: boolean) => {
    const white = node.ply % 2 === 1;
    if (white || force) words.push(`${Math.ceil(node.ply / 2)}${white ? '.' : '...'}`);
  };
  const emit = (parent: TreeNode, force: boolean): void => {
    let current = parent;
    let forced = force;
    while (current.children.length) {
      const [main, ...others] = current.children;
      number(main!, forced);
      words.push(main!.san);
      forced = annotate(main!);
      for (const side of others) {
        words.push('(');
        number(side, true);
        words.push(side.san);
        emit(side, annotate(side));
        words.push(')');
        forced = true;
      }
      current = main!;
    }
  };
  annotate(tree.root);
  emit(tree.root, true);
  words.push(headers.Result!);

  const lines: string[] = [];
  let line = '';
  for (const word of words.join(' ').replace(/\( /g, '(').replace(/ \)/g, ')').split(' ')) {
    if (line && line.length + 1 + word.length > 80) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  lines.push(line);
  return `${tags}\n\n${lines.join('\n')}\n`;
}
