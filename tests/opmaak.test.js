import { describe, it, expect } from 'vitest';
import { kaal, opmaakHtml } from '../src/opmaak.js';

describe('Opmaak', () => {
  it('toont vet, cursief en onderstreept, en houdt andere HTML onschadelijk', () => {
    expect(opmaakHtml('Een **mooi** en *rustig* boek, <u>echt</u>.')).toBe('Een <b>mooi</b> en <i>rustig</i> boek, <u>echt</u>.');
    expect(opmaakHtml('<script>x</script>\nRegel 2')).toBe('&lt;script&gt;x&lt;/script&gt;<br>Regel 2');
    expect(opmaakHtml('5 * 3 = 15')).toBe('5 * 3 = 15');
  });
  it('haalt de tekentjes weg voor Excel en de deelkaart', () => {
    expect(kaal('Een **mooi** en *rustig* boek, <u>echt</u>.')).toBe('Een mooi en rustig boek, echt.');
    expect(kaal('Oude recensie zonder opmaak.')).toBe('Oude recensie zonder opmaak.');
  });
});
