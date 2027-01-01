export const core = {
  common: {
    close: 'Fermer', cancel: 'Annuler', confirm: 'Confirmer', save: 'Enregistrer', delete: 'Supprimer', retry: 'Réessayer', back: 'Retour', copy: 'Copier', copied: 'Copié', share: 'Partager', loading: 'Chargement', more: 'Plus', all: 'Tout', none: 'Aucun', open: 'Ouvrir', next: 'Suivant', previous: 'Précédent', search: 'Rechercher', seeAll: 'Tout voir', skip: 'Aller au contenu', you: 'Vous',
    white: 'Blancs', black: 'Noirs', random: 'Aléatoire', win: 'Victoire', loss: 'Défaite', draw: 'Nulle',
    notFound: 'Cette page n’existe pas', notFoundHint: 'Le lien est peut-être ancien ou incomplet.', goHome: 'Revenir à l’accueil', failed: 'Cette page n’a pas pu s’afficher', failedHint: 'Vos parties sont conservées. Réessayez, ou rechargez la page.',
    moves: (n: number) => `${n} coup${n > 1 ? 's' : ''}`, games: (n: number) => `${n} partie${n > 1 ? 's' : ''}`,
    ago: { now: 'à l’instant', minutes: (n: number) => `il y a ${n} min`, hours: (n: number) => `il y a ${n} h`, days: (n: number) => (n === 1 ? 'hier' : `il y a ${n} jours`) },
  },
  nav: {
    main: 'Navigation principale', home: 'Accueil', play: 'Jouer', training: 'Entraînement', analysis: 'Analyse', openings: 'Ouvertures', tournaments: 'Tournois', community: 'Communauté', rankings: 'Classements', notifications: 'Notifications', settings: 'Paramètres', profile: 'Profil', signIn: 'Se connecter', guest: 'Invité', collapse: 'Réduire le menu', expand: 'Développer le menu', local: 'Sur cet appareil',
  },
  palette: {
    placeholder: 'Rechercher une page ou une action', empty: 'Aucun résultat', pages: 'Pages', actions: 'Actions', hint: 'Rechercher',
    newGame: 'Nouvelle partie', computer: 'Jouer contre l’ordinateur', local: 'Partie à deux sur cet appareil', daily: 'Problème du jour', tactics: 'Exercices tactiques', editor: 'Éditeur de positions', importPgn: 'Importer un PGN', theme: (name: string) => `Échiquier ${name}`, language: 'Switch to English',
  },
  board: {
    label: 'Échiquier', promote: 'Promotion', empty: 'vide', square: (name: string, content: string) => `${name}, ${content}`,
    pieces: { p: 'pion', n: 'cavalier', b: 'fou', r: 'tour', q: 'dame', k: 'roi' },
    colors: { w: 'blanc', b: 'noir' },
    flip: 'Retourner l’échiquier', view3d: 'Vue 3D', view2d: 'Vue 2D', resetView: 'Réinitialiser la vue',
  },
  time: { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapide', classical: 'Classique', correspondence: 'Correspondance', chess960: 'Chess960', perMove: (n: number) => `${n} jour${n > 1 ? 's' : ''} par coup`, unlimited: 'Sans pendule' },
  end: {
    checkmate: 'Échec et mat', stalemate: 'Pat', deadPosition: 'Mat impossible', fivefoldRepetition: 'Cinquième répétition', seventyFiveMoves: '75 coups sans prise ni poussée', threefoldRepetition: 'Triple répétition', fiftyMoves: '50 coups sans prise ni poussée', agreement: 'Accord mutuel', resignation: 'Abandon', timeout: 'Temps écoulé', timeoutInsufficientMaterial: 'Temps écoulé, mat impossible', abandonment: 'Départ de la partie', aborted: 'Partie annulée',
    whiteWins: 'Les Blancs gagnent', blackWins: 'Les Noirs gagnent', draw: 'Partie nulle', youWin: 'Vous gagnez', youLose: 'Vous perdez', cancelled: 'Annulée',
  },
};
