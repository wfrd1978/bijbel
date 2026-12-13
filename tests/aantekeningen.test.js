import { describe, expect, it } from 'vitest';
import { versLabel, sorteerAantekeningen, nieuwsteEerst, schoneAantekeningen } from '../src/aantekeningen.js';

describe('aantekeningen', () => {
  it('verzen samenvatten', () => {
    expect(versLabel([7, 5, 6])).toBe('5-7');
    expect(versLabel(['3'])).toBe('3');
    expect(versLabel([])).toBe('');
  });
  it('volgorde van de Bijbel', () => {
    const l = [
      { code: 'MAT', hoofdstuk: 5, vers: '3', datum: '1' },
      { code: 'GEN', hoofdstuk: 6, vers: '', datum: '1' },
      { code: 'GEN', hoofdstuk: 1, vers: '10-12', datum: '1' },
      { code: 'GEN', hoofdstuk: 1, vers: '2', datum: '1' },
    ];
    expect(sorteerAantekeningen(l).map((a) => `${a.code}${a.hoofdstuk}:${a.vers}`)).toEqual(['GEN1:2', 'GEN1:10-12', 'GEN6:', 'MAT5:3']);
  });
  it('nieuwste eerst, een wijziging telt als nieuw', () => {
    const l = [
      { id: 'a', datum: '2026-12-01' },
      { id: 'b', datum: '2026-12-05' },
      { id: 'c', datum: '2026-11-01', gewijzigd: '2026-12-10' },
    ];
    expect(nieuwsteEerst(l).map((a) => a.id)).toEqual(['c', 'b', 'a']);
  });
  it('alleen goede aantekeningen uit een bestand', () => {
    const s = schoneAantekeningen([
      { id: 'x', code: 'GEN', hoofdstuk: 1, vers: '1', tekst: 'Licht', datum: '2027-01-01', vertaling: 'NBV' },
      { code: 'XXX', hoofdstuk: 1, tekst: 'fout boek' },
      { code: 'GEN', hoofdstuk: 1, tekst: '   ' },
      { code: 'PSA', hoofdstuk: 23, vers: '<script>', tekst: 'Herder' },
    ]);
    expect(s.length).toBe(2);
    expect(s[0]).toEqual({ id: 'x', code: 'GEN', hoofdstuk: 1, vers: '1', tekst: 'Licht', datum: '2027-01-01', vertaling: 'NBV' });
    expect(s[1].vers).toBe('');
  });
});
