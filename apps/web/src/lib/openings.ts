import type { Locale } from '@/i18n/config';

export interface Opening { eco: string; name: string; moves: string[] }
interface Book { list: Opening[]; byLine: Map<string, Opening>; prefixes: Set<string> }

let book: Promise<Book> | null = null;
/** Opening names (CC0, lichess-org/chess-openings), fetched on first use. */
export function openingBook(): Promise<Book> {
  return (book ??= fetch('/data/openings.json').then(async (r) => {
    if (!r.ok) throw new Error('openings');
    const list = ((await r.json()) as [string, string, string][]).map(([eco, name, line]) => ({ eco, name, moves: line.split(' ') }));
    const prefixes = new Set<string>();
    for (const { moves } of list) for (let i = 1; i <= moves.length; i++) prefixes.add(moves.slice(0, i).join(' '));
    return { list, byLine: new Map(list.map((o) => [o.moves.join(' '), o])), prefixes };
  }).catch((error: unknown) => { book = null; throw error; }));
}

/** The most specific named line a game went through, and how many plies stayed in the book. */
export function identify(data: Book, moves: readonly string[]): { opening: Opening | null; ply: number } {
  let opening: Opening | null = null;
  let ply = 0;
  for (let i = 1; i <= moves.length; i++) {
    const line = moves.slice(0, i).join(' ');
    if (!data.prefixes.has(line)) break;
    ply = i;
    opening = data.byLine.get(line) ?? opening;
  }
  return { opening, ply };
}

