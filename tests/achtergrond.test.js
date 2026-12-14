import { describe, it, expect } from 'vitest';
import { ACHTERGROND } from '../src/achtergrond.js';
import { BIJBELBOEKEN } from '../src/bijbel.js';

describe('achtergrond per boek', () => {
  it('elk boek heeft schrijver, tijd en iets bijzonders', () => {
    for (const [c] of BIJBELBOEKEN) {
      const a = ACHTERGROND[c];
      expect(a, c).toBeTruthy();
      for (const k of ['schrijver', 'tijd', 'bijzonder']) expect(a[k]?.length, `${c} ${k}`).toBeGreaterThan(20);
    }
  });
});
