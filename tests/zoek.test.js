import { describe, expect, it } from 'vitest';
import { zoekBoek } from '../src/zoek.js';

describe('zoeken naar een boek', () => {
  it('afkorting met hoofdstuk', () => {
    expect(zoekBoek('jes 58')).toEqual({ boeken: ['ISA'], hoofdstuk: 58 });
    expect(zoekBoek('Psalm 23')).toEqual({ boeken: ['PSA'], hoofdstuk: 23 });
  });
  it('boeken met een nummer, met en zonder spatie', () => {
    expect(zoekBoek('1kor 13')).toEqual({ boeken: ['1CO'], hoofdstuk: 13 });
    expect(zoekBoek('2 kon').boeken).toEqual(['2KI']);
    expect(zoekBoek('kon').boeken).toEqual(['1KI', '2KI']);
  });
  it('zonder accenten', () => {
    expect(zoekBoek('ezechiel').boeken).toEqual(['EZK']);
    expect(zoekBoek('matteus 5').boeken).toEqual(['MAT']);
  });
  it('alleen boeken uit de ingeladen vertaling', () => {
    expect(zoekBoek('gen', { EXO: 40 }).boeken).toEqual([]);
  });
  it('leeg', () => expect(zoekBoek('  ').boeken).toEqual([]));
});
