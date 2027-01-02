import type { Messages } from '@/i18n/messages/index';

const s = (n: number) => (n === 1 ? '' : 's');
export const people: Pick<Messages, 'account' | 'errors' | 'people' | 'rankings' | 'notices' | 'slow' | 'legal'> = {
  account: {
    title: 'Your account', create: 'Create an account', signIn: 'Sign in', name: 'Username', nameHint: '3 to 20 characters, no spaces. Everyone sees it, and it cannot be changed later.', password: 'Password', passwordHint: 'At least 8 characters.', show: 'Show', hide: 'Hide',
    why: 'Your rating, friends and games follow you from one device to the next. No email address is asked for.', whyIn: 'Get back to your rating, friends and games.', forgot: 'Forgot password', agree: 'By creating an account you accept the', rules: 'rules and privacy notice',
    recover: 'New password', recoverHint: 'Enter the recovery code you got when the account was created.', code: 'Recovery code', newPassword: 'New password', recoverGo: 'Change password',
    codeTitle: 'Keep this code', codeText: 'It is the only way back into your account if you forget your password. It will not be shown again.', copy: 'Copy code', file: 'Save as a file', fileText: (name: string, code: string) => `ROQUE\nUsername: ${name}\nRecovery code: ${code}\n`, kept: 'I have saved it', welcome: (name: string) => `Welcome, ${name}`,
    wrong: 'Wrong username or password.', working: 'One moment',
    public: 'Public profile', since: (date: string) => `On ROQUE since ${date}`, offer: 'Create your account', offerText: 'Rated games, friends, and your progress on every device.',
    change: 'Change password', changed: 'Password changed', newCode: 'New recovery code', out: 'Sign out', outText: 'Your games stay saved in your account. On a shared device, erase this copy too.', outErase: 'Sign out and erase this device', remove: 'Delete account', removeText: 'Your username, rating, friends and saved data are erased for good. Opponents keep their games, without your name. Type your username to confirm.', removed: 'Account deleted', synced: 'Games and exercises saved in your account', bio: 'About you', bioHint: 'One sentence, visible to everyone.',
  },
  errors: {
    network: 'The server is not answering. Check your connection.', rateLimited: 'Too many attempts. Try again later.', nameTaken: 'This username is taken.', badName: 'This username is not available.', weakPassword: 'The password must not contain your username.', badCode: 'This code does not match.', ratedNeedsAccount: 'This game needs an account.', alreadyPlaying: 'You already have a game running.', blocked: 'This person cannot be invited.', notFound: 'This is no longer available.', notAllowed: 'Not possible right now.',
    slowSeek: 'Search started. You will be told when someone accepts.', started: 'A game has just started.', declined: 'Invitation declined', other: 'Something went wrong. Try again.',
  },
  people: {
    friends: 'Friends', feed: 'Feed', live: 'Live', search: 'Find a username', none: 'Nobody by that name.', online: 'Online', playing: 'Playing', seen: (ago: string) => `Seen ${ago}`, gone: 'Deleted account', guest: 'Guest',
    friendsNone: 'Follow your first players', friendsNoneText: 'Find a username, or invite someone with a link. Their games will show up in your feed.', inviteLink: 'Invite with a link',
    feedNone: 'Your feed is empty', feedNoneText: 'Games by the players you follow show up here.', liveNone: 'No live games', liveNoneText: 'Games between registered players appear here while they are being played.', needAccount: 'An account to follow your friends',
    follow: 'Follow', following: 'Following', follows: 'Follows you', challenge: 'Challenge', challengeTitle: (name: string) => `Challenge ${name}`, send: 'Send invitation', sent: (name: string) => `Invitation sent to ${name}`, waiting: (name: string) => `Waiting for ${name}`, invites: (name: string) => `${name} invites you`, watch: 'Watch', followers: (n: number) => `${n} follower${s(n)}`, ratings: 'Ratings', ratingsNone: 'No rated games yet.', games: 'Latest games', gamesNone: 'No online games yet.', more: 'See more', record: (w: number, d: number, l: number) => `${w} W, ${d} D, ${l} L`,
    block: 'Block', unblock: 'Unblock', blockText: 'You will no longer be able to play, invite or follow each other.', blocked: 'Player blocked', report: 'Report', reportTitle: (name: string) => `Report ${name}`, reasons: { cheating: 'Cheating', name: 'Offensive name', behaviour: 'Behaviour', other: 'Other' }, details: 'Details', reported: 'Report sent. Thank you.', beat: 'beats', drew: 'and', days: (n: number) => `${n} days`, applaud: 'Applaud', applauded: 'Applauded',
  },
  rankings: { title: 'Rankings', none: 'No ranking yet', noneText: 'It takes a few rated games to get in. The top spot is open.', note: 'Players with an established rating, active in the last three months.', go: 'Play a rated game' },
  notices: { title: 'Notifications', none: 'Nothing new', noneText: 'Follows, invitations and applause arrive here.', follow: (name: string) => `${name} follows you`, kudos: (name: string) => `${name} applauds your game`, challenge: (name: string) => `${name} invites you to play`, game: (name: string) => `Your game against ${name} has started`, over: 'Invitation expired' },
  slow: { title: 'Games in progress', yours: 'Your move', theirs: 'Your opponent’s move', left: (time: string) => `${time} left`, days: (n: number) => `${n} day${s(n)} per move` },
  legal: {
    title: 'Privacy and rules', lead: 'What ROQUE stores, where, and what is expected of everyone.', contact: 'Contact', contactText: 'For any question about your data, or to report content:',
    sections: [
      ['Without an account', ['Your games against the computer, your exercises and your settings stay in your browser. Nothing is sent.', 'If you play online as a guest, a random identifier is kept in your browser and the game is stored on the server. Games between guests are erased after thirty days.']],
      ['With an account', ['Stored: your username, your password in hashed form, your avatar, your introduction, your online games, your ratings, the players you follow or block, your reports, and a copy of your games and exercises so that you find them elsewhere.', 'No email address, name or date of birth is asked for. Your username, avatar, introduction, ratings and online games are public.']],
      ['What ROQUE does not do', ['No ads, no analytics, no tracking cookies, no selling of data. A single cookie remembers your language.']],
      ['Hosting', ['The site is hosted by Netlify (United States). Accounts and online games are hosted by Supabase, in Paris. Your IP address reaches them, as with any site, and is used to limit abuse for two days at most.']],
      ['Your rights', ['In Settings, Data, you can download your data and delete your account yourself, at once. You can also contact your data protection authority.']],
      ['Fair play', ['No outside help during a game: no engine, no book, no other person. Analysis is switched off during your live games.', 'Insulting or hateful names and introductions, or ones that impersonate someone, may be removed, as may accounts that cheat or harass. Every profile has a button to report and one to block.']],
    ],
  },
};
