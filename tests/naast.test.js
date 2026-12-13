import { describe, expect, it } from 'vitest';
import { versenVan, versRijen } from '../src/naast.js';

// Verzonnen tekst, geen echte Bijbeltekst.
const A = [
  { k: 'kop', t: 'Begin' },
  { k: 'p', v: [[1, 'Een a.'], [2, 'Twee a.']] },
  { k: 'q', r: [[[3, 'Regel een,']], [[null, 'regel twee.']]] },
];
const B = [{ k: 'p', v: [['1-2', 'Een en twee b.'], [3, 'Drie b.']] }];

describe('naast elkaar', () => {
  it('verzen uit blokken, dichtregels op eigen regel', () => {
    expect(versenVan(A)).toEqual([
      { v: '1', t: 'Een a.', kop: 'Begin' },
      { v: '2', t: 'Twee a.' },
      { v: '3', t: 'Regel een,\nregel twee.' },
    ]);
  });
  it('rijen per vers, samengetelde verzen bij het eerste', () => {
    const r = versRijen([versenVan(A), versenVan(B)]);
    expect(r).toEqual([
      { v: '1-2', kop: 'Begin', cellen: ['Een a.', 'Een en twee b.'] },
      { v: '2', cellen: ['Twee a.', ''] },
      { v: '3', cellen: ['Regel een,\nregel twee.', 'Drie b.'] },
    ]);
  });
  it('leeg hoofdstuk', () => expect(versRijen([versenVan(null), versenVan([])])).toEqual([]));
});
