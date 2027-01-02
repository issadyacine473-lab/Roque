import type { Motif } from '@roque/analysis';
import type { analysis as reference } from '../fr/analysis';

type P = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
const NAME: Record<P, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
const count = (pieces: P[]) => (pieces[0] === pieces[1] ? `two ${NAME[pieces[0]!]}s` : list(pieces.slice(0, 3).map((p) => `the ${NAME[p]}`)));
const sq = (v: number) => 'abcdefgh'[v & 7]! + ((v >> 3) + 1);
const n = (v: number, one: string) => `${v} ${one}${v === 1 ? '' : 's'}`;

export function motifText(m: Motif): string {
  switch (m.kind) {
    case 'allowsMate': return m.backRank ? `Allows a back-rank mate in ${m.moves}.` : `Allows mate in ${m.moves}.`;
    case 'missesMate': return `There was a mate in ${m.moves}.`;
    case 'hangs': return `The ${NAME[m.piece]} on ${sq(m.square)} can be taken for nothing.`;
    case 'allowsFork': return `The opposing ${NAME[m.by]} lands on ${sq(m.square)} and attacks ${count(m.targets)} at once.`;
    case 'missesFork': return `A ${NAME[m.by]} on ${sq(m.square)} attacked ${count(m.targets)} at once.`;
    case 'missesCapture': return `The ${NAME[m.piece]} on ${sq(m.square)} could be taken.`;
    case 'allowsPin': return `The opposing ${NAME[m.by]} pins the ${NAME[m.pinned]} on ${sq(m.square)} against the ${NAME[m.behind]}.`;
    case 'missesPin': return `A ${NAME[m.by]} could pin the ${NAME[m.pinned]} on ${sq(m.square)} against the ${NAME[m.behind]}.`;
    case 'losesMaterial': return `The best reply wins the equivalent of ${n(m.points, 'pawn')} in ${n(m.moves, 'move')}.`;
    case 'missesMaterial': return `The best line won the equivalent of ${n(m.points, 'pawn')} in ${n(m.moves, 'move')}.`;
    case 'allowsPromotion': return `Lets a pawn promote on ${sq(m.square)}.`;
    case 'weakensKing': return 'Pushes a pawn that sheltered the king. It cannot come back.';
    case 'staysUndeveloped': return 'A piece was still waiting for its first move. This was the time to develop it.';
    case 'badTrade': return m.ahead ? 'This exchange gives back part of the advantage. Keeping the pieces was stronger.' : 'This exchange improves the opponent’s position.';
    case 'drift': return 'Nothing is lost at once, but the position gets worse in the main line.';
  }
}

