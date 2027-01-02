import type { Motif } from '@roque/analysis';

type P = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
const THE: Record<P, string> = { p: 'le pion', n: 'le cavalier', b: 'le fou', r: 'la tour', q: 'la dame', k: 'le roi' };
const A: Record<P, string> = { p: 'un pion', n: 'un cavalier', b: 'un fou', r: 'une tour', q: 'une dame', k: 'un roi' };
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} et ${items.at(-1)}`);
const count = (pieces: P[]) => { const two = pieces.slice(0, 2); return two[0] === two[1] ? ({ p: 'deux pions', n: 'deux cavaliers', b: 'deux fous', r: 'deux tours', q: 'deux dames', k: 'le roi' } as const)[two[0]!] : list(pieces.slice(0, 3).map((p) => THE[p])); };
const taken = (p: P) => (p === 'r' || p === 'q' ? 'prise' : 'pris');
const sq = (n: number) => 'abcdefgh'[n & 7]! + ((n >> 3) + 1);
const n = (v: number, one: string) => `${v} ${one}${v > 1 ? 's' : ''}`;

/** Each sentence states only what the motif was verified to contain. */
export function motifText(m: Motif): string {
  switch (m.kind) {
    case 'allowsMate': return m.backRank ? `Permet un mat du couloir en ${m.moves}.` : `Permet un mat en ${m.moves}.`;
    case 'missesMate': return `Un mat en ${m.moves} était possible.`;
    case 'hangs': return `${cap(THE[m.piece])} en ${sq(m.square)} peut être ${taken(m.piece)} sans compensation.`;
    case 'allowsFork': return `${cap(THE[m.by])} adverse arrive en ${sq(m.square)} et attaque à la fois ${count(m.targets)}.`;
    case 'missesFork': return `${cap(THE[m.by])} en ${sq(m.square)} attaquait à la fois ${count(m.targets)}.`;
    case 'missesCapture': return `${cap(THE[m.piece])} en ${sq(m.square)} pouvait être ${taken(m.piece)}.`;
    case 'allowsPin': return `${cap(THE[m.by])} adverse immobilise ${THE[m.pinned]} en ${sq(m.square)}, devant ${THE[m.behind]}.`;
    case 'missesPin': return `${cap(A[m.by])} pouvait immobiliser ${THE[m.pinned]} en ${sq(m.square)}, devant ${THE[m.behind]}.`;
    case 'losesMaterial': return `La meilleure réponse gagne l’équivalent ${m.points === 1 ? 'd’un pion' : `de ${n(m.points, 'pion')}`} en ${m.moves} coup${m.moves > 1 ? 's' : ''}.`;
    case 'missesMaterial': return `La meilleure suite gagnait l’équivalent ${m.points === 1 ? 'd’un pion' : `de ${n(m.points, 'pion')}`} en ${m.moves} coup${m.moves > 1 ? 's' : ''}.`;
    case 'allowsPromotion': return `Laisse un pion arriver à promotion en ${sq(m.square)}.`;
    case 'weakensKing': return `Avance un pion qui protégeait le roi. Il ne pourra pas revenir en arrière.`;
    case 'staysUndeveloped': return 'Une pièce attendait encore sa première sortie. C’était le moment de la développer.';
    case 'badTrade': return m.ahead ? 'Cet échange rend une partie de l’avantage. Conserver les pièces était plus fort.' : 'Cet échange améliore la position adverse.';
    case 'drift': return 'Rien n’est perdu immédiatement, mais la position se dégrade dans la suite principale.';
  }
}

export const analysis = {
  motif: motifText,
  /** Plain-language reminder, for the beginner vocabulary. */
  glossary: {
    allowsFork: 'Une fourchette : une seule pièce en menace deux. On ne peut en sauver qu’une.', missesFork: 'Une fourchette : une seule pièce en menace deux. On ne peut en sauver qu’une.', allowsPin: 'Un clouage : la pièce ne peut pas bouger sans exposer celle qui est derrière.', missesPin: 'Un clouage : la pièce ne peut pas bouger sans exposer celle qui est derrière.', hangs: 'Avant de jouer, compte les attaquants et les défenseurs de chaque pièce.', missesCapture: 'Avant de jouer, regarde ce que ton adversaire laisse sans défense.', allowsMate: 'Avant de jouer, cherche les échecs dont dispose ton adversaire.', missesMate: 'Commence toujours par examiner les échecs.', staysUndeveloped: 'En début de partie, sors chaque pièce une fois avant d’en rejouer une.', weakensKing: 'Les pions devant le roi sont son abri. Les avancer ouvre des lignes.',
  } as Partial<Record<Motif['kind'], string>>,
  analysis: {
    title: 'Analyse', free: 'Analyse libre', run: 'Analyser la partie', running: 'Analyse en cours', stop: 'Arrêter', again: 'Relancer', progress: (done: number, total: number) => `${done} sur ${total}`, depth: 'Profondeur', depths: { 12: 'Rapide', 16: 'Normale', 20: 'Approfondie' } as Record<number, string>, depthOf: (d: number) => `Profondeur ${d}`,
    engine: 'Moteur', engineOn: 'Afficher le moteur', lines: 'Variantes', lineCount: (v: number) => `${v} variante${v > 1 ? 's' : ''}`, waiting: 'Calcul', terminal: 'Fin de partie', locked: 'Le moteur est désactivé pendant une partie en ligne.', lockedHint: 'Il sera de nouveau disponible dès qu’elle sera terminée.',
    accuracy: 'Précision', acpl: 'Perte moyenne', acplUnit: 'centipions par coup', moves: 'Coups', summary: 'Bilan', phases: 'Phases', phase: { opening: 'Ouverture', middlegame: 'Milieu de jeu', endgame: 'Finale' }, turning: 'Moments décisifs', turningNone: 'Aucun basculement net dans cette partie.', advantage: 'Avantage', advantageHint: 'Probabilité de résultat pour les Blancs, coup par coup.', chartLabel: (ply: string, value: number) => `${ply}, ${value} % pour les Blancs`, whiteShare: (v: number) => `Blancs ${v} %`, notEnough: 'Trop peu de coups',
    quality: { brilliant: 'Brillant', best: 'Meilleur coup', excellent: 'Excellent', good: 'Bon coup', inaccuracy: 'Imprécision', mistake: 'Erreur', blunder: 'Gaffe', miss: 'Occasion manquée' },
    book: 'Coup théorique', forced: 'Seul coup légal', bestWas: (san: string) => `${san} était meilleur`, show: 'Montrer', showBest: 'Voir la meilleure suite', practise: 'Rejouer ce moment', backToGame: 'Revenir à la partie', nextMoment: 'Moment suivant', critical: 'Position critique : un seul coup conservait l’avantage.', sacrificeNote: 'Un sacrifice qui tient, vérifié par le moteur.',
    importTitle: 'Importer', importHint: 'Colle une partie au format PGN ou une position FEN.', importFile: 'Choisir un fichier', importAction: 'Ouvrir', importError: 'Ce texte n’est ni un PGN ni une position FEN valide.', importMoveError: (token: string, move: number) => `Le coup « ${token} » (coup ${move}) est illisible ou illégal.`, importMany: (v: number) => `${v} parties trouvées`, editor: 'Éditeur de positions', newBoard: 'Nouvelle analyse',
    save: 'Enregistrer l’analyse', saved: 'Analyse enregistrée', saves: 'Analyses enregistrées', savesEmpty: 'Aucune analyse enregistrée', savesEmptyHint: 'Une analyse enregistrée garde ses variantes et ses annotations.', untitled: 'Analyse sans titre', name: 'Nom', copyPgn: 'Copier le PGN', downloadPgn: 'Télécharger le PGN', copyFen: 'Copier la position (FEN)', note: 'Annotation', notePlaceholder: 'Ton commentaire sur ce coup', deleteLine: 'Supprimer à partir d’ici', promote: 'Promouvoir la variante', marks: { 1: 'Bon coup', 2: 'Mauvais coup', 3: 'Excellent coup', 4: 'Gaffe', 5: 'Coup intéressant', 6: 'Coup douteux' } as Record<number, string>,
    method: 'Comment ces chiffres sont calculés', fromGames: 'Tes parties', evaluation: (text: string) => `Évaluation ${text}`, mateFor: (side: string, m: number) => `Mat en ${m} pour les ${side}`, opening: 'Ouverture', variation: 'Variante',
  },
  review: {
    tab: 'Bilan', yours: 'Ta précision', reading: 'Le moteur relit ta partie', readingAt: (done: number, total: number) => `Position ${done} sur ${total}`, offer: 'Le moteur relit chaque coup, puis te montre où la partie a tourné.',
    start: (v: number) => (v > 1 ? `Revoir ${v} moments` : 'Revoir le moment clé'), all: 'Voir tous les coups', step: (i: number, of: number) => `Moment ${i} sur ${of}`, leave: 'Quitter la revue', next: 'Suivant', finish: 'Terminer',
    ask: 'Il y avait mieux. À toi de trouver.', askOther: (name: string) => `${name} avait mieux. À toi de trouver.`, wrong: 'Pas celui-là.', again: 'Essaie encore, ou regarde la réponse.', judging: 'Le moteur vérifie ton coup.', hint: 'Indice', reveal: 'Voir la réponse',
    right: 'Bien vu', why: (san: string) => `Pourquoi pas ${san} ?`, noReason: 'Le moteur préfère l’autre coup, sans qu’un motif simple l’explique.', chance: (name: string, from: number, to: number) => `${name} se trompe. Tes chances passent de ${from} à ${to} %.`,
    found: (v: number, of: number) => `${v} sur ${of} ${of > 1 ? 'retrouvés' : 'retrouvé'}`, over: 'C’est tout pour cette partie', later: 'Tes erreurs reviendront au bon moment dans', replay: 'Rejouer',
    last: 'Ta dernière partie', open: 'Revoir', board: 'Échiquier libre', import: 'Importer une partie', famous: 'Parties célèbres', emptyTitle: 'Comprends tes parties', emptyText: 'Termine une partie : le moteur la relit et te montre les moments qui ont compté.',
  },
  editor: { help: 'Choisis une pièce, puis touche une case. Sans pièce choisie, touche une pièce pour la déplacer.', title: 'Éditeur de positions', turn: 'Trait', castling: 'Roques possibles', whiteShort: 'Blancs, petit roque', whiteLong: 'Blancs, grand roque', blackShort: 'Noirs, petit roque', blackLong: 'Noirs, grand roque', clear: 'Vider', start: 'Position de départ', analyse: 'Analyser', play: 'Jouer depuis cette position', erase: 'Gomme', fen: 'Position (FEN)', invalid: 'Position impossible : il faut un roi de chaque couleur, aucun pion sur la première ou la dernière rangée, et le camp qui vient de jouer ne doit pas être en échec.', tray: 'Pièces' },
  method: {
    title: 'Méthode', lead: 'Ce que mesurent les indicateurs de ROQUE, et ce qu’ils ne mesurent pas.',
    sections: [
      ['Probabilité de résultat', 'Stockfish évalue chaque position à la même profondeur. Son évaluation est convertie en résultat attendu, de 0 à 100 %, par une courbe ajustée sur des parties humaines rapides et publiée par Lichess. Perdre un pion dans une position égale compte donc davantage que dans une position déjà gagnée.', 'La courbe décrit des joueurs moyens à une cadence rapide. Elle ne connaît ni ton niveau, ni ta pendule.'],
      ['Classification des coups', 'Un coup est classé selon les points de résultat attendu qu’il abandonne : moins de 2, excellent ; moins de 5, bon ; moins de 10, imprécision ; moins de 20, erreur ; au-delà, gaffe. « Meilleur coup » désigne le premier choix du moteur, ou un coup équivalent. « Occasion manquée » : l’adversaire venait de se tromper, tu n’en as pas profité, et la position reste jouable. « Brillant » exige un sacrifice réel d’au moins deux points, vérifié par échanges successifs, qui conserve au moins l’égalité, et dont l’alternative était nettement moins bonne. Un coup forcé n’est jamais sanctionné.', 'À faible profondeur, le moteur peut manquer une idée lointaine. Relance l’analyse en profondeur pour les positions qui comptent.'],
      ['Précision', 'Moyenne de la qualité de tes coups, pondérée par l’instabilité de la position, puis combinée à une moyenne harmonique pour qu’une gaffe se ressente sans effacer la partie.', 'Une partie simple donne une précision élevée. Ce n’est pas une mesure de niveau, et elle ne se compare pas d’un site à l’autre.'],
      ['Perte moyenne', 'Écart moyen, en centièmes de pion, entre ton coup et le meilleur. Chaque écart est plafonné à 1 000.', 'Elle punit autant une perte dans une position gagnée que dans une position égale.'],
      ['Explications', 'Le coach ne nomme un motif que s’il l’a vérifié sur l’échiquier : pièce réellement prenable, fourchette qui gagne du matériel, mat démontré par la variante. Sinon, il dit simplement que la position se dégrade. Chaque explication peut être rejouée.', 'Les raisons stratégiques profondes échappent à ces règles. Elles sont signalées sans être expliquées.'],
      ['ROQUE DNA', 'Huit dimensions, calculées à partir de faits dénombrables dans tes parties analysées : pièces envoyées dans le camp adverse, positions critiques résolues, précision dans les positions calmes, positions inférieures sauvées, finales converties, temps restant. Chaque dimension exige un nombre minimal d’observations, affiché tant qu’il n’est pas atteint.', 'Ces scores décrivent une manière de jouer sur un échantillon. Ils ne sont pas un classement, et restent fragiles en dessous de trente parties.'],
    ] as [string, string, string][],
    limits: 'Limite :',
  },
  dna: {
    title: 'ROQUE DNA', lead: 'Ta manière de jouer, mesurée sur tes parties analysées.',
    dimensions: { aggression: 'Agressivité', creativity: 'Créativité', precision: 'Précision', defence: 'Défense', tactics: 'Tactique', strategy: 'Stratégie', time: 'Gestion du temps', endgame: 'Finales' },
    profiles: { strategist: 'Le Stratège', tactician: 'Le Tacticien', architect: 'L’Architecte', defender: 'Le Défenseur', opportunist: 'L’Opportuniste', conqueror: 'Le Conquérant' },
    profileText: { strategist: 'Tu améliores tes pièces avant de chercher le contact.', tactician: 'Tu trouves les coups concrets quand la position en demande.', architect: 'Tu construis la partie jusqu’à la finale, où tu es à l’aise.', defender: 'Tu tiens les positions difficiles mieux que les autres.', opportunist: 'Tu saisis ce que l’adversaire laisse, souvent par des chemins inattendus.', conqueror: 'Tu portes le jeu dans le camp adverse, tôt et souvent.' },
    evidence: {
      aggression: (e: Record<string, number>) => `${e.forward} % de tes coups entrent dans le camp adverse ou donnent échec, ${e.kingAttacks} % visent les cases du roi.`, creativity: (e: Record<string, number>) => `${e.alternatives} % de tes bons coups ne sont pas le premier choix du moteur.`, precision: (e: Record<string, number>) => `Précision moyenne de ${e.accuracy} %.`, defence: (e: Record<string, number>) => `${e.accuracy} % de précision en position inférieure${e.games ? `, ${e.saved} % de ces parties sauvées` : ''}.`, tactics: (e: Record<string, number>) => `${e.found} % des positions critiques résolues, sur ${e.chances}.`, strategy: (e: Record<string, number>) => `${e.accuracy} % de précision dans les positions calmes.`, time: (e: Record<string, number>) => `Il te reste en moyenne ${e.clockLeft} % de ton temps en fin de partie.`, endgame: (e: Record<string, number>) => `${e.accuracy} % de précision en finale${e.edges ? `, ${e.converted} % des avantages convertis` : ''}.`,
    } as Record<string, (e: Record<string, number>) => string>,
    games: (v: number) => `${v} partie${v > 1 ? 's' : ''} analysée${v > 1 ? 's' : ''}`, confidence: { none: 'Données insuffisantes', low: 'Confiance faible', medium: 'Confiance moyenne', high: 'Confiance élevée' }, missing: 'Pas encore assez d’observations', need: (v: number) => `Encore ${v} partie${v > 1 ? 's' : ''} analysée${v > 1 ? 's' : ''} avant un premier profil.`, needHint: 'Termine une partie, puis lance son analyse. Chaque partie analysée compte.', strengths: 'Points forts', weaknesses: 'À renforcer', evolution: 'Évolution', evolutionHint: 'Précision par partie analysée', periods: { all: 'Tout', '90': '90 jours', '30': '30 jours' }, categories: 'Par cadence', openings: 'Ouvertures adaptées', exercises: 'Exercices conseillés', analyse: 'Analyser mes parties', analysing: (d: number, t: number) => `Analyse ${d} sur ${t}`, pending: (v: number) => `${v} partie${v > 1 ? 's' : ''} à analyser`,
  },
  coach: {
    title: 'À travailler', seen: (v: number, g: number) => `${v} fois sur ${g} parties`, train: 'S’entraîner', level: 'Vocabulaire du coach', levels: { simple: 'Débutant', standard: 'Confirmé' },
    weakness: { mate: 'Menaces de mat non vues', hanging: 'Pièces laissées en prise', fork: 'Fourchettes', pin: 'Clouages', missed: 'Gains de matériel manqués', promotion: 'Pions passés', king: 'Abri du roi', development: 'Développement', endgame: 'Précision en finale', time: 'Coups joués dans l’urgence' } as Record<string, string>,
  },
};
