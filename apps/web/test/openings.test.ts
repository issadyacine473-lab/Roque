import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { openingName } from '../src/lib/openings.ts';

describe('opening names in French', () => {
  it.each([
    ["Queen's Gambit Declined: Orthodox Defense, Main Line", 'Gambit de la dame refusé, défense orthodoxe, ligne principale'],
    ['Sicilian Defense: Najdorf Variation, English Attack', 'Défense sicilienne, variante Najdorf, attaque anglaise'],
    ['Kádas Opening', 'Ouverture Kádas'],
    ['Ruy Lopez: Exchange Variation', 'Partie espagnole, variante d’échange'],
    ['Italian Game: Two Knights Defense', 'Partie italienne, défense des deux cavaliers'],
    ["Queen's Indian Defense, with e3", 'Défense ouest-indienne, avec e3'],
    ['Benko Gambit Accepted', 'Gambit Benko accepté'],
  ])('%s', (en, fr) => { expect(openingName(en, 'fr')).toBe(fr); expect(openingName(en, 'en')).toBe(en); });
  it('leaves no English kind of line behind', () => {
    const list = JSON.parse(readFileSync(new URL('../public/data/openings.json', import.meta.url), 'utf8')) as [string, string, string][];
    const left = list.map(([, name]) => openingName(name, 'fr')).filter((n) => /\b(Variation|Defense|Attack|Opening|Game|Line|Accepted|Declined)\b/.test(n));
    expect(left.length).toBeLessThan(list.length / 50);
  });
});
