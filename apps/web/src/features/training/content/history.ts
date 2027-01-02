import type { Text } from './lessons';

export interface Moment { ply: number; san: string; note: Text }
export interface Classic { id: string; white: string; black: string; year: number; place: Text; title: Text; story: Text; side: 'w' | 'b'; result: '1-0' | '0-1'; moves: string; moments: Moment[] }

/** Move records are checked for legality, and each moment against the move list, in `test/content.test.ts`. */
export const CLASSICS: Classic[] = [
  {
    id: 'opera', white: 'Paul Morphy', black: 'Duc de Brunswick, comte Isouard', year: 1858, place: ['Paris', 'Paris'], side: 'w', result: '1-0', title: ['La partie de l’Opéra', 'The Opera Game'],
    story: ['Morphy a vingt et un ans et joue dans une loge, pendant la représentation, contre deux amateurs qui se consultent. Chacun de ses coups développe une pièce ou ouvre une ligne.', 'Morphy is twenty-one and plays in a box during the performance, against two amateurs in consultation. Each of his moves develops a piece or opens a line.'],
    moves: 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#',
    moments: [
      { ply: 13, san: 'Qb3', note: ['Une menace double : la dame vise f7 et b7.', 'A double threat: the queen eyes f7 and b7.'] },
      { ply: 19, san: 'Nxb5', note: ['Le cavalier est donné pour deux pions et toutes les lignes vers le roi.', 'The knight is given for two pawns and every line to the king.'] },
      { ply: 23, san: 'O-O-O', note: ['La tour rejoint l’attaque et cloue le cavalier en même temps que le roi se met à l’abri.', 'The rook joins the attack on the pinned knight while the king reaches safety.'] },
      { ply: 25, san: 'Rxd7', note: ['Le défenseur disparaît, l’autre tour prend la relève.', 'The defender goes, and the other rook takes over.'] },
      { ply: 31, san: 'Qb8+', note: ['La dame attire le dernier défenseur.', 'The queen lures away the last defender.'] },
      { ply: 33, san: 'Rd8#', note: ['Mat avec une tour et un fou, toutes les autres pièces données.', 'Mate with rook and bishop, everything else given away.'] },
    ],
  },
  {
    id: 'immortal', white: 'Adolf Anderssen', black: 'Lionel Kieseritzky', year: 1851, place: ['Londres', 'London'], side: 'w', result: '1-0', title: ['L’Immortelle', 'The Immortal Game'],
    story: ['Une partie amicale, jouée en marge du premier tournoi international. Anderssen y donne un fou, ses deux tours, puis sa dame.', 'A friendly game played alongside the first international tournament. Anderssen gives up a bishop, both rooks, then his queen.'],
    moves: 'e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1+ Ke2 Na6 Nxg7+ Kd8 Qf6+ Nxf6 Be7#',
    moments: [
      { ply: 21, san: 'Rg1', note: ['Le fou reste en prise : enfermer la dame vaut davantage.', 'The bishop is left hanging: trapping the queen matters more.'] },
      { ply: 33, san: 'Nd5', note: ['Les pièces convergent vers le roi pendant que la dame noire va se servir.', 'The pieces converge on the king while the black queen goes shopping.'] },
      { ply: 35, san: 'Bd6', note: ['Le coup célèbre. Le fou barre la fuite et laisse les deux tours en prise.', 'The famous move. The bishop cuts off the king and leaves both rooks hanging.'] },
      { ply: 37, san: 'e5', note: ['La dame noire ne reviendra plus défendre g7.', 'The black queen can no longer come back to guard g7.'] },
      { ply: 43, san: 'Qf6+', note: ['Le dernier défenseur de e7 est forcé de prendre.', 'The last defender of e7 is forced to capture.'] },
      { ply: 45, san: 'Be7#', note: ['Trois pièces mineures matent contre une armée presque complète.', 'Three minor pieces give mate against a nearly full army.'] },
    ],
  },
  {
    id: 'evergreen', white: 'Adolf Anderssen', black: 'Jean Dufresne', year: 1852, place: ['Berlin', 'Berlin'], side: 'w', result: '1-0', title: ['La Toujours Jeune', 'The Evergreen Game'],
    story: ['Un gambit Evans joué contre un élève et ami. Le surnom vient de Wilhelm Steinitz, premier champion du monde.', 'An Evans Gambit against a friend and pupil. The nickname comes from Wilhelm Steinitz, the first world champion.'],
    moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O d3 Qb3 Qf6 e5 Qg6 Re1 Nge7 Ba3 b5 Qxb5 Rb8 Qa4 Bb6 Nbd2 Bb7 Ne4 Qf5 Bxd3 Qh5 Nf6+ gxf6 exf6 Rg8 Rad1 Qxf3 Rxe7+ Nxe7 Qxd7+ Kxd7 Bf5+ Ke8 Bd7+ Kf8 Bxe7#',
    moments: [
      { ply: 33, san: 'Nf6+', note: ['Le sacrifice ouvre la colonne e, où le roi est resté.', 'The sacrifice opens the e-file, where the king still stands.'] },
      { ply: 37, san: 'Rad1', note: ['Un coup tranquille au milieu de la tempête, qui laisse le cavalier en prise.', 'A quiet move in the storm, leaving the knight hanging.'] },
      { ply: 39, san: 'Rxe7+', note: ['Les Noirs menacent mat : il faut aller plus vite qu’eux.', 'Black threatens mate: White has to be faster.'] },
      { ply: 41, san: 'Qxd7+', note: ['La dame attire le roi sur une case où un double échec l’attend.', 'The queen drags the king onto a square where a double check awaits.'] },
      { ply: 43, san: 'Bf5+', note: ['Double échec : le roi doit bouger.', 'Double check: the king must move.'] },
      { ply: 47, san: 'Bxe7#', note: ['Mat, alors que les Noirs matent au coup suivant.', 'Mate, one move before Black gives it.'] },
    ],
  },
  {
    id: 'bauer', white: 'Emanuel Lasker', black: 'Johann Bauer', year: 1889, place: ['Amsterdam', 'Amsterdam'], side: 'w', result: '1-0', title: ['Le double sacrifice de fous', 'The double bishop sacrifice'],
    story: ['Lasker a vingt ans. Cinq ans plus tard, il sera champion du monde. L’idée de cette partie a depuis été rejouée de nombreuses fois.', 'Lasker is twenty. Five years later he will be world champion. The idea of this game has been used many times since.'],
    moves: 'f4 d5 e3 Nf6 b3 e6 Bb2 Be7 Bd3 b6 Nf3 Bb7 Nc3 Nbd7 O-O O-O Ne2 c5 Ng3 Qc7 Ne5 Nxe5 Bxe5 Qc6 Qe2 a6 Nh5 Nxh5 Bxh7+ Kxh7 Qxh5+ Kg8 Bxg7 Kxg7 Qg4+ Kh7 Rf3 e5 Rh3+ Qh6 Rxh6+ Kxh6 Qd7 Bf6 Qxb7 Kg7 Rf1 Rab8 Qd7 Rfd8 Qg4+ Kf8 fxe5 Bg7 e6 Rb7 Qg6 f6 Rxf6+ Bxf6 Qxf6+ Ke8 Qh8+ Ke7 Qg7+ Kxe6 Qxb7 Rd6 Qxa6 d4 exd4 cxd4 h4 d3 Qxd3',
    moments: [
      { ply: 29, san: 'Bxh7+', note: ['Le premier fou emporte un pion du roque.', 'The first bishop takes a pawn from the castle.'] },
      { ply: 33, san: 'Bxg7', note: ['Le second emporte l’autre. Il ne reste rien devant le roi.', 'The second takes the other. Nothing is left in front of the king.'] },
      { ply: 37, san: 'Rf3', note: ['La tour monte, et la menace est mat.', 'The rook lifts, and the threat is mate.'] },
      { ply: 43, san: 'Qd7', note: ['Le point de la combinaison : les deux fous noirs sont attaqués.', 'The point of it all: both black bishops are attacked.'] },
    ],
  },
  {
    id: 'rubinstein', white: 'Georg Rotlewi', black: 'Akiba Rubinstein', year: 1907, place: ['Łódź', 'Łódź'], side: 'b', result: '0-1', title: ['Les pièces de Rubinstein', 'Rubinstein’s pieces'],
    story: ['Une position symétrique, où Rubinstein a gagné deux temps sur son adversaire. Ils suffisent pour l’une des combinaisons les plus connues jouées avec les Noirs.', 'A symmetrical position in which Rubinstein has gained two tempi. They are enough for one of the best-known combinations played with Black.'],
    moves: 'd4 d5 Nf3 e6 e3 c5 c4 Nc6 Nc3 Nf6 dxc5 Bxc5 a3 a6 b4 Bd6 Bb2 O-O Qd2 Qe7 Bd3 dxc4 Bxc4 b5 Bd3 Rd8 Qe2 Bb7 O-O Ne5 Nxe5 Bxe5 f4 Bc7 e4 Rac8 e5 Bb6+ Kh1 Ng4 Be4 Qh4 g3 Rxc3 gxh4 Rd2 Qxd2 Bxe4+ Qg2 Rh3',
    moments: [
      { ply: 40, san: 'Ng4', note: ['Le cavalier entre en jeu. Le prendre ouvre la ligne vers h2.', 'The knight enters. Taking it opens the line to h2.'] },
      { ply: 42, san: 'Qh4', note: ['La menace est mat en h2, et g3 affaiblit la grande diagonale.', 'Mate on h2 is threatened, and g3 weakens the long diagonal.'] },
      { ply: 44, san: 'Rxc3', note: ['La dame est en prise ; Rubinstein élimine un défenseur de e4.', 'The queen hangs; Rubinstein removes a defender of e4.'] },
      { ply: 46, san: 'Rd2', note: ['La deuxième tour détourne la dame blanche du fou.', 'The second rook pulls the white queen away from the bishop.'] },
      { ply: 50, san: 'Rh3', note: ['Le mat en h2 ne peut plus être paré.', 'Mate on h2 can no longer be stopped.'] },
    ],
  },
  {
    id: 'king-walk', white: 'Edward Lasker', black: 'George Thomas', year: 1912, place: ['Londres', 'London'], side: 'w', result: '1-0', title: ['La marche du roi', 'The king walk'],
    story: ['Une partie rapide et amicale. Après le sacrifice de dame, le roi noir est conduit d’un bout à l’autre de l’échiquier.', 'A quick friendly game. After the queen sacrifice, the black king is led from one end of the board to the other.'],
    moves: 'd4 e6 Nf3 f5 Nc3 Nf6 Bg5 Be7 Bxf6 Bxf6 e4 fxe4 Nxe4 b6 Ne5 O-O Bd3 Bb7 Qh5 Qe7 Qxh7+ Kxh7 Nxf6+ Kh6 Neg4+ Kg5 h4+ Kf4 g3+ Kf3 Be2+ Kg2 Rh2+ Kg1 Kd2#',
    moments: [
      { ply: 21, san: 'Qxh7+', note: ['La dame attire le roi, et le double échec qui suit ne lui laisse qu’une route.', 'The queen draws the king out, and the double check that follows leaves it one road.'] },
      { ply: 23, san: 'Nxf6+', note: ['Double échec, du cavalier et du fou.', 'Double check, from knight and bishop.'] },
      { ply: 25, san: 'Neg4+', note: ['Le second cavalier pousse le roi vers l’avant.', 'The second knight pushes the king forward.'] },
      { ply: 31, san: 'Be2+', note: ['Chaque coup est forcé.', 'Every move is forced.'] },
      { ply: 35, san: 'Kd2#', note: ['Le roi s’écarte, la tour donne mat. Le grand roque aurait maté aussi.', 'The king steps aside and the rook gives mate. Castling would have mated as well.'] },
    ],
  },
  {
    id: 'century', white: 'Donald Byrne', black: 'Bobby Fischer', year: 1956, place: ['New York', 'New York'], side: 'b', result: '0-1', title: ['La partie du siècle', 'The Game of the Century'],
    story: ['Fischer a treize ans. Son adversaire est l’un des meilleurs joueurs américains. Le titre vient du journaliste Hans Kmoch.', 'Fischer is thirteen. His opponent is one of the best American players. The title was coined by the writer Hans Kmoch.'],
    moves: 'Nf3 Nf6 c4 g6 Nc3 Bg7 d4 O-O Bf4 d5 Qb3 dxc4 Qxc4 c6 e4 Nbd7 Rd1 Nb6 Qc5 Bg4 Bg5 Na4 Qa3 Nxc3 bxc3 Nxe4 Bxe7 Qb6 Bc4 Nxc3 Bc5 Rfe8+ Kf1 Be6 Bxb6 Bxc4+ Kg1 Ne2+ Kf1 Nxd4+ Kg1 Ne2+ Kf1 Nc3+ Kg1 axb6 Qb4 Ra4 Qxb6 Nxd1 h3 Rxa2 Kh2 Nxf2 Re1 Rxe1 Qd8+ Bf8 Nxe1 Bd5 Nf3 Ne4 Qb8 b5 h4 h5 Ne5 Kg7 Kg1 Bc5+ Kf1 Ng3+ Ke1 Bb4+ Kd1 Bb3+ Kc1 Ne2+ Kb1 Nc3+ Kc1 Rc2#',
    moments: [
      { ply: 22, san: 'Na4', note: ['Prendre le cavalier laisserait e4, la dame et la colonne e sans défense.', 'Taking the knight would leave e4, the queen and the e-file undefended.'] },
      { ply: 34, san: 'Be6', note: ['La dame est laissée en prise. En échange, toutes les pièces noires entrent en jeu.', 'The queen is left hanging. In return, every black piece joins in.'] },
      { ply: 40, san: 'Nxd4+', note: ['Le cavalier récolte pendant que le roi va et vient.', 'The knight collects while the king steps back and forth.'] },
      { ply: 48, san: 'Ra4', note: ['La tour attaque la dame et défend le cavalier.', 'The rook attacks the queen and covers the knight.'] },
      { ply: 82, san: 'Rc2#', note: ['Les pièces noires matent pendant que la dame blanche regarde de loin.', 'Black’s pieces give mate while the white queen looks on from afar.'] },
    ],
  },
  {
    id: 'topalov', white: 'Garry Kasparov', black: 'Veselin Topalov', year: 1999, place: ['Wijk aan Zee', 'Wijk aan Zee'], side: 'w', result: '1-0', title: ['L’Immortelle de Kasparov', 'Kasparov’s Immortal'],
    story: ['Kasparov est champion du monde. Il sacrifie une tour pour attirer le roi noir à travers tout l’échiquier.', 'Kasparov is world champion. He sacrifices a rook to draw the black king across the whole board.'],
    moves: 'e4 d6 d4 Nf6 Nc3 g6 Be3 Bg7 Qd2 c6 f3 b5 Nge2 Nbd7 Bh6 Bxh6 Qxh6 Bb7 a3 e5 O-O-O Qe7 Kb1 a6 Nc1 O-O-O Nb3 exd4 Rxd4 c5 Rd1 Nb6 g3 Kb8 Na5 Ba8 Bh3 d5 Qf4+ Ka7 Rhe1 d4 Nd5 Nbxd5 exd5 Qd6 Rxd4 cxd4 Re7+ Kb6 Qxd4+ Kxa5 b4+ Ka4 Qc3 Qxd5 Ra7 Bb7 Rxb7 Qc4 Qxf6 Kxa3 Qxa6+ Kxb4 c3+ Kxc3 Qa1+ Kd2 Qb2+ Kd1 Bf1 Rd2 Rd7 Rxd7 Bxc4 bxc4 Qxh8 Rd3 Qa8 c3 Qa4+ Ke1 f4 f5 Kc1 Rd2 Qa7',
    moments: [
      { ply: 47, san: 'Rxd4', note: ['Accepter la tour expose le roi. La refuser était possible, et meilleur.', 'Accepting the rook exposes the king. Declining it was possible, and better.'] },
      { ply: 49, san: 'Re7+', note: ['La deuxième tour est en prise à son tour.', 'The second rook hangs as well.'] },
      { ply: 53, san: 'b4+', note: ['Le roi ne peut qu’avancer.', 'The king can only move forward.'] },
      { ply: 65, san: 'c3+', note: ['Encore un pion pour attirer le roi plus loin.', 'Another pawn to drag the king further.'] },
      { ply: 71, san: 'Bf1', note: ['Le coup tranquille qui décide. Le fou ne peut pas être pris.', 'The quiet move that decides. The bishop cannot be taken.'] },
    ],
  },
];
