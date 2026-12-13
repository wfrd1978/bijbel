import { describe, expect, it } from 'vitest';
import { delen } from '../src/bijbel.js';

describe('Bijbelgedeelten', () => {
  it('één hoofdstuk', () => {
    expect(delen('Genesis 1').map(({ code, hoofdstuk, verzen }) => [code, hoofdstuk, verzen || ''])).toEqual([['GEN', 1, '']]);
  });
  it('verzen', () => {
    expect(delen('Handelingen 8: 26-40').map(({ code, hoofdstuk, verzen }) => [code, hoofdstuk, verzen])).toEqual([['ACT', 8, '26-40']]);
    expect(delen('Psalmen 119: 33-64')[0].tekst).toBe('Psalmen 119: 33-64');
  });
  it('meerdere hoofdstukken', () => {
    expect(delen('Leviticus 11, 12').map((d) => d.tekst)).toEqual(['Leviticus 11', 'Leviticus 12']);
    expect(delen('Genesis 4-5').map((d) => d.hoofdstuk)).toEqual([4, 5]);
    expect(delen('Maleachi 3,4').length).toBe(2);
  });
  it('boeken met een nummer en accenten', () => {
    expect(delen('1 Korintiërs 5')[0].code).toBe('1CO');
    expect(delen('2 Kronieken 36')[0].code).toBe('2CH');
    expect(delen('Ezechiël 10')[0].code).toBe('EZK');
    expect(delen('Mattheus 22')[0].code).toBe('MAT');
    expect(delen('Matteüs 24: 1-28')[0].verzen).toBe('1-28');
  });
});

import { naarTelling, inBereik } from '../src/bijbel.js';
describe('telling NBV', () => {
  it('Joël en Maleachi', () => {
    expect(naarTelling(delen('Joël 2'), 'nbg').map((d) => d.tekst)).toEqual(['Joël 2', 'Joël 3']);
    expect(naarTelling(delen('Joël 3'), 'nbg').map((d) => d.tekst)).toEqual(['Joël 4']);
    expect(naarTelling(delen('Maleachi 3, 4'), 'nbg').map((d) => d.tekst)).toEqual(['Maleachi 3']);
    expect(naarTelling(delen('Maleachi 3, 4'), 'bb').length).toBe(2);
    expect(naarTelling(delen('Genesis 1'), 'nbg').map((d) => d.tekst)).toEqual(['Genesis 1']);
  });
  it('verzen in bereik', () => {
    expect(inBereik(26, '26-40')).toBe(true);
    expect(inBereik(25, '26-40')).toBe(false);
    expect(inBereik(3, '')).toBe(true);
  });
});
describe('bereik met samen genummerde verzen', () => {
  it('overlapt', () => {
    expect(inBereik('25-26', '26-40')).toBe(true);
    expect(inBereik('23-24', '26-40')).toBe(false);
  });
});

import { buurHoofdstuk, BIJBELBOEKEN } from '../src/bijbel.js';
describe('bladeren', () => {
  const aantal = { GEN: 50, EXO: 40, MAL: 3, MAT: 28, REV: 22 };
  it('volgend en vorig hoofdstuk, ook over een boek heen', () => {
    expect(buurHoofdstuk('GEN', 6, 1, aantal)).toMatchObject({ code: 'GEN', hoofdstuk: 7 });
    expect(buurHoofdstuk('GEN', 50, 1, aantal)).toMatchObject({ code: 'EXO', hoofdstuk: 1, boek: 'Exodus' });
    expect(buurHoofdstuk('MAT', 1, -1, aantal)).toMatchObject({ code: 'MAL', hoofdstuk: 3 });
    expect(buurHoofdstuk('GEN', 1, -1, aantal)).toBe(null);
    expect(buurHoofdstuk('REV', 22, 1, aantal)).toBe(null);
  });
  it('66 boeken', () => expect(BIJBELBOEKEN.length).toBe(66));
});

import { vertalingNaam, tellingUit } from '../src/bijbeltekst.js';
describe('vertalingen', () => {
  it('afkorting en telling', () => {
    expect(vertalingNaam('Herziene Statenvertaling')).toMatchObject({ kort: 'HSV', telling: 'bb' });
    expect(vertalingNaam('Bijbel in Gewone Taal').kort).toBe('BGT');
    expect(tellingUit({ JOL: 4, MAL: 3 }, 'bb')).toBe('nbg');
    expect(tellingUit({ JOL: 3, MAL: 4 }, 'nbg')).toBe('bb');
  });
});

import { versTekst } from '../src/bijbeltekst.js';
describe('versTekst', () => {
  it('haalt verzen uit alinea en poëzie', () => {
    const blokken = [{ k: 'p', v: [[1, 'Een.'], [2, 'Twee']] }, { k: 'q', r: [[[3, 'Drie,']], [[null, 'nog drie.']], [[4, 'Vier.']]] }];
    expect(versTekst(blokken, '2-3')).toBe('Twee Drie, nog drie.');
    expect(versTekst(blokken, '4')).toBe('Vier.');
    expect(versTekst(blokken, '')).toBe('');
  });
});

import { tekstVanaf } from '../src/bijbeltekst.js';
describe('tekstVanaf (Verder lezen)', () => {
  const blokken = [
    { k: 'kop', t: 'Kopje' },
    { k: 'p', v: [[1, 'Eerste zin hier.'], [2, 'Tweede vers is wat langer. Met nog een zin erachter.'], [3, 'Derde vers.']] },
    { k: 'q', r: [[[4, 'Een dichtregel']], [[null, 'en nog een.']]] },
  ];
  it('vanaf het vers, hele tekst als het kort is', () => {
    expect(tekstVanaf(blokken, 3)).toEqual({ vers: 3, tekst: 'Derde vers. Een dichtregel en nog een.', meer: false });
  });
  it('zonder vers vanaf het begin', () => {
    expect(tekstVanaf(blokken).vers).toBe(1);
  });
  it('lang: afbreken aan het eind van een zin', () => {
    const r = tekstVanaf(blokken, 1, 40);
    expect(r.meer).toBe(true);
    expect(r.tekst).toBe('Eerste zin hier. Tweede vers is wat langer.');
  });
  it('geen zinseinde: afbreken aan een woord met …', () => {
    const r = tekstVanaf([{ k: 'p', v: [[1, 'woord '.repeat(80)]] }], 1, 30);
    expect(r.tekst.endsWith('woord…')).toBe(true);
  });
  it('vers bestaat niet', () => {
    expect(tekstVanaf(blokken, 9)).toBeNull();
  });
});