const FR: Record<string, string> = {
  'Alekhine Defense': 'Défense Alekhine', 'Benko Gambit': 'Gambit Benko', 'Benoni Defense': 'Défense Benoni', 'Bird Opening': 'Ouverture Bird', "Bishop's Opening": 'Partie du fou', 'Blackmar-Diemer Gambit': 'Gambit Blackmar-Diemer', 'Bogo-Indian Defense': 'Défense bogo-indienne', 'Caro-Kann Defense': 'Défense Caro-Kann', 'Catalan Opening': 'Partie catalane', 'Dutch Defense': 'Défense hollandaise', 'English Opening': 'Partie anglaise', 'Evans Gambit': 'Gambit Evans', 'Four Knights Game': 'Partie des quatre cavaliers', 'French Defense': 'Défense française', 'Grünfeld Defense': 'Défense Grünfeld', 'Horwitz Defense': 'Défense Horwitz', 'Hungarian Opening': 'Ouverture hongroise', 'Indian Defense': 'Défense indienne', 'Italian Game': 'Partie italienne', "King's Gambit": 'Gambit du roi', "King's Gambit Accepted": 'Gambit du roi accepté', "King's Gambit Declined": 'Gambit du roi refusé', "King's Indian Attack": 'Attaque est-indienne', "King's Indian Defense": 'Défense est-indienne', "King's Knight Opening": 'Ouverture du cavalier roi', "King's Pawn Game": 'Partie du pion roi', 'London System': 'Système de Londres', 'Modern Defense': 'Défense moderne', 'Nimzo-Indian Defense': 'Défense nimzo-indienne', 'Nimzo-Larsen Attack': 'Attaque Nimzo-Larsen', 'Nimzowitsch Defense': 'Défense Nimzowitsch', 'Old Indian Defense': 'Défense vieille-indienne', "Owen Defense": 'Défense Owen', "Petrov's Defense": 'Défense russe', 'Philidor Defense': 'Défense Philidor', 'Pirc Defense': 'Défense Pirc', 'Polish Opening': 'Ouverture polonaise', 'Ponziani Opening': 'Ouverture Ponziani', "Queen's Gambit": 'Gambit de la dame', "Queen's Gambit Accepted": 'Gambit de la dame accepté', "Queen's Gambit Declined": 'Gambit de la dame refusé', "Queen's Indian Defense": 'Défense ouest-indienne', "Queen's Pawn Game": 'Partie du pion dame', 'Réti Opening': 'Ouverture Réti', 'Ruy Lopez': 'Partie espagnole', 'Scandinavian Defense': 'Défense scandinave', 'Scotch Game': 'Partie écossaise', 'Semi-Slav Defense': 'Défense semi-slave', 'Sicilian Defense': 'Défense sicilienne', 'Slav Defense': 'Défense slave', 'Tarrasch Defense': 'Défense Tarrasch', 'Three Knights Opening': 'Partie des trois cavaliers', 'Trompowsky Attack': 'Attaque Trompowsky', 'Vienna Game': 'Partie viennoise', 'Van Geet Opening': 'Ouverture Van Geet', "Van't Kruijs Opening": "Ouverture Van't Kruijs", 'Zukertort Opening': 'Ouverture Zukertort', 'Grob Opening': 'Ouverture Grob', 'Center Game': 'Partie du centre', 'Danish Gambit': 'Gambit danois', 'Englund Gambit': 'Gambit Englund', 'Latvian Gambit': 'Gambit letton', 'Elephant Gambit': 'Gambit éléphant', 'Saragossa Opening': 'Ouverture Saragosse', 'Mieses Opening': 'Ouverture Mieses', 'Torre Attack': 'Attaque Torre', 'Semi-Tarrasch Defense': 'Défense semi-Tarrasch', "Rat Defense": 'Défense Rat', 'Ware Opening': 'Ouverture Ware', 'Neo-Grünfeld Defense': 'Défense néo-Grünfeld',
};
/** The kind of line, which French puts first. "Accepted" and the like follow it. */
const KINDS: [string, string][] = [['Countergambit', 'contre-gambit'], ['Gambit', 'gambit'], ['Counterattack', 'contre-attaque'], ['Attack', 'attaque'], ['Defense', 'défense'], ['Variation', 'variante'], ['Opening', 'ouverture'], ['Formation', 'formation'], ['System', 'système'], ['Game', 'partie'], ['Line', 'ligne'], ['Trap', 'piège']];
const ENDS: Record<string, string> = { Accepted: 'accepté', Declined: 'refusé', Deferred: 'différé' };
const WORDS: Record<string, string> = { Classical: 'classique', Modern: 'moderne', Main: 'principale', Exchange: 'd’échange', Advance: 'd’avance', Closed: 'fermée', Open: 'ouverte', Italian: 'italienne', French: 'française', English: 'anglaise', Dutch: 'hollandaise', Symmetrical: 'symétrique', Normal: 'normale', Orthodox: 'orthodoxe', Traditional: 'traditionnelle', Scotch: 'écossaise', Berlin: 'berlinoise', Dragon: 'du dragon', Accelerated: 'accélérée', "Queen's Knight": 'du cavalier dame', "King's Knight": 'du cavalier roi', "King's Pawn": 'du pion roi', "Queen's Pawn": 'du pion dame', 'Four Knights': 'des quatre cavaliers', 'Three Knights': 'des trois cavaliers', 'Two Knights': 'des deux cavaliers' };
const flip = (part: string, first: boolean): string => {
  const end = Object.keys(ENDS).find((e) => part.endsWith(` ${e}`)), bare = end ? part.slice(0, -end.length - 1) : part;
  const kind = KINDS.find(([en]) => bare.endsWith(` ${en}`));
  if (!kind) return WORDS[part] && !first ? WORDS[part]! : part;
  const who = bare.slice(0, -kind[0].length - 1), word = WORDS[who];
  // The adjectives above are feminine; masculine kinds keep the name as it is.
  const text = `${kind[1]} ${word && (word.startsWith('d') || !/^(contre-)?gambit|^système|^piège/.test(kind[1])) ? word : who}${end ? ` ${ENDS[end]}` : ''}`;
  return first ? text[0]!.toUpperCase() + text.slice(1) : text;
};
/** Families have settled names in French; people's names stay as they are. */
export function openingName(name: string, locale: Locale): string {
  if (locale !== 'fr') return name;
  const [family, ...rest] = name.split(/: |, /);
  return [FR[family!] ?? flip(family!, true), ...rest.map((part) => (part.startsWith('with ') ? `avec ${part.slice(5)}` : flip(part, false)))].join(', ');
}
