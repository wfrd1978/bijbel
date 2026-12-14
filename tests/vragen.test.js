import { describe, it, expect } from 'vitest';
import { VRAGEN, vraagBij } from '../src/vragen.js';
import { BIJBELBOEKEN, HOOFDSTUKKEN_BB } from '../src/bijbel.js';

// NBV21-telling: als de BasisBijbel, maar Joël 4 en Maleachi 3 hoofdstukken.
const NBG = { ...HOOFDSTUKKEN_BB, JOL: 4, MAL: 3 };

describe('vragen bij hoofdstukken', () => {
  it('elk boek heeft precies één vraag per hoofdstuk', () => {
    for (const [c] of BIJBELBOEKEN) expect(VRAGEN[c]?.length, c).toBe(NBG[c]);
    expect(VRAGEN.MAL_4).toHaveLength(1);
  });
  it('elke vraag is een vraag van redelijke lengte', () => {
    for (const [c, lijst] of Object.entries(VRAGEN))
      lijst.forEach((v, i) => {
        expect(v.trim().endsWith('?'), `${c} ${i + 1}`).toBe(true);
        expect(v.split(/\s+/).length, `${c} ${i + 1}`).toBeGreaterThan(15);
      });
  });
  it('geen vraag buiten het boek', () => {
    expect(vraagBij('JHN', 1)).toMatch(/Kom maar kijken/);
    expect(vraagBij('JHN', 22)).toBeNull();
    expect(vraagBij('XYZ', 1)).toBeNull();
  });
  it('Joël en Maleachi volgen de telling van de vertaling', () => {
    expect(vraagBij('JOL', 3, 'bb')).toBe(VRAGEN.JOL[3]);
    expect(vraagBij('JOL', 3, 'nbg')).toBe(VRAGEN.JOL[2]);
    expect(vraagBij('MAL', 4, 'bb')).toBe(VRAGEN.MAL_4[0]);
    expect(vraagBij('MAL', 4, 'nbg')).toBeNull();
  });
});
