import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { zetDagIn, huidigeDag, dagKlaar, inPlan, stukken, telKlaar, knipBlokken } from '../src/leesplan.js';

const rooster = JSON.parse(readFileSync(new URL('../public/leesplan.json', import.meta.url)));

describe('leesplan', () => {
  it('heeft 730 dagen en elk gedeelte is te lezen', () => {
    expect(rooster).toHaveLength(730);
    for (const e of rooster) for (const k of ['ot', 'nt']) if (e[k]) expect(stukken(e[k], 'bb').length, `${e.d} ${e[k]}`).toBeGreaterThan(0);
  });
  it('zet de dag: alles ervoor gelezen', () => {
    const v = zetDagIn({ 1: { ot: '2026-01-01', nt: '2026-01-01' }, 50: { ot: '2026-02-01' } }, 4, '2026-12-13');
    expect(Object.keys(v)).toEqual(['1', '2', '3']);
    expect(v[1].ot).toBe('2026-01-01');
    expect(v[3]).toEqual({ ot: true, nt: true });
    expect(huidigeDag(rooster, v, '2026-12-13')).toMatchObject({ dag: 4, klaar: false });
  });
  it('een vandaag voltooide dag blijft staan tot morgen', () => {
    const v = { 1: { ot: '2026-12-13', nt: '2026-12-13' } };
    expect(huidigeDag(rooster, v, '2026-12-13')).toEqual({ dag: 1, klaar: true, volgende: 2 });
    expect(huidigeDag(rooster, v, '2026-12-14')).toMatchObject({ dag: 2, klaar: false });
    expect(dagKlaar(v, rooster[0])).toBe(true);
    expect(telKlaar(rooster, v)).toBe(1);
    // Daarna 'Ik ben bij dag 40': dan is dag 40 de dag van nu.
    const w = { ...v, ...Object.fromEntries(Array.from({ length: 38 }, (_, i) => [i + 2, { ot: true, nt: true }])) };
    expect(huidigeDag(rooster, w, '2026-12-13')).toMatchObject({ dag: 40, klaar: false });
  });
  it('herkent een hoofdstuk uit het gedeelte', () => {
    const e = { d: 9, ot: 'Genesis 4-5', nt: 'Matteüs 5: 1-20' };
    expect(inPlan(e, 'GEN', 4, 'bb')).toMatchObject({ soort: 'ot', laatste: false });
    expect(inPlan(e, 'GEN', 5, 'bb')).toMatchObject({ soort: 'ot', laatste: true });
    expect(inPlan(e, 'MAT', 5, 'bb')).toMatchObject({ soort: 'nt', laatste: true, stuk: { verzen: '1-20' } });
    expect(inPlan(e, 'GEN', 6, 'bb')).toBeNull();
  });
});

describe('knipBlokken', () => {
  const B = [
    { k: 'kop', t: 'Eerste kop' },
    { k: 'p', v: [[1, 'Een.'], [2, 'Twee.']] },
    { k: 'kop', t: 'Tweede kop' },
    { k: 'p', v: [[3, 'Drie.'], [4, 'Vier.']] },
    { k: 'q', r: [[[5, 'Regel.']], [[null, 'Vervolg.']], [[6, 'Zes.']]] },
  ];
  it('houdt alleen de verzen van het gedeelte, met het kopje ervoor', () => {
    expect(knipBlokken(B, '3-5')).toEqual([
      { k: 'kop', t: 'Tweede kop' },
      { k: 'p', v: [[3, 'Drie.'], [4, 'Vier.']] },
      { k: 'q', r: [[[5, 'Regel.']], [[null, 'Vervolg.']]] },
    ]);
  });
  it('knipt midden in een alinea', () => {
    expect(knipBlokken(B, '2-3')).toEqual([{ k: 'p', v: [[2, 'Twee.']] }, { k: 'kop', t: 'Tweede kop' }, { k: 'p', v: [[3, 'Drie.']] }]);
  });
  it('laat alles staan zonder verzen', () => {
    expect(knipBlokken(B, '')).toBe(B);
  });
});
