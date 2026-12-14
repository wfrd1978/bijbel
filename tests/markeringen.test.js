import { describe, expect, it } from 'vitest';
import { losseVerzen, zetIn, kleurVan, voegMarkeringenSamen, schoneMarkeringen } from '../src/markeringen.js';

describe('markeringen', () => {
  it('verzen uitpakken', () => {
    expect(losseVerzen('3-5')).toEqual([3, 4, 5]);
    expect(losseVerzen(['3', '7-8'])).toEqual([3, 7, 8]);
  });
  it('kleur zetten, lezen en weghalen', () => {
    let m = zetIn({}, 'JHN', 3, '16-17', 'goud', new Date('2026-12-01'));
    expect(kleurVan(m, 'JHN', 3, '16')).toBe('goud');
    expect(kleurVan(m, 'JHN', 3, '17-18')).toBe('goud');
    m = zetIn(m, 'JHN', 3, '16', null, new Date('2026-12-02'));
    expect(kleurVan(m, 'JHN', 3, '16')).toBe(null);
    expect(m['JHN.3.16']).toEqual({ k: null, op: '2026-12-02T00:00:00.000Z' });
    expect(zetIn({}, 'JHN', 3, '1', 'paars')['JHN.3.1'].k).toBe(null);
  });
  it('samenvoegen: het nieuwste moment telt, ook weghalen', () => {
    const hier = { 'JHN.3.16': { k: 'goud', op: '2026-12-01' }, 'GEN.1.1': { k: 'groen', op: '2026-12-05' } };
    const daar = { 'JHN.3.16': { k: null, op: '2026-12-03' }, 'GEN.1.1': { k: 'roze', op: '2026-12-02' }, 'PSA.23.1': { k: 'blauw', op: '2026-12-01' } };
    expect(voegMarkeringenSamen(hier, daar)).toEqual({ 'JHN.3.16': { k: null, op: '2026-12-03' }, 'GEN.1.1': { k: 'groen', op: '2026-12-05' }, 'PSA.23.1': { k: 'blauw', op: '2026-12-01' } });
  });
  it('schoonmaken: alleen geldige sleutels en kleuren', () => {
    expect(schoneMarkeringen({ 'JHN.3.16': { k: 'goud', op: 'x' }, 'fout': { k: 'goud', op: 'x' }, 'GEN.1.1': { k: 'paars', op: 'x' }, 'GEN.1.2': { k: null, op: 'x' } })).toEqual({ 'JHN.3.16': { k: 'goud', op: 'x' }, 'GEN.1.2': { k: null, op: 'x' } });
    expect(schoneMarkeringen(null)).toEqual({});
  });
});
