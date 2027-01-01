/** Preferences, in percentage points of expected score the player is willing to give up for them. */
export interface Style {
  capture: number;
  check: number;
  sacrifice: number;
  attack: number;
  pawnStorm: number;
  trade: number;
  tradeAhead: number;
  quiet: number;
  solidity: number;
  centre: number;
  endgame: number;
  surprise: number;
}

export type PersonaId = 'arthur' | 'noa' | 'elena' | 'viktor' | 'elias' | 'akira' | 'sofia' | 'architect';

export interface Persona {
  id: PersonaId;
  name: string;
  /** Main search. `lines` candidates are weighed against each other. */
  nodes: number;
  lines: number;
  /** Spread of the choice, in percentage points: 0 always plays the top candidate. */
  temperature: number;
  /** Chance per move of judging the position with a one-ply glance. */
  oversight: number;
  /** Longest mate reliably seen, in moves. */
  mateVision: number;
  style: Partial<Style>;
  /** Opening lines in SAN, tried while the game follows them. */
  openings: { white: string[]; black: string[] };
  /** Share of remaining time spent per move, and how much it varies. */
  tempo: { share: number; spread: number };
}

export const PERSONAS: Record<PersonaId, Persona> = {
  arthur: {
    id: 'arthur', name: 'Arthur', nodes: 400, lines: 10, temperature: 9, oversight: 0.34, mateVision: 1,
    style: { solidity: 4, quiet: 3, trade: 2 },
    openings: { white: ['e4 e5 Nf3 Nc6 Bc4 Bc5 d3', 'd4 d5 Nf3 Nf6 e3'], black: ['e4 e5 Nf3 Nc6', 'd4 d5 c4 e6', 'd4 d5 Nf3 Nf6'] },
    tempo: { share: 0.018, spread: 0.3 },
  },
  noa: {
    id: 'noa', name: 'Noa', nodes: 1500, lines: 10, temperature: 6, oversight: 0.16, mateVision: 2,
    style: { surprise: 7, sacrifice: 4, attack: 2, pawnStorm: 2 },
    openings: { white: ['b3 e5 Bb2 Nc6 e3', 'f4 d5 Nf3', 'Nc3 d5 e4', 'g4 d5 Bg2'], black: ['e4 Nc6 d4 d5', 'e4 d5 exd5 Nf6', 'd4 Nf6 c4 e5', 'd4 f5', 'Nf3 g5'] },
    tempo: { share: 0.02, spread: 0.9 },
  },
  elena: {
    id: 'elena', name: 'Elena', nodes: 6000, lines: 6, temperature: 2.6, oversight: 0.07, mateVision: 3,
    style: { quiet: 3, centre: 3, solidity: 2 },
    openings: { white: ['c4 e5 Nc3 Nf6 g3 d5', 'Nf3 d5 g3 Nf6 Bg2 e6 O-O', 'd4 Nf6 c4 e6 g3 d5 Bg2'], black: ['e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5', 'd4 Nf6 c4 e6 Nf3 b6 g3 Ba6', 'c4 c5 Nf3 Nf6'] },
    tempo: { share: 0.026, spread: 0.35 },
  },
  viktor: {
    id: 'viktor', name: 'Viktor', nodes: 6000, lines: 8, temperature: 3, oversight: 0.07, mateVision: 4,
    style: { attack: 5, sacrifice: 5, check: 2, pawnStorm: 3, quiet: -2, trade: -2 },
    openings: { white: ['e4 e5 f4 exf4 Nf3 g5 h4', 'e4 c5 d4 cxd4 c3 dxc3 Nxc3', 'e4 e5 d4 exd4 c3'], black: ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6', 'd4 f5 g3 Nf6'] },
    tempo: { share: 0.018, spread: 0.5 },
  },
  elias: {
    id: 'elias', name: 'Elias', nodes: 15000, lines: 6, temperature: 1.9, oversight: 0.035, mateVision: 4,
    style: { solidity: 5, trade: 3, quiet: 2, sacrifice: -5, pawnStorm: -2 },
    openings: { white: ['d4 d5 Bf4 Nf6 e3 e6 Nf3', 'd4 Nf6 Nf3 e6 Bf4'], black: ['e4 e6 d4 d5 Nc3 Nf6', 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4', 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6'] },
    tempo: { share: 0.028, spread: 0.3 },
  },
  akira: {
    id: 'akira', name: 'Akira', nodes: 30000, lines: 6, temperature: 1.5, oversight: 0.02, mateVision: 7,
    style: { capture: 1, check: 2, sacrifice: 4, attack: 3, quiet: -2 },
    openings: { white: ['e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5'], black: ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', 'e4 e5 Nf3 Nc6 Bc4 Nf6', 'd4 Nf6 c4 c5 d5 b5'] },
    tempo: { share: 0.02, spread: 0.6 },
  },
  sofia: {
    id: 'sofia', name: 'Sofia', nodes: 60000, lines: 5, temperature: 1, oversight: 0.008, mateVision: 10,
    style: { tradeAhead: 4, trade: 1.5, endgame: 3, solidity: 1 },
    openings: { white: ['e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O', 'd4 d5 c4 e6 cxd5 exd5 Nc3'], black: ['e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6', 'e4 c6 d4 d5', 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5'] },
    tempo: { share: 0.03, spread: 0.35 },
  },
  architect: {
    id: 'architect', name: 'The Architect', nodes: 900000, lines: 1, temperature: 0, oversight: 0, mateVision: 99, style: {},
    openings: { white: ['d4', 'e4', 'Nf3', 'c4'], black: ['e4 e5 Nf3 Nc6', 'e4 c5', 'd4 Nf6 c4 e6', 'd4 d5 c4 c6'] },
    tempo: { share: 0.025, spread: 0.3 },
  },
};

export const PERSONA_ORDER: PersonaId[] = ['arthur', 'noa', 'elena', 'viktor', 'elias', 'akira', 'sofia', 'architect'];
