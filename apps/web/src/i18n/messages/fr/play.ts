export const play = {
  home: {
    resume: 'Partie en cours', resumeAction: 'Reprendre', yourMove: 'À toi de jouer', theirMove: 'L’adversaire réfléchit', daily: 'Problème du jour', dailyTask: (color: string) => `Trait aux ${color}`, free: 'Position de départ',
    recent: 'Dernières parties', recentEmpty: 'Aucune partie pour l’instant', recentEmptyHint: 'Tes parties terminées apparaîtront ici, prêtes à être analysées.', progress: 'Progression', progressEmpty: 'Cinq parties classées suffisent pour tracer une courbe.', coach: 'À travailler', coachEmpty: 'Analyse une partie pour obtenir des recommandations.', friends: 'Amis connectés', friendsEmpty: 'Aucun ami connecté', upcoming: 'Prochains tournois', solved: 'Résolu', tryAgain: 'Ce n’est pas le bon coup', yourTurn: 'Trouve le meilleur coup', analyse: 'Analyser la position',
  },
  quick: {
    options: 'Adversaires et options', title: 'Nouvelle partie', control: 'Cadence', more: 'Autres cadences', rated: 'Classée', casual: 'Amicale', mode: 'Mode', color: 'Couleur', play: 'Jouer', computer: 'Jouer contre l’ordinateur', friend: 'Inviter un ami', local: 'À deux sur cet appareil', ratedNeedsAccount: 'Les parties classées demandent un compte.', variant: 'Variante', standard: 'Classique', custom: 'Personnalisée', minutes: 'Minutes', increment: 'Incrément', position: 'Position', correspondence: 'Correspondance', customControl: 'Cadence personnalisée', invalidControl: 'Entre 20 secondes et 3 heures.',
    searching: 'Recherche d’un adversaire', searchingHint: 'La recherche s’élargit avec le temps.', searchStop: 'Arrêter', offline: 'Le serveur de jeu est injoignable', offlineHint: 'Nouvelle tentative en cours. Tu peux jouer contre l’ordinateur en attendant.',
  },
  computer: {
    title: 'Jouer contre l’ordinateur', lead: 'Huit adversaires, huit manières de jouer.', choose: 'Adversaire', start: 'Commencer', reactions: 'Commentaires de l’adversaire', strength: 'Force', estimate: (elo: number) => `≈ ${elo}`, estimateHint: (games: number) => `Estimation interne sur ${games} parties contre Stockfish à force limitée. Ce n’est pas un classement ROQUE.`, beyond: 'Au-delà de 2800', takeback: 'Reprendre un coup', hint: 'Indice', thinking: 'Réfléchit', loadingEngine: 'Chargement du moteur', engineFailed: 'Le moteur n’a pas pu démarrer', engineFailedHint: 'Vérifie ta connexion puis réessaie. Il reste ensuite disponible hors ligne.',
  },
  personas: {
    arthur: { style: 'Prudent et accessible', text: 'Développe ses pièces, échange volontiers et laisse passer des occasions.', openings: 'Italienne, Système Colle' },
    noa: { style: 'Créatif et imprévisible', text: 'Choisit des débuts rares et des plans que personne n’attend.', openings: 'Larsen, Bird, Nimzowitsch' },
    elena: { style: 'Positionnelle', text: 'Occupe le centre, améliore ses pièces et attend que tu te précipites.', openings: 'Anglaise, Catalane, Caro-Kann' },
    viktor: { style: 'Attaquant', text: 'Sacrifie pour ouvrir ton roque. Parfois trop tôt.', openings: 'Gambit du roi, Est-indienne' },
    elias: { style: 'Défensif', text: 'Solide, patient, difficile à surprendre. Échange dès que tu menaces.', openings: 'Londres, Française, Slave' },
    akira: { style: 'Tacticien', text: 'Cherche les complications et calcule loin dans les lignes forcées.', openings: 'Najdorf, Deux cavaliers, Benko' },
    sofia: { style: 'Spécialiste des finales', text: 'Simplifie dès qu’elle a un avantage, puis le convertit.', openings: 'Espagnole d’échange, Berlinoise' },
    architect: { style: 'Très haute difficulté', text: 'Le moteur sans retenue. Utile pour éprouver une position.', openings: 'Tout le répertoire classique' },
  },
  reactions: {
    start: { arthur: 'Bonne partie. Prends ton temps.', noa: 'Voyons où cela nous mène.', elena: 'Bonne partie.', viktor: 'J’espère que ton roi est à l’aise.', elias: 'Je ne suis pas pressé.', akira: 'Cherchons des complications.', sofia: 'Rendez-vous en finale.', architect: 'Commençons.' },
    ahead: { arthur: 'Je crois que je suis un peu mieux.', noa: 'Je ne l’avais pas prévu, mais je prends.', elena: 'Tes pièces manquent de cases.', viktor: 'Ton roi manque d’air.', elias: 'La position me convient.', akira: 'Le calcul est en ma faveur.', sofia: 'Échangeons.', architect: 'L’avantage est décisif.' },
    behind: { arthur: 'Tu joues bien.', noa: 'C’était une idée intéressante, au moins.', elena: 'J’ai perdu le fil.', viktor: 'Trop optimiste.', elias: 'Il va falloir tenir.', akira: 'J’ai manqué quelque chose.', sofia: 'Il reste des chances en finale.', architect: 'Position inférieure. Note-la.' },
    won: { arthur: 'Merci pour la partie. Regardons l’analyse ?', noa: 'Je ne suis pas sûr de savoir comment.', elena: 'Une lente progression.', viktor: 'L’attaque est passée.', elias: 'Il suffisait d’attendre.', akira: 'La combinaison tenait.', sofia: 'Technique.', architect: 'Terminé.' },
    lost: { arthur: 'Bien joué.', noa: 'Belle réponse à tout ça.', elena: 'Mérité.', viktor: 'Tu as survécu. Et davantage.', elias: 'Tu as trouvé la faille.', akira: 'Mieux calculé que moi.', sofia: 'Belle finale.', architect: 'Garde cette partie.' },
  },
  friend: {
    title: 'Inviter un ami', lead: 'Crée un lien et envoie-le à la personne avec qui tu veux jouer.', create: 'Créer le lien', link: 'Lien d’invitation', waiting: 'En attente de ton adversaire', waitingHint: 'Garde cette page ouverte. La partie commence dès que le lien est accepté.', cancel: 'Annuler l’invitation', incoming: (name: string) => `${name} t’invite à jouer`, accept: 'Accepter', decline: 'Refuser', expired: 'Cette invitation n’est plus valable', expiredHint: 'Demande un nouveau lien, ou lance ta propre partie.', own: 'C’est ton invitation', ownHint: 'Envoie ce lien à ton adversaire.', declined: 'Invitation refusée',
  },
  local: { short: 'À deux', title: 'À deux sur cet appareil', lead: 'Une pendule, un échiquier, deux joueurs.', start: 'Commencer', autoFlip: 'Retourner l’échiquier à chaque coup' },
  setup: { title: 'Jouer', online: 'En ligne', onlineHint: 'Adversaire de ton niveau', computerHint: 'Huit adversaires', friendHint: 'Partie privée par lien', localHint: 'Sans connexion', positionNumber: 'Numéro de position', customFen: 'Position de départ (FEN)', invalidFen: 'Cette position n’est pas valide.' },
  game: {
    bar: { takeback: 'Reprendre', hint: 'Indice', draw: 'Nulle', flip: 'Retourner', resign: 'Abandon', abort: 'Annuler' },
    resign: 'Abandonner', resignTitle: 'Abandonner la partie ?', resignText: 'Ton adversaire sera déclaré vainqueur.', abort: 'Annuler la partie', offerDraw: 'Proposer la nulle', drawOffered: 'Nulle proposée', drawIncoming: 'Ton adversaire propose la nulle', claimDraw: 'Réclamer la nulle', accept: 'Accepter', decline: 'Refuser', drawDeclined: 'Ton adversaire poursuit la partie', rematch: 'Revanche', rematchOffered: 'Revanche proposée', rematchIncoming: 'Revanche demandée', rematchAccept: 'Accepter la revanche', newGame: 'Nouvelle partie', analyse: 'Analyser', focus: 'Mode concentration', leaveFocus: 'Quitter le mode concentration', fullscreen: 'Plein écran', settings: 'Réglages rapides', moves: 'Coups', first: 'Début', last: 'Position actuelle', start: 'Position de départ', copyPgn: 'Copier le PGN', copyFen: 'Copier la position', options: 'Options de la partie',
    opponentAway: 'Adversaire déconnecté', claimIn: (s: number) => `Victoire réclamable dans ${s} s`, claimWin: 'Réclamer la victoire', reconnecting: 'Reconnexion', spectating: 'Spectateur', delayed: 'Diffusion différée', provisional: 'Classement provisoire', rated: 'Classée', casual: 'Amicale', firstMove: 'La pendule démarre après le premier coup de chacun', chat: 'Messages', chatPlaceholder: 'Écrire à ton adversaire', chatOff: 'Messages désactivés', send: 'Envoyer', report: 'Signaler', notFound: 'Cette partie est introuvable', clock: (name: string) => `Pendule, ${name}`, captured: 'Pièces capturées', summary: 'Résultat',
  },
};
