import { describe, expect, it, test } from 'vitest';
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

import { andereTelling } from '../src/bijbel.js';
import { perVers, versTekst } from '../src/bijbeltekst.js';
describe('versTekst', () => {
  it('haalt verzen uit alinea en poëzie', () => {
    const blokken = [{ k: 'p', v: [[1, 'Een.'], [2, 'Twee']] }, { k: 'q', r: [[[3, 'Drie,']], [[null, 'nog drie.']], [[4, 'Vier.']]] }];
    expect(versTekst(blokken, '2-3')).toBe('Twee Drie, nog drie.');
    expect(versTekst(blokken, '4')).toBe('Vier.');
    expect(versTekst(blokken, '')).toBe('');
  });
});

test('perVers houdt de nummers erbij en voegt regels van één vers samen', () => {
  const blokken = [{ k: 'p', v: [[1, 'Een.'], [2, 'Twee']] }, { k: 'q', r: [[[null, 'nog twee.']], [[3, 'Drie.']]] }];
  expect(perVers(blokken, '2-3')).toEqual([[2, 'Twee nog twee.'], [3, 'Drie.']]);
  expect(perVers(null, '2')).toEqual([]);
});

test('een vers in de andere telling', () => {
  const t = (code, hoofdstuk, vers, van, naar) => andereTelling({ code, hoofdstuk, vers }, van, naar);
  expect(t('JOL', 3, '1-2', 'nbg', 'bb')).toEqual({ hoofdstuk: 2, vers: '28-29' });
  expect(t('JOL', 4, '3', 'nbg', 'bb')).toEqual({ hoofdstuk: 3, vers: '3' });
  expect(t('MAL', 3, '20', 'nbg', 'bb')).toEqual({ hoofdstuk: 4, vers: '2' });
  expect(t('MAL', 3, '18-19', 'nbg', 'bb')).toBe(null);
  expect(t('MAL', 4, '2', 'bb', 'nbg')).toEqual({ hoofdstuk: 3, vers: '20' });
  expect(t('PSA', 23, '1', 'nbg', 'bb')).toEqual({ hoofdstuk: 23, vers: '1' });
});
