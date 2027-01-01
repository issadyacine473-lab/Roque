/** Text is [French, English]. Every position and accepted move is checked by `test/content.test.ts`. */
export type Text = readonly [string, string];
export interface Step {
  fen: string;
  text: Text;
  /** Moves that complete the step, in UCI. Absent on a step that only explains. */
  play?: string[];
  after?: Text;
  /** Squares ("e4") or arrows ("e2e4") drawn on the board. */
  marks?: string[];
}
export interface Lesson { id: string; branch: 'base' | 'tactics' | 'strategy'; title: Text; /** Rules are taught by instruction, not by the best move. */ rule?: true; steps: Step[] }

export const LESSONS: Lesson[] = [
  {
    id: 'lines', branch: 'base', rule: true, title: ['Tour, fou, dame', 'Rook, bishop, queen'],
    steps: [
      { fen: '7k/8/8/3p4/8/8/8/K2R4 w - - 0 1', text: ['La tour se déplace en ligne droite, aussi loin que la voie est libre. Prenez le pion.', 'The rook moves in a straight line, as far as the way is clear. Take the pawn.'], play: ['d1d5'], after: ['Pour prendre, une pièce va sur la case de la pièce adverse et la remplace.', 'To capture, a piece moves onto the enemy piece’s square and replaces it.'] },
      { fen: 'k7/8/6p1/8/8/3B4/8/K7 w - - 0 1', text: ['Le fou se déplace en diagonale. Il reste toute la partie sur la même couleur de cases. Prenez le pion.', 'The bishop moves diagonally. It stays on one colour of squares all game long. Take the pawn.'], play: ['d3g6'], after: ['Chaque camp a un fou de cases claires et un fou de cases sombres.', 'Each side has a light-squared bishop and a dark-squared one.'] },
      { fen: 'k7/8/8/7p/8/8/8/K2Q4 w - - 0 1', text: ['La dame réunit la tour et le fou. C’est la pièce la plus forte. Prenez le pion.', 'The queen combines rook and bishop. It is the strongest piece. Take the pawn.'], play: ['d1h5'] },
    ],
  },
  {
    id: 'knight-king', branch: 'base', rule: true, title: ['Cavalier et roi', 'Knight and king'],
    steps: [
      { fen: '7k/8/8/4p3/8/5N2/8/K7 w - - 0 1', text: ['Le cavalier va deux cases dans une direction, puis une sur le côté. Prenez le pion.', 'The knight goes two squares one way, then one to the side. Take the pawn.'], play: ['f3e5'], after: ['Il change de couleur de case à chaque coup.', 'It changes square colour on every move.'] },
      { fen: '7k/8/8/8/8/8/PPP5/1N5K w - - 0 1', text: ['C’est la seule pièce qui saute par-dessus les autres. Sortez-le.', 'It is the only piece that jumps over others. Bring it out.'], play: ['b1a3', 'b1c3', 'b1d2'] },
      { fen: '7k/8/8/8/3p4/4K3/8/8 w - - 0 1', text: ['Le roi avance d’une case, dans toutes les directions. Il ne peut jamais aller sur une case attaquée. Prenez le pion.', 'The king moves one square in any direction. It may never step onto an attacked square. Take the pawn.'], play: ['e3d4'] },
    ],
  },
  {
    id: 'pawn', branch: 'base', rule: true, title: ['Le pion', 'The pawn'],
    steps: [
      { fen: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', text: ['Le pion avance d’une case. Depuis sa case de départ, il peut avancer de deux.', 'The pawn moves forward one square. From its starting square it may move two.'], play: ['e2e4', 'e2e3'], after: ['Il ne recule jamais.', 'It never moves back.'] },
      { fen: '4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', text: ['Il prend en diagonale, vers l’avant. Prenez.', 'It captures diagonally, forward. Take.'], play: ['e4d5'] },
      { fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', text: ['Le pion noir vient d’avancer de deux cases et s’est arrêté à côté du vôtre. Vous pouvez le prendre comme s’il n’en avait fait qu’une : c’est la prise en passant.', 'The black pawn has just moved two squares and stopped beside yours. You may take it as if it had moved only one: this is en passant.'], play: ['e5d6'], after: ['Ce droit n’existe qu’au coup suivant. Après, il est perdu.', 'The right lasts one move only. After that it is gone.'] },
      { fen: '8/P5k1/8/8/8/8/8/4K3 w - - 0 1', text: ['Arrivé au bout, le pion devient la pièce de votre choix. Faites-en une dame.', 'When it reaches the far side, the pawn becomes the piece of your choice. Make it a queen.'], play: ['a7a8q'] },
    ],
  },
  {
    id: 'check', branch: 'base', rule: true, title: ['Échec, mat et pat', 'Check, mate and stalemate'],
    steps: [
      { fen: '4k3/8/8/8/8/4r3/3P4/4K3 w - - 0 1', text: ['Votre roi est attaqué : il est en échec, et vous devez y répondre. Première façon, prendre la pièce qui attaque.', 'Your king is attacked: it is in check, and you must answer. First way, take the attacker.'], play: ['d2e3'], marks: ['e3e1'] },
      { fen: '4r1k1/8/8/8/8/8/3B4/4K3 w - - 0 1', text: ['Deuxième façon, placer une pièce entre les deux.', 'Second way, place a piece in between.'], play: ['d2e3'], after: ['La troisième est de déplacer le roi sur une case sûre.', 'The third is to move the king to a safe square.'], marks: ['e8e1'] },
      { fen: '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', text: ['S’il n’existe aucune parade, c’est échec et mat : la partie est gagnée. Trouvez le mat.', 'If there is no answer, it is checkmate and the game is won. Find the mate.'], play: ['a1a8'] },
      { fen: '7k/5Q2/8/8/8/8/8/K7 b - - 0 1', text: ['Ici les Noirs ne sont pas en échec, mais n’ont aucun coup légal : c’est le pat. La partie est nulle, même avec une dame de plus.', 'Here Black is not in check but has no legal move: stalemate. The game is a draw, even a queen up.'], marks: ['g8', 'g7', 'h7'] },
      { fen: '7k/8/5KQ1/8/8/8/8/8 w - - 0 1', text: ['Matez, sans pater.', 'Give mate, not stalemate.'], play: ['g6g7'] },
    ],
  },
  {
    id: 'castling', branch: 'base', rule: true, title: ['Le roque', 'Castling'],
    steps: [
      { fen: '4k3/8/8/8/8/8/8/4K2R w K - 0 1', text: ['Le roque met le roi à l’abri et sort la tour, en un seul coup. Déplacez le roi de deux cases vers la tour.', 'Castling shelters the king and brings out the rook in a single move. Move the king two squares towards the rook.'], play: ['e1g1'] },
      { fen: '4k3/8/8/8/8/8/8/R3K3 w Q - 0 1', text: ['Le grand roque se fait de l’autre côté, de la même manière.', 'Queenside castling works the same way on the other side.'], play: ['e1c1'] },
      { fen: '4k3/8/8/2b5/8/8/8/4K2R w K - 0 1', text: ['Roquer est interdit si le roi ou la tour a déjà bougé, si une pièce les sépare, ou si le roi est en échec, traverse une case attaquée ou y arrive. Ici, le fou contrôle la case d’arrivée.', 'You may not castle if king or rook has moved, if a piece stands between them, or if the king is in check, crosses an attacked square or lands on one. Here the bishop controls the landing square.'], marks: ['c5g1', 'g1'] },
    ],
  },
  {
    id: 'draws', branch: 'base', title: ['Les nulles', 'Draws'],
    steps: [
      { fen: '8/8/4k3/8/8/3KB3/8/8 w - - 0 1', text: ['Une partie est nulle par pat, par accord, ou quand il ne reste plus de quoi mater, comme ici.', 'A game is drawn by stalemate, by agreement, or when neither side has enough left to give mate, as here.'] },
      { fen: '6k1/6p1/8/7Q/8/8/rq4PP/6K1 w - - 0 1', text: ['Elle l’est aussi quand la même position revient trois fois, ou après cinquante coups sans prise ni poussée de pion. Les Noirs ont une tour de plus et menacent mat. Donnez un échec que vous pourrez répéter.', 'It is also drawn when the same position occurs three times, or after fifty moves without a capture or pawn move. Black is a rook up and threatens mate. Give a check you can repeat.'], play: ['h5e8'], after: ['Le roi va en h7, la dame revient en h5, et ainsi de suite : c’est l’échec perpétuel.', 'The king goes to h7, the queen returns to h5, and so on: perpetual check.'] },
    ],
  },
  {
    id: 'values', branch: 'base', title: ['La valeur des pièces', 'What pieces are worth'],
    steps: [
      { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', text: ['En comptant en pions : un cavalier ou un fou valent 3, une tour 5, une dame 9. Ce sont des repères pour décider d’un échange, pas des règles.', 'Counting in pawns: a knight or bishop is worth 3, a rook 5, a queen 9. These are guides for judging trades, not laws.'] },
      { fen: '6k1/1p3ppp/2n5/3n4/8/8/5PPP/2RR2K1 w - - 0 1', text: ['Deux cavaliers sont attaqués. L’un est défendu, l’autre non. Prenez le bon.', 'Two knights are attacked. One is defended, the other is not. Take the right one.'], play: ['d1d5'], after: ['En c6, le pion b7 aurait repris : une tour contre un cavalier.', 'On c6 the b7 pawn would have recaptured: a rook for a knight.'] },
    ],
  },
  {
    id: 'principles', branch: 'base', title: ['Bien commencer', 'Starting well'],
    steps: [
      { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', text: ['Le centre donne de l’espace et ouvre le chemin aux pièces. Avancez un pion central de deux cases.', 'The centre gives space and opens paths for the pieces. Push a central pawn two squares.'], play: ['e2e4', 'd2d4'], marks: ['d4', 'e4', 'd5', 'e5'] },
      { fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', text: ['Sortez vos pièces, de préférence en menaçant quelque chose. Développez un cavalier en attaquant le pion e5.', 'Bring out your pieces, preferably with a threat. Develop a knight while attacking the e5 pawn.'], play: ['g1f3'] },
      { fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', text: ['Au tour d’un fou, vers une case active.', 'Now a bishop, to an active square.'], play: ['f1c4', 'f1b5'] },
      { fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', text: ['Le passage est libre. Mettez votre roi à l’abri.', 'The way is clear. Bring your king to safety.'], play: ['e1g1'], after: ['Centre, développement, roi : ces trois priorités suffisent pour la plupart des débuts de partie.', 'Centre, development, king: these three priorities are enough for most openings.'] },
    ],
  },
  {
    id: 'early-queen', branch: 'base', title: ['Parer le mat du berger', 'Stopping the scholar’s mate'],
    steps: [
      { fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', text: ['La dame et le fou visent f7, que seul le roi défend. La menace est mat. Parez-la.', 'Queen and bishop aim at f7, which only the king defends. The threat is mate. Stop it.'], play: ['g7g6', 'd8e7', 'd8f6'], marks: ['h5f7', 'c4f7'] },
      { fen: 'r1bqkbnr/pppp1p1p/2n3p1/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 1 4', text: ['La dame revise f7. Parez encore, en développant une pièce.', 'The queen eyes f7 again. Stop it once more, developing a piece.'], play: ['g8f6'], after: ['Les Blancs ont joué trois coups de dame et de fou ; vos cavaliers sont déjà sortis. Une dame sortie trop tôt fait gagner du temps à l’adversaire.', 'White has spent moves on queen and bishop; your knights are already out. A queen brought out early gives the opponent time.'] },
    ],
  },
  {
    id: 'fork', branch: 'tactics', title: ['La fourchette', 'The fork'],
    steps: [
      { fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', text: ['Une pièce qui en attaque deux à la fois gagne souvent l’une d’elles. Trouvez l’échec qui attaque aussi la tour.', 'A piece that attacks two at once often wins one of them. Find the check that also attacks the rook.'], play: ['d5c7'] },
      { fen: '4k3/8/8/2n1r3/8/8/3P4/6K1 w - - 0 1', text: ['Un simple pion peut le faire.', 'A mere pawn can do it.'], play: ['d2d4'] },
      { fen: '2q3k1/5p1p/6p1/3N4/8/8/5PPP/6K1 w - - 0 1', text: ['Cherchez d’abord les échecs. L’un d’eux gagne la dame.', 'Look at the checks first. One of them wins the queen.'], play: ['d5e7'] },
    ],
  },
  {
    id: 'pin', branch: 'tactics', title: ['Le clouage', 'The pin'],
    steps: [
      { fen: '4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', text: ['Une pièce clouée ne peut pas bouger sans exposer ce qui se trouve derrière elle. Clouez le cavalier sur son roi.', 'A pinned piece cannot move without exposing what stands behind it. Pin the knight to its king.'], play: ['f1b5'], marks: ['c6', 'e8'] },
      { fen: '4k3/1p6/2n5/1B6/3P4/8/8/4K3 w - - 0 1', text: ['Le cavalier ne peut pas bouger. Attaquez-le une fois de plus.', 'The knight cannot move. Attack it once more.'], play: ['d4d5'], after: ['C’est la façon d’exploiter un clouage : ajouter un attaquant, de préférence un pion.', 'This is how a pin is used: add an attacker, preferably a pawn.'] },
    ],
  },
  {
    id: 'skewer', branch: 'tactics', title: ['Enfilade et découverte', 'Skewer and discovery'],
    steps: [
      { fen: '4q3/8/8/4k3/8/8/8/R5K1 w - - 0 1', text: ['L’enfilade est un clouage inversé : la pièce la plus précieuse est devant, et doit s’écarter. Gagnez la dame.', 'A skewer is a pin in reverse: the more valuable piece stands in front and must step aside. Win the queen.'], play: ['a1e1'] },
      { fen: '4k3/8/8/1q6/4N3/8/8/4R1K1 w - - 0 1', text: ['Votre cavalier masque la tour. En partant, il donne échec sans rien faire, et peut attaquer autre chose au passage.', 'Your knight masks the rook. By leaving, it gives check for free, and can attack something else on the way.'], play: ['e4c3', 'e4d6'] },
    ],
  },
  {
    id: 'back-rank', branch: 'tactics', title: ['La dernière rangée', 'The back rank'],
    steps: [
      { fen: '3r2k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', text: ['Derrière ses pions, le roi manque d’air. Une tour sur la dernière rangée suffit.', 'Behind its pawns, the king has no air. One rook on the back rank is enough.'], play: ['d1d8'] },
      { fen: '3rr1k1/5ppp/8/8/8/8/4QPPP/4R1K1 w - - 0 1', text: ['La rangée est défendue deux fois, et vous attaquez deux fois. Comptez, puis forcez.', 'The rank is defended twice and you attack twice. Count, then force it.'], play: ['e2e8'], after: ['La tour reprend, la vôtre reprend, et c’est mat. Chez vous, pensez à avancer h3 ou g3 quand la position est calme.', 'The rook recaptures, yours recaptures, and it is mate. On your side, play h3 or g3 when things are quiet.'] },
    ],
  },
  {
    id: 'open-file', branch: 'strategy', title: ['Les colonnes ouvertes', 'Open files'],
    steps: [
      { fen: 'r4rk1/pp3ppp/2p5/8/8/2P5/PP3PPP/R4RK1 w - - 0 1', text: ['Une tour ne vaut que par la colonne qu’elle contrôle. Deux colonnes n’ont plus de pions. Occupez-en une.', 'A rook is only as good as the file it controls. Two files have no pawns left. Occupy one.'], play: ['a1d1', 'f1d1', 'f1e1', 'a1e1'], marks: ['d1d8', 'e1e8'] },
    ],
  },
  {
    id: 'outpost', branch: 'strategy', title: ['L’avant-poste', 'The outpost'],
    steps: [
      { fen: 'r4rk1/pp3pp1/3p3p/2p1p3/4P3/2NP4/PPP2PPP/R4RK1 w - - 0 1', text: ['Plus aucun pion noir ne peut contrôler d5. Un cavalier y serait inexpugnable. Installez-le.', 'No black pawn can control d5 any more. A knight there cannot be driven away. Put it there.'], play: ['c3d5'], marks: ['d5'] },
    ],
  },
  {
    id: 'simplify', branch: 'strategy', title: ['Simplifier quand on mène', 'Trade when ahead'],
    steps: [
      { fen: '2rq2k1/5pp1/7p/8/8/5N1P/3Q1PP1/2R3K1 w - - 0 1', text: ['Vous avez un cavalier de plus. Moins il reste de pièces, plus il compte. Échangez.', 'You are a knight up. The fewer pieces remain, the more it counts. Trade.'], play: ['d2d8', 'c1c8'], after: ['Échangez les pièces plutôt que les pions : il en faut pour gagner la finale.', 'Trade pieces rather than pawns: you need pawns to win the endgame.'] },
    ],
  },
  {
    id: 'breakthrough', branch: 'strategy', title: ['La percée', 'The breakthrough'],
    steps: [
      { fen: '7k/ppp5/8/PPP5/8/8/8/7K w - - 0 1', text: ['Trois pions contre trois, les rois sont loin. Un seul coup crée un pion passé.', 'Three pawns against three, the kings far away. One move creates a passed pawn.'], play: ['b5b6'] },
      { fen: '7k/1pp5/1p6/P1P5/8/8/8/7K w - - 0 2', text: ['Le pion a a repris. Donnez-en un autre.', 'The a-pawn recaptured. Give up another.'], play: ['c5c6'] },
      { fen: '7k/2p5/1pp5/P7/8/8/8/7K w - - 0 3', text: ['La voie est libre.', 'The way is clear.'], play: ['a5a6'], after: ['Si les Noirs avaient repris avec le pion c, la poussée symétrique gagnait de la même façon.', 'Had Black taken with the c-pawn, the mirror push would have won the same way.'] },
    ],
  },
];
