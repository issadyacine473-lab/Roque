import type { Messages } from '../index';

export const play: Pick<Messages, 'home' | 'quick' | 'computer' | 'personas' | 'reactions' | 'friend' | 'local' | 'setup' | 'game'> = {
  home: {
    resume: 'Game in progress', resumeAction: 'Resume', yourMove: 'Your move', theirMove: 'Your opponent is thinking', daily: 'Daily puzzle', dailyTask: (color) => `${color} to move`, free: 'Starting position',
    recent: 'Recent games', recentEmpty: 'No games yet', recentEmptyHint: 'Finished games will appear here, ready to be analysed.', progress: 'Progress', progressEmpty: 'Five rated games are enough to draw a curve.', coach: 'To work on', coachEmpty: 'Analyse a game to get recommendations.', friends: 'Friends online', friendsEmpty: 'No friends online', upcoming: 'Upcoming tournaments', solved: 'Solved', tryAgain: 'That is not the move', yourTurn: 'Find the best move', analyse: 'Analyse the position',
  },
  quick: {
    options: 'Opponents and options', title: 'New game', control: 'Time control', more: 'More time controls', rated: 'Rated', casual: 'Casual', mode: 'Mode', color: 'Colour', play: 'Play', computer: 'Play the computer', friend: 'Invite a friend', local: 'Two players, one device', ratedNeedsAccount: 'Rated games need an account.', variant: 'Variant', standard: 'Standard', custom: 'Custom', minutes: 'Minutes', increment: 'Increment', position: 'Position', correspondence: 'Correspondence', customControl: 'Custom time control', invalidControl: 'Between 20 seconds and 3 hours.',
    searching: 'Looking for an opponent', searchingHint: 'The search widens over time.', searchStop: 'Stop', offline: 'The game server cannot be reached', offlineHint: 'Trying again. You can play the computer in the meantime.',
  },
  computer: {
    title: 'Play the computer', lead: 'Eight opponents, eight ways to play.', choose: 'Opponent', start: 'Start', reactions: 'Opponent comments', strength: 'Strength', estimate: (elo) => `≈ ${elo}`, estimateHint: (games) => `Internal estimate from ${games} games against strength-limited Stockfish. This is not a ROQUE rating.`, beyond: 'Above 2800', takeback: 'Take back a move', hint: 'Hint', thinking: 'Thinking', loadingEngine: 'Loading the engine', engineFailed: 'The engine could not start', engineFailedHint: 'Check your connection and try again. Once loaded, it works offline.',
  },
  personas: {
    arthur: { style: 'Careful and approachable', text: 'Develops, trades willingly and lets chances go by.', openings: 'Italian, Colle System' },
    noa: { style: 'Creative and unpredictable', text: 'Picks rare openings and plans nobody expects.', openings: 'Larsen, Bird, Nimzowitsch' },
    elena: { style: 'Positional', text: 'Takes the centre, improves every piece and waits for you to rush.', openings: 'English, Catalan, Caro-Kann' },
    viktor: { style: 'Attacker', text: 'Sacrifices to open your king. Sometimes too soon.', openings: 'King’s Gambit, King’s Indian' },
    elias: { style: 'Defensive', text: 'Solid, patient, hard to surprise. Trades as soon as you threaten.', openings: 'London, French, Slav' },
    akira: { style: 'Tactician', text: 'Seeks complications and calculates deep in forcing lines.', openings: 'Najdorf, Two Knights, Benko' },
    sofia: { style: 'Endgame specialist', text: 'Simplifies once ahead, then converts.', openings: 'Exchange Spanish, Berlin' },
    architect: { style: 'Highest difficulty', text: 'The engine, unrestrained. Useful for testing a position.', openings: 'The whole classical repertoire' },
  },
  reactions: {
    start: { arthur: 'Good luck. Take your time.', noa: 'Let us see where this goes.', elena: 'Have a good game.', viktor: 'I hope your king is comfortable.', elias: 'I am in no hurry.', akira: 'Let us find some complications.', sofia: 'See you in the endgame.', architect: 'Begin.' },
    ahead: { arthur: 'I think I am slightly better.', noa: 'I did not plan that, but I will take it.', elena: 'Your pieces are short of squares.', viktor: 'Your king is short of air.', elias: 'The position suits me.', akira: 'The calculation favours me.', sofia: 'Let us trade.', architect: 'The advantage is decisive.' },
    behind: { arthur: 'You are playing well.', noa: 'It was an interesting idea, at least.', elena: 'I lost the thread.', viktor: 'Too optimistic.', elias: 'I will have to hold on.', akira: 'I missed something.', sofia: 'There are chances left in the endgame.', architect: 'Inferior position. Note it.' },
    won: { arthur: 'Thank you for the game. Shall we look at the analysis?', noa: 'I am not sure how that happened.', elena: 'A slow improvement.', viktor: 'The attack went through.', elias: 'Waiting was enough.', akira: 'The combination held.', sofia: 'Technique.', architect: 'Done.' },
    lost: { arthur: 'Well played.', noa: 'A good answer to all that.', elena: 'Deserved.', viktor: 'You survived. And then some.', elias: 'You found the crack.', akira: 'Better calculated than I did.', sofia: 'A fine endgame.', architect: 'Keep this game.' },
  },
  friend: {
    title: 'Invite a friend', lead: 'Create a link and send it to the person you want to play.', create: 'Create link', link: 'Invitation link', waiting: 'Waiting for your opponent', waitingHint: 'Keep this page open. The game starts as soon as the link is accepted.', cancel: 'Cancel invitation', incoming: (name) => `${name} invites you to play`, accept: 'Accept', decline: 'Decline', expired: 'This invitation is no longer valid', expiredHint: 'Ask for a new link, or start a game of your own.', own: 'This is your invitation', ownHint: 'Send this link to your opponent.', declined: 'Invitation declined',
  },
  local: { short: 'Two players', title: 'Two players, one device', lead: 'One clock, one board, two players.', start: 'Start', autoFlip: 'Turn the board after each move' },
  setup: { title: 'Play', online: 'Online', onlineHint: 'An opponent at your level', computerHint: 'Eight opponents', friendHint: 'Private game by link', localHint: 'No connection needed', positionNumber: 'Position number', customFen: 'Starting position (FEN)', invalidFen: 'This position is not valid.' },
  game: {
    bar: { takeback: 'Undo', hint: 'Hint', draw: 'Draw', flip: 'Flip', resign: 'Resign', abort: 'Abort' },
    resign: 'Resign', resignTitle: 'Resign the game?', resignText: 'Your opponent will be declared the winner.', abort: 'Abort game', offerDraw: 'Offer a draw', drawOffered: 'Draw offered', drawIncoming: 'Your opponent offers a draw', claimDraw: 'Claim a draw', accept: 'Accept', decline: 'Decline', drawDeclined: 'Your opponent plays on', rematch: 'Rematch', rematchOffered: 'Rematch offered', rematchIncoming: 'Rematch requested', rematchAccept: 'Accept rematch', newGame: 'New game', analyse: 'Analyse', focus: 'Focus mode', leaveFocus: 'Leave focus mode', fullscreen: 'Full screen', settings: 'Quick settings', moves: 'Moves', first: 'Start', last: 'Current position', start: 'Starting position', copyPgn: 'Copy PGN', copyFen: 'Copy position', options: 'Game options',
    opponentAway: 'Opponent disconnected', claimIn: (s) => `Win can be claimed in ${s} s`, claimWin: 'Claim the win', reconnecting: 'Reconnecting', spectating: 'Spectating', delayed: 'Delayed broadcast', provisional: 'Provisional rating', rated: 'Rated', casual: 'Casual', firstMove: 'The clock starts once both sides have moved', chat: 'Messages', chatPlaceholder: 'Write to your opponent', chatOff: 'Messages are off', send: 'Send', report: 'Report', notFound: 'This game cannot be found', clock: (name) => `Clock, ${name}`, captured: 'Captured pieces', summary: 'Result',
  },
};
