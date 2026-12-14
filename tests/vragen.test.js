import { describe, it, expect } from 'vitest';
import { VRAGEN, vraagBij } from '../src/vragen.js';
import { BIJBELBOEKEN } from '../src/bijbel.js';

describe('vragen bij hoofdstukken', () => {
  it('Johannes heeft precies één vraag per hoofdstuk', () => {
    expect(VRAGEN.JHN).toHaveLength(21);
    for (const v of VRAGEN.JHN) expect(v.trim().endsWith('?')).toBe(true);
  });
  it('alleen bestaande boekcodes', () => {
    const codes = BIJBELBOEKEN.map(([c]) => c);
    for (const c of Object.keys(VRAGEN)) expect(codes).toContain(c);
  });
  it('geen vraag buiten het boek', () => {
    expect(vraagBij('JHN', 1)).toMatch(/Kom maar kijken/);
    expect(vraagBij('JHN', 22)).toBeNull();
    expect(vraagBij('PSA', 1)).toBeNull();
  });
});
