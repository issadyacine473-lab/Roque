import type { ChallengeId, Goal, Step } from '@/lib/challenges';
import type { TierId } from '@/lib/standing';

const s = (n: number) => (n > 1 ? 's' : '');
export const arena = {
  compete: {
    title: 'Compétition', lead: 'Tes classements, tes adversaires et les défis de la semaine.', rating: 'Classement', ratingIn: (pace: string) => `Classement ${pace.toLowerCase()}`, estimated: 'Estimé contre l’ordinateur', provisional: 'Provisoire', peak: 'Record', games: 'Parties', none: 'Pas encore classé',
    how: 'Ce classement est calculé sur cet appareil, à partir de tes parties à la pendule contre des adversaires dont la force a été mesurée. Les parties sans pendule, Chess960 ou depuis une position choisie ne comptent pas. Ce n’est pas un Elo officiel.',
    placement: (n: number) => `Encore ${n} partie${s(n)} à la pendule pour obtenir un palier`, toNext: (points: number, tier: string) => `${points} points avant ${tier}`, top: 'Dernier palier atteint', start: 'Jouer une partie classante', ladders: 'Par cadence', noGames: 'Aucune partie', evolution: 'Évolution', tiers: 'Paliers', from: (n: number) => `Dès ${n}`, below: (n: number) => `Moins de ${n}`, you: 'Tu es ici',
    tier: { slate: 'Ardoise', basalt: 'Basalte', graphite: 'Graphite', steel: 'Acier', titanium: 'Titane', silver: 'Argent', ivory: 'Ivoire', emerald: 'Émeraude', obsidian: 'Obsidienne' } as Record<TierId, string>,
    records: 'Records', bestStreak: 'Victoires de suite', strongest: 'Plus fort adversaire battu', quickest: 'Victoire la plus rapide', longest: 'Partie la plus longue', accuracy: 'Précision moyenne', inMoves: (n: number) => `${n} coup${s(n)}`,
    rivals: 'Face à face', against: 'Adversaire', results: 'V / N / D', form: 'Forme', never: 'Jamais affronté',
  },
  challenges: {
    title: 'Défis de la semaine', ends: (d: number) => (d <= 1 ? 'Dernier jour' : `Encore ${d} jours`), done: 'Réussi',
    name: { wins: 'Trois victoires', tactics: 'Vingt-cinq problèmes', endgames: 'Trois finales', rapid: 'Trois parties rapides', reviews: 'Trois parties relues', rush: 'Vingt en série', upset: 'Plus fort que toi', dailies: 'Quatre problèmes du jour', days: 'Cinq jours sur sept', rivals: 'Trois adversaires' } as Record<ChallengeId, string>,
    text: { wins: 'Gagne trois parties contre l’ordinateur.', tactics: 'Résous vingt-cinq problèmes tactiques.', endgames: 'Réussis trois finales contre le moteur.', rapid: 'Termine trois parties en cadence rapide.', reviews: 'Joue trois parties et analyse-les.', rush: 'Résous vingt problèmes en mode Série.', upset: 'Bats un adversaire mieux classé que toi, à la pendule.', dailies: 'Résous le problème du jour quatre fois.', days: 'Joue ou entraîne-toi cinq jours différents.', rivals: 'Affronte trois adversaires différents.' } as Record<ChallengeId, string>,
  },
  goals: {
    title: 'Objectifs du jour', all: 'Journée complète', name: { daily: 'Problème du jour', puzzles: 'Cinq problèmes', game: 'Une partie terminée' } as Record<Goal['id'], string>,
    first: 'Tes premiers pas', firstCount: (n: number, of: number) => `${n} sur ${of}`,
    step: { puzzle: 'Résous un premier problème', game: 'Termine une première partie', rival: 'Bats un adversaire', review: 'Analyse une partie', board: 'Choisis ton échiquier' } as Record<Step['id'], string>,
    stepText: { puzzle: 'Une position, un coup gagnant à trouver.', game: 'Choisis une cadence et un adversaire.', rival: 'Arthur, niveau 970, est le plus accessible.', review: 'Le moteur relit la partie et t’explique les tournants.', board: 'Quatorze collections, pièces et cases au choix.' } as Record<Step['id'], string>,
  },
  front: {
    play: 'Jouer', resume: 'Reprendre la partie', line: 'Prêt pour ta prochaine partie ?', intro: 'Affronte huit adversaires, résous, analyse, progresse.', favourite: 'Cadence', custom: 'Personnalisé', customNote: 'Couleur, variante, position', quick: 'Partie rapide', versus: (name: string) => `contre ${name}`,
    opponent: 'Adversaire du jour', headToHead: (w: number, d: number, l: number) => `${w} V, ${d} N, ${l} D`, firstTime: 'Première rencontre', recent: 'Parties récentes', recentAll: 'Tout l’historique', waiting: (n: number) => `${n} à analyser`, week: 'Ta semaine', played: 'Parties', time: 'Temps', solved: 'Problèmes', streak: 'Jours de suite', win: 'Victoires',
    opening: 'Ouverture à découvrir', openingGo: 'Explorer', legend: 'Partie remarquable', legendGo: 'Rejouer la partie', lesson: 'Leçon conseillée', lessonGo: 'Commencer', path: 'À apprendre ensuite', endgame: 'Finale à maîtriser', endgameGo: 'S’entraîner', moves: (n: number) => `${n} coups`, notCounted: 'Hors classement',
  },
  arenaPlay: {
    title: 'Jouer', lead: 'Choisis ta cadence. La partie commence aussitôt.', modes: 'Autres façons de jouer', computer: 'Contre l’ordinateur', computerNote: 'Huit adversaires, de 970 à 2900 et au-delà', local: 'À deux sur cet appareil', localNote: 'Un échiquier, une pendule, deux joueurs', custom: 'Partie personnalisée', customNote: 'Couleur, incrément, variante, position', c960: 'Chess960', c960Note: 'Une position de départ parmi 960', position: 'Depuis une position', positionNote: 'Place les pièces, puis joue', training: 'Sans pendule', trainingNote: 'Indices et reprises de coup autorisés', friend: 'Inviter un ami', friendNote: 'Partie privée par lien', online: 'En ligne', onlineNote: 'Un adversaire de ton niveau', opponent: 'Adversaire', change: 'Changer', color: 'Ta couleur', go: 'Lancer la partie', counts: 'Compte pour ton classement', other: 'Autre cadence',
  },
  rivals: {
    side: { white: 'avec les Blancs', black: 'avec les Noirs', random: 'couleur au hasard' } as Record<string, string>,
    title: 'Adversaires', lead: 'Huit styles, du plus accessible au plus fort.', level: 'Niveau mesuré', strengths: 'Points forts', weaknesses: 'Points faibles', openings: 'Ouvertures favorites', history: 'Votre histoire', step: (n: number, of: number) => `Étape ${n} sur ${of}`, beaten: 'Battu', next: 'À battre', defy: 'Défier', none: 'Vous ne vous êtes jamais affrontés.', quickest: (n: number) => `Ta victoire la plus rapide : ${n} coups`, lastOne: 'Dernière rencontre', setup: 'Réglages de la partie', noClock: 'Sans pendule', path: 'Parcours',
    good: {
      arthur: ['Développe proprement', 'Évite les gros risques'], noa: ['Surprend dès l’ouverture', 'Crée du désordre'], viktor: ['Attaque le roi sans attendre', 'Voit les mats courts'], elena: ['Tient le centre', 'Améliore ses pièces'], elias: ['Structure solide', 'Échange au bon moment'], akira: ['Calcule loin', 'Trouve les coups forcés'], sofia: ['Technique de finale', 'Ne lâche plus un avantage'], architect: ['Presque aucune erreur', 'À l’aise partout'],
    } as Record<string, string[]>,
    bad: {
      arthur: ['Laisse des pièces en prise', 'Voit peu les menaces'], noa: ['Affaiblit son roi', 'Oublie son développement'], viktor: ['Sacrifie parfois trop tôt', 'Souffre en finale'], elena: ['Réagit tard aux attaques', 'Peine en position ouverte'], elias: ['Joue passif', 'Manque d’initiative'], akira: ['Force des positions calmes', 'Se fie à la tactique'], sofia: ['Simplifie même sans avantage'], architect: ['Aucun point faible connu'],
    } as Record<string, string[]>,
  },
  versus: { label: (a: string, b: string) => `${a} contre ${b}`, meetings: (n: number) => (n === 0 ? 'Première rencontre' : `${n + 1}e rencontre`), noClock: 'Sans pendule' },
  after: {
    accuracy: 'Précision', moves: 'Coups', time: 'Durée', rating: 'Classement', share: 'Partager', saved: 'Partie enregistrée dans ton historique', analysing: 'Lecture de la partie', moments: 'Moments clés', best: 'Meilleur coup', worst: 'Tournant', again: 'Revanche', fresh: 'Nouvelle partie', analyse: 'Analyser', shareText: (a: string, b: string, r: string) => `${a} contre ${b} (${r}) sur ROQUE`, copied: 'Partie copiée, prête à partager', close: 'Revoir l’échiquier', open: 'Voir le résultat', wonBy: (n: number) => `en ${n} coups`,
  },
  me: {
    tabs: { summary: 'Résumé', games: 'Parties', stats: 'Chiffres', medals: 'Distinctions' } as Record<string, string>, played: (n: number) => `partie${s(n)} terminée${s(n)}`,
    title: 'Profil', banner: 'Bannière', banners: { cut: 'Diagonale', knight: 'Cavalier', board: 'Échiquier', crown: 'Couronne', emerald: 'Émeraude' } as Record<string, string>, locked: { crown: 'Gagne cinq parties', emerald: 'Atteins sept jours de suite' } as Record<string, string>, since: (date: string) => `Joue sur ROQUE depuis ${date}`, fresh: 'Nouveau sur ROQUE', summary: 'Bilan', ratio: 'Résultats', wins: 'Victoires', draws: 'Nulles', losses: 'Défaites', playtime: 'Temps de jeu', current: 'Série en cours', wonInRow: (n: number) => `${n} victoire${s(n)} de suite`, favourites: 'Ouvertures jouées', favouriteRow: (n: number, pct: number) => `${n} partie${s(n)}, ${pct} % des points`, distinctions: 'Distinctions', distinctionsNext: 'Prochaine distinction', locks: 'À débloquer', puzzleLevel: 'Niveau tactique', bestRush: 'Meilleure série', history: 'Historique', dna: 'ROQUE DNA', lastDays: 'Trente derniers jours', avatar: 'Avatar', privacy: 'Profil gardé sur cet appareil. Personne d’autre ne le voit.',
  },
  dnaLock: {
    always: 'Depuis le début', everyPace: 'Toute cadence',
    tabs: { shape: 'Profil', mistakes: 'Erreurs', advice: 'Conseils' } as Record<string, string>, unknown: (list: string) => `Pas encore assez de parties pour mesurer : ${list}.`,
    title: 'Ton ADN d’échecs reste à écrire', text: 'Huit dimensions, calculées coup par coup. Il faut quelques parties relues par le moteur pour que le résultat ait un sens.', progress: (n: number, of: number) => `${n} partie${s(n)} relue${s(n)} sur ${of}`, review: (n: number) => `Relire ${n} partie${s(n)}`, play: 'Jouer une partie', what: 'Ce que tu découvriras', map: 'Carte des erreurs', mapHint: 'Part de tes coups qui ont coûté cher, selon la phase et la pièce jouée.', phases: ['Ouverture', 'Milieu de jeu', 'Finale'], compare: 'Face à tes parties précédentes', compareHint: 'En pointillé : les parties plus anciennes.', strong: 'Point fort', weak: 'À renforcer', clean: 'Aucune erreur', few: 'Trop peu de coups',
  },
  online: {
    computer: 'Ordinateur', note: 'Partie amicale, sans inscription', noteAccount: 'Amicale ou classée', find: 'Trouver un adversaire', otherNow: (control: string) => `${control}, changer`, guest: (number: string) => `Invité ${number}`, running: 'Partie en cours', back: 'Reprendre', share: 'Envoyer le lien', copy: 'Copier le lien', copied: 'Lien copié', color: 'Ta couleur', join: 'Jouer', chess960: 'Chess960',
    mode: 'Enjeu', rated: 'Classée', casual: 'Amicale', ratedNeedsAccount: 'Connecte-toi pour jouer en classé.',
    watchLive: 'Regarder en direct', myGames: 'Tes parties en ligne', yourTurn: 'À toi de jouer', theirTurn: 'Tour adverse', perMoveShort: (d: number) => `${d} j`,
    copyGameLink: 'Copier le lien de la partie', gameLinkCopied: 'Lien de la partie copié',
  },
  watch: {
    title: 'En direct', lead: 'Regarde les parties en cours. Les parties classées ont deux demi-coups de différé.', empty: 'Aucune partie en cours', emptyHint: 'Lance une partie en ligne ou reviens dans un instant.', offline: 'Serveur hors ligne', spectators: (n: number) => `${n} spectateur${s(n)}`, moves: (n: number) => `${n} coup${s(n)}`, open: 'Regarder',
  },
  account: {
    title: 'Compte', signIn: 'Se connecter', signUp: 'Créer un compte', signOut: 'Se déconnecter', email: 'Adresse e-mail', password: 'Mot de passe', handle: 'Pseudo', handleHint: '3 à 20 caractères : lettres, chiffres ou tiret bas.', signedInAs: (handle: string) => `Connecté en tant que @${handle}`, disabled: 'Les comptes ne sont pas encore activés sur ce serveur.', disabledHint: 'Tu peux jouer, t’entraîner et analyser librement sans compte. La connexion s’active dès que Supabase est configuré.', oauthWith: (provider: string) => `Continuer avec ${provider}`, ratingsOfficial: 'Classements officiels', checkInbox: 'Vérifie ta boîte mail pour confirmer ton compte.', invalidHandle: 'Ce pseudo n’est pas valide.', failed: 'Impossible de finaliser l’opération. Vérifie tes identifiants.', publicNotFound: 'Ce joueur est introuvable.', profileSynced: 'Profil synchronisé',
  },
  learn: {
    less: 'Réduire', allSteps: (n: number) => `Voir les ${n} étapes`,
    title: 'Apprendre', lead: 'Un peu chaque jour, au bon niveau.', start: 'Commence ici', now: 'À faire maintenant', dailyNote: 'Le même pour tout le monde, chaque jour', reviewNote: (n: number) => `${n} exercice${s(n)} tiré${s(n)} de tes erreurs`, tactics: 'Tactique', tacticsNote: 'Problèmes illimités, adaptés à ton niveau', rush: 'Série', rushNote: 'Le plus de problèmes possible', rushModes: { three: 'Trois minutes', five: 'Cinq minutes', survival: 'Survie' } as Record<string, string>, themes: 'Par thème', endgames: 'Finales', endgamesNote: 'Joue-les jusqu’au bout contre le moteur', lessons: 'Leçons', repertoire: 'Répertoire', repertoireNote: 'Construis tes ouvertures et révise-les', famous: 'Parties célèbres', famousNote: 'Devine les coups des champions', paths: 'Parcours', levels: { beginner: 'Débutant', intermediate: 'Intermédiaire', advanced: 'Avancé' } as Record<string, string>, levelText: { beginner: 'Règles, principes, mats simples', intermediate: 'Tactique, stratégie, finales de pions', advanced: 'Finales de tours, mats techniques, parties célèbres' } as Record<string, string>, skills: 'Progression par compétence', skillNone: 'À découvrir', done: (n: number, of: number) => `${n} sur ${of}`, mistakes: 'Revoir tes erreurs', level: 'Ton niveau tactique', success: (n: number) => `${n} % de réussite`, go: 'Commencer', continue: 'Continuer',
  },
};