export const analysis: typeof reference = {
  motif: motifText,
  glossary: {
    allowsFork: 'A fork: one piece threatens two. Only one can be saved.', missesFork: 'A fork: one piece threatens two. Only one can be saved.', allowsPin: 'A pin: the piece cannot move without exposing the one behind it.', missesPin: 'A pin: the piece cannot move without exposing the one behind it.', hangs: 'Before you move, count attackers and defenders of every piece.', missesCapture: 'Before you move, look at what your opponent leaves undefended.', allowsMate: 'Before you move, look for the checks your opponent has.', missesMate: 'Always start by looking at the checks.', staysUndeveloped: 'Early on, bring each piece out once before moving one twice.', weakensKing: 'The pawns in front of the king are its shelter. Pushing them opens lines.',
  },
  analysis: {
    title: 'Analysis', free: 'Free analysis', run: 'Analyse the game', running: 'Analysing', stop: 'Stop', again: 'Run again', progress: (done, total) => `${done} of ${total}`, depth: 'Depth', depths: { 12: 'Quick', 16: 'Normal', 20: 'Deep' }, depthOf: (d) => `Depth ${d}`,
    engine: 'Engine', engineOn: 'Show the engine', lines: 'Lines', lineCount: (v) => n(v, 'line'), waiting: 'Thinking', terminal: 'Game over', locked: 'The engine is off during an online game.', lockedHint: 'It comes back as soon as the game ends.',
    accuracy: 'Accuracy', acpl: 'Average loss', acplUnit: 'centipawns per move', moves: 'Moves', summary: 'Summary', phases: 'Phases', phase: { opening: 'Opening', middlegame: 'Middlegame', endgame: 'Endgame' }, turning: 'Turning points', turningNone: 'No clear swing in this game.', advantage: 'Advantage', advantageHint: 'Expected result for White, move by move.', chartLabel: (ply, value) => `${ply}, ${value}% for White`, whiteShare: (v) => `White ${v}%`, notEnough: 'Too few moves',
    quality: { brilliant: 'Brilliant', best: 'Best move', excellent: 'Excellent', good: 'Good move', inaccuracy: 'Inaccuracy', mistake: 'Mistake', blunder: 'Blunder', miss: 'Missed chance' },
    book: 'Book move', forced: 'Only legal move', bestWas: (san) => `${san} was better`, show: 'Show', showBest: 'See the best line', practise: 'Replay this moment', backToGame: 'Back to the game', nextMoment: 'Next moment', critical: 'Critical position: only one move kept the advantage.', sacrificeNote: 'A sacrifice that holds, checked by the engine.',
    importTitle: 'Import', importHint: 'Paste a game in PGN or a position in FEN.', importFile: 'Choose a file', importAction: 'Open', importError: 'This text is neither a valid PGN nor a valid FEN position.', importMoveError: (token, move) => `The move “${token}” (move ${move}) is unreadable or illegal.`, importMany: (v) => `${v} games found`, editor: 'Position editor', newBoard: 'New analysis',
    save: 'Save analysis', saved: 'Analysis saved', saves: 'Saved analyses', savesEmpty: 'No saved analysis', savesEmptyHint: 'A saved analysis keeps its variations and notes.', untitled: 'Untitled analysis', name: 'Name', copyPgn: 'Copy PGN', downloadPgn: 'Download PGN', copyFen: 'Copy position (FEN)', note: 'Note', notePlaceholder: 'Your comment on this move', deleteLine: 'Delete from here', promote: 'Promote variation', marks: { 1: 'Good move', 2: 'Poor move', 3: 'Excellent move', 4: 'Blunder', 5: 'Interesting move', 6: 'Dubious move' },
    method: 'How these numbers are worked out', fromGames: 'Your games', evaluation: (text) => `Evaluation ${text}`, mateFor: (side, m) => `Mate in ${m} for ${side}`, opening: 'Opening', variation: 'Variation',
  },
  review: {
    tab: 'Report', yours: 'Your accuracy', reading: 'The engine is reading your game', readingAt: (done, total) => `Position ${done} of ${total}`, offer: 'The engine reads every move, then shows you where the game turned.',
    start: (v) => (v > 1 ? `Review ${v} moments` : 'Review the key moment'), all: 'See all the moves', step: (i, of) => `Moment ${i} of ${of}`, leave: 'Leave the review', next: 'Next', finish: 'Finish',
    ask: 'There was something better. Find it.', askOther: (name) => `${name} had something better. Find it.`, wrong: 'Not that one.', again: 'Try again, or look at the answer.', judging: 'The engine is checking your move.', hint: 'Hint', reveal: 'See the answer',
    right: 'Well spotted', why: (san) => `Why not ${san}?`, noReason: 'The engine prefers the other move, with no simple reason to give.', chance: (name, from, to) => `${name} slips. Your chances go from ${from} to ${to}%.`,
    found: (v, of) => `${v} of ${of} found`, over: 'That is all for this game', later: 'Your mistakes will come back at the right time in', replay: 'Play again',
    last: 'Your last game', open: 'Review', board: 'Free board', import: 'Import a game', famous: 'Famous games', emptyTitle: 'Understand your games', emptyText: 'Finish a game: the engine reads it and shows you the moments that mattered.',
  },
  editor: { help: 'Pick a piece, then tap a square. With none picked, tap a piece to move it.', title: 'Position editor', turn: 'To move', castling: 'Castling rights', whiteShort: 'White, king side', whiteLong: 'White, queen side', blackShort: 'Black, king side', blackLong: 'Black, queen side', clear: 'Clear', start: 'Starting position', analyse: 'Analyse', play: 'Play from this position', erase: 'Eraser', fen: 'Position (FEN)', invalid: 'Impossible position: each side needs one king, no pawn may stand on the first or last rank, and the side that just moved cannot be in check.', tray: 'Pieces' },
  method: {
    title: 'Method', lead: 'What ROQUE’s indicators measure, and what they do not.',
    sections: [
      ['Expected result', 'Stockfish evaluates every position at the same depth. Its evaluation is turned into an expected result, from 0 to 100%, by a curve fitted to human rapid games and published by Lichess. Losing a pawn in an equal position therefore counts more than in a winning one.', 'The curve describes average players at a rapid pace. It knows neither your level nor your clock.'],
      ['Move classification', 'A move is graded by the points of expected result it gives up: under 2, excellent; under 5, good; under 10, inaccuracy; under 20, mistake; beyond that, blunder. “Best move” is the engine’s first choice or an equivalent. “Missed chance”: your opponent had just gone wrong, you did not profit, and the position is still playable. “Brilliant” requires a real sacrifice of at least two points, checked by successive exchanges, that keeps at least equality when the alternative was clearly worse. A forced move is never penalised.', 'At low depth the engine can miss a distant idea. Run a deep analysis for the positions that matter.'],
      ['Accuracy', 'The mean quality of your moves, weighted by how unstable the position was, then blended with a harmonic mean so that a blunder is felt without erasing the game.', 'A simple game gives a high accuracy. It is not a measure of strength and does not compare from one site to another.'],
      ['Average loss', 'The mean gap, in hundredths of a pawn, between your move and the best one. Each gap is capped at 1,000.', 'It punishes a slip in a winning position as much as in an equal one.'],
      ['Explanations', 'The coach names a motif only once it has been checked on the board: a piece that can really be taken, a fork that wins material, a mate shown by the line. Otherwise it simply says the position gets worse. Every explanation can be played out.', 'Deep strategic reasons are beyond these rules. They are flagged without being explained.'],
      ['ROQUE DNA', 'Eight dimensions, computed from countable facts in your analysed games: moves into the enemy camp, critical positions solved, accuracy in calm positions, worse positions saved, endgames converted, time left. Each dimension needs a minimum number of observations, shown until it is reached.', 'These scores describe a way of playing over a sample. They are not a rating and stay fragile under thirty games.'],
    ],
    limits: 'Limit:',
  },
  dna: {
    title: 'ROQUE DNA', lead: 'The way you play, measured on your analysed games.',
    dimensions: { aggression: 'Aggression', creativity: 'Creativity', precision: 'Precision', defence: 'Defence', tactics: 'Tactics', strategy: 'Strategy', time: 'Time use', endgame: 'Endgames' },
    profiles: { strategist: 'The Strategist', tactician: 'The Tactician', architect: 'The Architect', defender: 'The Defender', opportunist: 'The Opportunist', conqueror: 'The Conqueror' },
    profileText: { strategist: 'You improve your pieces before looking for contact.', tactician: 'You find concrete moves when the position asks for them.', architect: 'You build the game towards the endgame, where you are at ease.', defender: 'You hold difficult positions better than most.', opportunist: 'You take what the opponent leaves, often by unexpected routes.', conqueror: 'You carry play into the enemy camp, early and often.' },
    evidence: {
      aggression: (e) => `${e.forward}% of your moves enter the enemy camp or give check, ${e.kingAttacks}% aim at squares around the king.`, creativity: (e) => `${e.alternatives}% of your sound moves are not the engine’s first choice.`, precision: (e) => `Average accuracy of ${e.accuracy}%.`, defence: (e) => `${e.accuracy}% accuracy in worse positions${e.games ? `, ${e.saved}% of those games saved` : ''}.`, tactics: (e) => `${e.found}% of critical positions solved, out of ${e.chances}.`, strategy: (e) => `${e.accuracy}% accuracy in calm positions.`, time: (e) => `You finish with ${e.clockLeft}% of your time left on average.`, endgame: (e) => `${e.accuracy}% accuracy in endgames${e.edges ? `, ${e.converted}% of advantages converted` : ''}.`,
    },
    games: (v) => n(v, 'analysed game'), confidence: { none: 'Not enough data', low: 'Low confidence', medium: 'Medium confidence', high: 'High confidence' }, missing: 'Not enough observations yet', need: (v) => `${n(v, 'more analysed game')} before a first profile.`, needHint: 'Finish a game, then run its analysis. Every analysed game counts.', strengths: 'Strengths', weaknesses: 'To strengthen', evolution: 'Evolution', evolutionHint: 'Accuracy per analysed game', periods: { all: 'All', '90': '90 days', '30': '30 days' }, categories: 'By time control', openings: 'Openings that suit you', exercises: 'Suggested exercises', analyse: 'Analyse my games', analysing: (d, t) => `Analysing ${d} of ${t}`, pending: (v) => `${n(v, 'game')} to analyse`,
  },
  coach: {
    title: 'To work on', seen: (v, g) => `${n(v, 'time')} over ${n(g, 'game')}`, train: 'Train', level: 'Coach vocabulary', levels: { simple: 'Beginner', standard: 'Experienced' },
    weakness: { mate: 'Mate threats not seen', hanging: 'Pieces left hanging', fork: 'Forks', pin: 'Pins', missed: 'Material wins missed', promotion: 'Passed pawns', king: 'King shelter', development: 'Development', endgame: 'Endgame accuracy', time: 'Moves played in a hurry' },
  },
};
