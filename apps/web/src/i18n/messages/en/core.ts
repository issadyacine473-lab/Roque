import type { Messages } from '../index';

export const core: Pick<Messages, 'common' | 'nav' | 'palette' | 'board' | 'time' | 'end'> = {
  common: {
    close: 'Close', cancel: 'Cancel', confirm: 'Confirm', save: 'Save', delete: 'Delete', retry: 'Retry', back: 'Back', copy: 'Copy', copied: 'Copied', share: 'Share', loading: 'Loading', more: 'More', all: 'All', none: 'None', open: 'Open', next: 'Next', previous: 'Previous', search: 'Search', seeAll: 'See all', skip: 'Skip to content', you: 'You',
    white: 'White', black: 'Black', random: 'Random', win: 'Win', loss: 'Loss', draw: 'Draw',
    notFound: 'This page does not exist', notFoundHint: 'The link may be old or incomplete.', goHome: 'Back to home', failed: 'This page could not be shown', failedHint: 'Your games are safe. Try again, or reload the page.',
    moves: (n) => `${n} move${n === 1 ? '' : 's'}`, games: (n) => `${n} game${n === 1 ? '' : 's'}`,
    ago: { now: 'just now', minutes: (n) => `${n} min ago`, hours: (n) => `${n} h ago`, days: (n) => (n === 1 ? 'yesterday' : `${n} days ago`) },
  },
  nav: {
    main: 'Main navigation', home: 'Home', play: 'Play', training: 'Learn', analysis: 'Analysis', openings: 'Openings', tournaments: 'Tournaments', community: 'Community', compete: 'Compete', rankings: 'Rankings', feed: 'Feed', messages: 'Messages', notifications: 'Notifications', settings: 'Settings', profile: 'Profile', signIn: 'Sign in', guest: 'Guest', collapse: 'Collapse menu', expand: 'Expand menu', local: 'On this device',
  },
  palette: {
    placeholder: 'Page, opening, lesson, opponent', empty: 'No results', pages: 'Pages', actions: 'Actions', hint: 'Search',
    newGame: 'New game', computer: 'Play the computer', local: 'Two players on this device', daily: 'Daily puzzle', tactics: 'Tactics', editor: 'Position editor', importPgn: 'Import a PGN', theme: (name) => `${name} board`, language: 'Passer en français',
  },
  board: {
    label: 'Chessboard', promote: 'Promotion', empty: 'empty', square: (name, content) => `${name}, ${content}`,
    pieces: { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' },
    colors: { w: 'white', b: 'black' },
    flip: 'Flip the board',
  },
  time: { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid', classical: 'Classical', correspondence: 'Correspondence', chess960: 'Chess960', perMove: (n) => `${n} day${n === 1 ? '' : 's'} per move`, unlimited: 'No clock', minutes: (n) => `${n} min` },
  end: {
    checkmate: 'Checkmate', stalemate: 'Stalemate', deadPosition: 'Mate is impossible', fivefoldRepetition: 'Fivefold repetition', seventyFiveMoves: '75 moves without capture or pawn move', threefoldRepetition: 'Threefold repetition', fiftyMoves: '50 moves without capture or pawn move', agreement: 'By agreement', resignation: 'Resignation', timeout: 'Out of time', timeoutInsufficientMaterial: 'Out of time, mate impossible', abandonment: 'Left the game', aborted: 'Game aborted',
    whiteWins: 'White wins', blackWins: 'Black wins', draw: 'Draw', youWin: 'You win', youLose: 'You lose', cancelled: 'Aborted',
  },
};
