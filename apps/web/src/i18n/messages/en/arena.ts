import type { Messages } from '../index';

const s = (n: number) => (n === 1 ? '' : 's');
const nth = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
export const arena: Pick<Messages, 'compete' | 'challenges' | 'goals' | 'front' | 'arenaPlay' | 'rivals' | 'versus' | 'after' | 'me' | 'dnaLock' | 'learn' | 'online' | 'watch' | 'account'> = {
  compete: {
    title: 'Compete', lead: 'Your ratings, your opponents and this week’s challenges.', rating: 'Rating', ratingIn: (pace) => `${pace} rating`, estimated: 'Estimated against the computer', provisional: 'Provisional', peak: 'Peak', games: 'Games', none: 'Not rated yet',
    how: 'This rating is worked out on this device, from your games with a clock against opponents whose strength has been measured. Games without a clock, Chess960 and custom positions do not count. It is not an official Elo.',
    placement: (n) => `${n} more game${s(n)} with a clock to earn a tier`, toNext: (points, tier) => `${points} points to ${tier}`, top: 'Top tier reached', start: 'Play a rated game', ladders: 'By time control', noGames: 'No games', evolution: 'Over time', tiers: 'Tiers', from: (n) => `From ${n}`, below: (n) => `Below ${n}`, you: 'You are here',
    tier: { slate: 'Slate', basalt: 'Basalt', graphite: 'Graphite', steel: 'Steel', titanium: 'Titanium', silver: 'Silver', ivory: 'Ivory', emerald: 'Emerald', obsidian: 'Obsidian' },
    records: 'Records', bestStreak: 'Wins in a row', strongest: 'Strongest opponent beaten', quickest: 'Quickest win', longest: 'Longest game', accuracy: 'Average accuracy', inMoves: (n) => `${n} move${s(n)}`,
    rivals: 'Head to head', against: 'Opponent', results: 'W / D / L', form: 'Form', never: 'Never played',
  },
  challenges: {
    title: 'This week’s challenges', ends: (d) => (d <= 1 ? 'Last day' : `${d} days left`), done: 'Done',
    name: { wins: 'Three wins', tactics: 'Twenty-five puzzles', endgames: 'Three endgames', rapid: 'Three rapid games', reviews: 'Three reviewed games', rush: 'Twenty in a rush', upset: 'Punch above', dailies: 'Four daily puzzles', days: 'Five days of seven', rivals: 'Three opponents' },
    text: { wins: 'Win three games against the computer.', tactics: 'Solve twenty-five puzzles.', endgames: 'Achieve three endgames against the engine.', rapid: 'Finish three rapid games.', reviews: 'Play three games and review them.', rush: 'Solve twenty puzzles in Rush.', upset: 'Beat an opponent rated above you, with a clock.', dailies: 'Solve the daily puzzle four times.', days: 'Play or train on five different days.', rivals: 'Face three different opponents.' },
  },
  goals: {
    title: 'Today’s goals', all: 'All done for today', name: { daily: 'Daily puzzle', puzzles: 'Five puzzles', game: 'One finished game' }, first: 'First steps', firstCount: (n, of) => `${n} of ${of}`,
    step: { puzzle: 'Solve your first puzzle', game: 'Finish your first game', rival: 'Beat an opponent', review: 'Review a game', board: 'Choose your board' },
    stepText: { puzzle: 'One position, one winning move to find.', game: 'Pick a time control and an opponent.', rival: 'Arthur, level 970, is the easiest.', review: 'The engine reads the game and explains the turning points.', board: 'Fourteen collections, pieces and squares your way.' },
  },
  front: {
    play: 'Play', resume: 'Resume game', line: 'Ready for your next game?', intro: 'Face eight opponents, solve, analyse, improve.', favourite: 'Time control', custom: 'Custom', customNote: 'Colour, variant, position', quick: 'Quick game', versus: (name) => `against ${name}`,
    opponent: 'Opponent of the day', headToHead: (w, d, l) => `${w} W, ${d} D, ${l} L`, firstTime: 'First meeting', recent: 'Recent games', recentAll: 'Full history', waiting: (n) => `${n} to review`, week: 'Your week', played: 'Games', time: 'Time', solved: 'Puzzles', streak: 'Days in a row', win: 'Wins',
    opening: 'Opening to discover', openingGo: 'Explore', legend: 'Remarkable game', legendGo: 'Replay the game', lesson: 'Suggested lesson', lessonGo: 'Start', path: 'Learn next', endgame: 'Endgame to master', endgameGo: 'Practise', moves: (n) => `${n} moves`, notCounted: 'Not rated',
  },
  arenaPlay: {
    title: 'Play', lead: 'Pick a time control. The game starts right away.', modes: 'Game modes', computer: 'Against the computer', computerNote: 'Eight opponents, from 970 to 2900 and beyond', local: 'Two players, one device', localNote: 'One board, one clock, two players', custom: 'Custom game', customNote: 'Colour, increment, variant, position', c960: 'Chess960', c960Note: 'One of 960 starting positions', position: 'From a position', positionNote: 'Set up the pieces, then play', training: 'No clock', trainingNote: 'Hints and takebacks allowed', friend: 'Invite a friend', friendNote: 'Private game by link', online: 'Online', onlineNote: 'An opponent at your level', opponent: 'Opponent', change: 'Change', color: 'Your colour', go: 'Start the game', counts: 'Counts towards your rating', other: 'Other time control',
  },
  rivals: {
    side: { white: 'as White', black: 'as Black', random: 'random colour' },
    title: 'Opponents', lead: 'Eight styles, from the easiest to the strongest.', level: 'Measured level', strengths: 'Strengths', weaknesses: 'Weaknesses', openings: 'Favourite openings', history: 'Your history', step: (n, of) => `Step ${n} of ${of}`, beaten: 'Beaten', next: 'To beat', defy: 'Challenge', none: 'You have never played each other.', quickest: (n) => `Your quickest win: ${n} moves`, lastOne: 'Last meeting', setup: 'Game settings', noClock: 'No clock', path: 'Path',
    good: { arthur: ['Develops cleanly', 'Avoids big risks'], noa: ['Surprises from the opening', 'Creates chaos'], viktor: ['Goes straight for the king', 'Spots short mates'], elena: ['Holds the centre', 'Improves every piece'], elias: ['Solid structure', 'Trades at the right time'], akira: ['Calculates deeply', 'Finds forcing moves'], sofia: ['Endgame technique', 'Never lets an edge go'], architect: ['Almost no mistakes', 'At home everywhere'] },
    bad: { arthur: ['Leaves pieces hanging', 'Misses threats'], noa: ['Weakens the king', 'Forgets development'], viktor: ['Sacrifices too early at times', 'Suffers in endgames'], elena: ['Reacts late to attacks', 'Dislikes open positions'], elias: ['Plays passively', 'Lacks initiative'], akira: ['Forces quiet positions', 'Leans on tactics'], sofia: ['Simplifies even without an edge'], architect: ['No known weakness'] },
  },
  versus: { label: (a, b) => `${a} against ${b}`, meetings: (n) => (n === 0 ? 'First meeting' : `${nth(n + 1)} meeting`), noClock: 'No clock' },
  after: {
    accuracy: 'Accuracy', moves: 'Moves', time: 'Length', rating: 'Rating', share: 'Share', saved: 'Game saved to your history', analysing: 'Reading the game', moments: 'Key moments', best: 'Best move', worst: 'Turning point', again: 'Rematch', fresh: 'New game', analyse: 'Review', shareText: (a, b, r) => `${a} against ${b} (${r}) on ROQUE`, copied: 'Game copied, ready to share', close: 'Back to the board', open: 'See the result', wonBy: (n) => `in ${n} moves`,
  },
  me: {
    tabs: { summary: 'Overview', games: 'Games', stats: 'Numbers', medals: 'Medals' }, played: (n) => `game${s(n)} finished`,
    title: 'Profile', banner: 'Banner', banners: { cut: 'Diagonal', knight: 'Knight', board: 'Board', crown: 'Crown', emerald: 'Emerald' }, locked: { crown: 'Win five games', emerald: 'Reach seven days in a row' }, since: (date) => `Playing on ROQUE since ${date}`, fresh: 'New to ROQUE', summary: 'Overview', ratio: 'Results', wins: 'Wins', draws: 'Draws', losses: 'Losses', playtime: 'Time played', current: 'Current streak', wonInRow: (n) => `${n} win${s(n)} in a row`, favourites: 'Openings played', favouriteRow: (n, pct) => `${n} game${s(n)}, ${pct}% of the points`, distinctions: 'Distinctions', distinctionsNext: 'Next distinction', locks: 'To unlock', puzzleLevel: 'Puzzle level', bestRush: 'Best rush', history: 'History', dna: 'ROQUE DNA', lastDays: 'Last thirty days', avatar: 'Avatar', privacy: 'Profile kept on this device. Nobody else sees it.',
  },
  dnaLock: {
    always: 'All games', everyPace: 'All speeds',
    tabs: { shape: 'Profile', mistakes: 'Mistakes', advice: 'Advice' }, unknown: (list) => `Not enough games yet to measure: ${list}.`,
    title: 'Your chess DNA is yet to be written', text: 'Eight dimensions, worked out move by move. It takes a few games reviewed by the engine for the result to mean something.', progress: (n, of) => `${n} of ${of} games reviewed`, review: (n) => `Review ${n} game${s(n)}`, play: 'Play a game', what: 'What you will find', map: 'Mistake map', mapHint: 'Share of your moves that cost a lot, by phase and piece moved.', phases: ['Opening', 'Middlegame', 'Endgame'], compare: 'Against your earlier games', compareHint: 'Dashed: older games.', strong: 'Strength', weak: 'To work on', clean: 'No mistakes', few: 'Too few moves',
  },
  online: {
    computer: 'Computer', note: 'Casual game, no sign-up', noteAccount: 'Casual or rated', find: 'Find an opponent', otherNow: (control) => `${control}, change`, guest: (number) => `Guest ${number}`, running: 'Game in progress', back: 'Resume', share: 'Send the link', copy: 'Copy the link', copied: 'Link copied', color: 'Your colour', join: 'Play', chess960: 'Chess960',
    mode: 'Stakes', rated: 'Rated', casual: 'Casual', ratedNeedsAccount: 'Sign in to play rated games.',
    watchLive: 'Watch live', myGames: 'Your online games', yourTurn: 'Your turn', theirTurn: 'Opponent’s turn', perMoveShort: (d) => `${d}d`,
    copyGameLink: 'Copy game link', gameLinkCopied: 'Game link copied',
  },
  watch: {
    title: 'Live games', lead: 'Watch games in progress. Rated games are broadcast with a two-ply delay.', empty: 'No games in progress', emptyHint: 'Start an online game or check back in a moment.', offline: 'Server offline', spectators: (n) => `${n} spectator${s(n)}`, moves: (n) => `${n} move${s(n)}`, open: 'Watch',
  },
  account: {
    title: 'Account', signIn: 'Sign in', signUp: 'Create account', signOut: 'Sign out', email: 'Email address', password: 'Password', handle: 'Handle', handleHint: '3 to 20 characters: letters, digits or underscores.', signedInAs: (handle) => `Signed in as @${handle}`, disabled: 'Accounts are not enabled on this server yet.', disabledHint: 'You can play, train and analyse freely without an account. Sign-in turns on as soon as Supabase is configured.', oauthWith: (provider) => `Continue with ${provider}`, ratingsOfficial: 'Official ratings', checkInbox: 'Check your inbox to confirm your account.', invalidHandle: 'This handle is not valid.', failed: 'Could not complete the request. Check your details.', publicNotFound: 'This player cannot be found.', profileSynced: 'Profile synced',
  },
  learn: {
    less: 'Show less', allSteps: (n) => `See all ${n} steps`,
    title: 'Learn', lead: 'A little every day, at the right level.', start: 'Start here', now: 'To do now', dailyNote: 'The same for everyone, every day', reviewNote: (n) => `${n} exercise${s(n)} from your mistakes`, tactics: 'Tactics', tacticsNote: 'Unlimited puzzles at your level', rush: 'Rush', rushNote: 'As many puzzles as you can', rushModes: { three: 'Three minutes', five: 'Five minutes', survival: 'Survival' }, themes: 'By theme', endgames: 'Endgames', endgamesNote: 'Play them out against the engine', lessons: 'Lessons', repertoire: 'Repertoire', repertoireNote: 'Build your openings and review them', famous: 'Famous games', famousNote: 'Guess the champions’ moves', paths: 'Paths', levels: { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' }, levelText: { beginner: 'Simple mates, basic tactics, principles', intermediate: 'Strategy, pawn endgames, openings', advanced: 'Rook endgames, calculation, model games' }, skills: 'Progress by skill', skillNone: 'To discover', done: (n, of) => `${n} of ${of}`, mistakes: 'Review your mistakes', level: 'Your puzzle level', success: (n) => `${n}% solved`, go: 'Start', continue: 'Continue',
  },
};
