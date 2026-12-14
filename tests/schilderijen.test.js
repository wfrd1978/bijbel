import { describe, it, expect } from 'vitest';
import { SCHILDERIJEN, schilderijenBij } from '../src/schilderijen.js';
import { BIJBELBOEKEN, HOOFDSTUKKEN_BB } from '../src/bijbel.js';

describe('schilderijen', () => {
  it('elk werk hoort bij een bestaand hoofdstuk en komt van Wikimedia', () => {
    const codes = BIJBELBOEKEN.map(([c]) => c);
    for (const [c, h, titel, maker, , beeld, pagina] of SCHILDERIJEN) {
      expect(codes).toContain(c);
      expect(h).toBeGreaterThan(0);
      expect(h).toBeLessThanOrEqual(HOOFDSTUKKEN_BB[c]);
      expect(titel && maker).toBeTruthy();
      expect(beeld).toMatch(/^https:\/\/upload\.wikimedia\.org\//);
      expect(pagina).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
    }
  });
  it('vindt werken per hoofdstuk', () => {
    expect(schilderijenBij('LUK', 15)[0].maker).toBe('Rembrandt');
    expect(schilderijenBij('MAT', 26)).toHaveLength(2);
    expect(schilderijenBij('PSA', 1)).toHaveLength(0);
  });
});
