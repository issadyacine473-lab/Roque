import type { Messages } from '../index';

const s = (n: number) => (n === 1 ? '' : 's');
export const social: Pick<Messages, 'tabs' | 'hub' | 'licences' | 'playSheet' | 'you'> = {
  tabs: { home: 'Home', feed: 'Feed', play: 'Play', community: 'Community', you: 'Profile', training: 'Learn', analysis: 'Analysis' },
  hub: {
    today: 'Today', find: 'Find the best move', solved: 'Well played', missed: 'Try again tomorrow', dailyLabel: 'Daily puzzle', dailyGo: 'Solve', nextOpponent: 'Next opponent', rematchOpponent: 'Rematch', legend: 'Legendary game', relive: 'Relive the game', lesson: 'Next lesson', lessonGo: 'Start',
    yourGames: 'Your latest games', opponents: 'Opponents', opponentsMore: 'All', challenge: 'Challenge', all: 'All', explore: 'Explore', dailyTitle: 'Daily puzzle', dailyAfter: 'Keep training', accuracy: (v) => `${v}% accuracy`, toAnalyse: 'To analyse', streakLabel: (n) => `${n} day${s(n)} in a row`, medalsLabel: (n) => `${n} medal${s(n)}`, resume: 'Your game in progress', against: (name) => `Against ${name}`, solo: 'Two players on this device',
  },
  licences: { engine: 'Engine', engineText: 'Analysis and opponents use Stockfish, shipped unmodified.', engineCopy: 'Licence text', data: 'Chess data', code: 'Software and typeface' },
  playSheet: {
    title: 'Play', puzzles: 'Puzzles', level: (v) => `Level ${v}`, bots: 'Computer', botsNote: 'Eight opponents', friends: 'Friends', friendsNote: 'By link or by name', local: 'Two players', localNote: 'On this device', rush: 'Rush', rushBest: (n) => `Best ${n}`, rushNote: 'Against the clock', endgames: 'Endgames', endgamesNote: 'Against the engine', random: 'Anyone', online: (n) => `${n} player${s(n)} online`, opponent: 'Opponent', quick: 'New game', options: 'Options', change: 'Change',
  },
  you: {
    title: 'You', edit: 'Edit profile', settings: 'Settings', name: 'Name', nameHint: 'Shown on this device.', avatar: 'Avatar', avatarPiece: 'Piece', avatarColor: 'Background', anonymous: 'ROQUE player', local: 'Profile kept on this device', ratings: 'Rating by category', numbers: 'In numbers', puzzles: 'Puzzles', rush: 'Rush', accuracy: 'Accuracy', games: 'Games',
    medals: 'Medals', medalsNone: 'No medal yet', medalsNoneHint: 'The first one comes quickly: three days in a row, or a win against the computer.', medalProgress: (v, n) => `${v} of ${n}`, medalDone: 'Complete',
    medalNames: { streak: 'Consistency', puzzles: 'Puzzles', rush: 'Speed', opponents: 'Opponents', wins: 'Wins', lessons: 'Lessons', endgames: 'Endgames', history: 'Memory', analyst: 'Analysis', accuracy: 'Accuracy', brilliant: 'Brilliance' },
    medalText: { streak: 'Days in a row with a game or an exercise', puzzles: 'Puzzles solved', rush: 'Best rush score', opponents: 'Computer opponents beaten', wins: 'Games won', lessons: 'Lessons finished', endgames: 'Endgames achieved', history: 'Historic games relived', analyst: 'Games analysed', accuracy: 'Best accuracy, in 20 moves or more', brilliant: 'Brilliant moves found' },
    time: 'Time played', week: 'This week', month: 'This month', totalWeek: 'This week’s total', totalMonth: 'This month’s total', sinceWeek: 'Compared with last week', sinceMonth: 'Compared with last month', duration: (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`), timeNone: 'Nothing yet', dna: 'Your playing style', dnaOpen: 'Open your DNA', dnaNeed: (n) => `${n} more analysed game${s(n)} to draw your style.`, history: 'History', sort: 'Edit', sorted: 'Done', historyAll: 'All your games', filter: { all: 'All', computer: 'Computer', online: 'Online', import: 'Imported' }, none: 'No game yet', noneHint: 'Play one and it will show up here.', remove: 'Delete this game', removed: 'Game deleted',
  },
};
