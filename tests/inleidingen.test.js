import { describe, expect, it } from 'vitest';
import { INLEIDINGEN, kernvers } from '../src/inleidingen.js';
import { BIJBELBOEKEN } from '../src/bijbel.js';

describe('inleidingen', () => {
  it('elk Bijbelboek heeft een inleiding en een kernvers in hetzelfde boek', () => {
    for (const [code] of BIJBELBOEKEN) {
      expect(INLEIDINGEN[code]?.[0]?.length, code).toBeGreaterThan(40);
      expect(kernvers(code)?.code, code).toBe(code);
    }
    expect(Object.keys(INLEIDINGEN).length).toBe(BIJBELBOEKEN.length);
  });
  it('kernvers uitpakken', () => {
    expect(kernvers('JHN')).toEqual({ code: 'JHN', hoofdstuk: 3, vers: '16' });
    expect(kernvers('XXX')).toBe(null);
  });
});
