import { describe, expect, it } from 'vitest';
import { voegAantekeningenSamen, voegWegSamen, voegLeesplanSamen, leesBackup, SOORT } from '../src/backup.js';

const a = (id, tekst, datum, gewijzigd) => ({ id, code: 'GEN', hoofdstuk: 1, vers: '1', tekst, datum, ...(gewijzigd ? { gewijzigd } : {}) });

describe('backup', () => {
  it('aantekeningen samenvoegen: nieuw erbij, bij dezelfde de nieuwste', () => {
    const hier = [a('x', 'oud', '2026-12-01'), a('y', 'alleen hier', '2026-12-02')];
    const daar = [a('x', 'nieuw', '2026-12-01', '2026-12-05'), a('z', 'alleen daar', '2026-12-03')];
    const s = voegAantekeningenSamen(hier, daar, []);
    expect(s.map((x) => `${x.id}:${x.tekst}`).sort()).toEqual(['x:nieuw', 'y:alleen hier', 'z:alleen daar']);
  });
  it('wat later is verwijderd dan gewijzigd, blijft weg', () => {
    const daar = [a('x', 'weg', '2026-12-01'), a('y', 'later gewijzigd', '2026-12-01', '2026-12-09')];
    const weg = [{ id: 'x', op: '2026-12-02' }, { id: 'y', op: '2026-12-02' }];
    expect(voegAantekeningenSamen([], daar, weg).map((x) => x.id)).toEqual(['y']);
  });
  it('verwijderd-lijsten samenvoegen, laatste moment telt', () => {
    expect(voegWegSamen([{ id: 'x', op: '1' }], [{ id: 'x', op: '3' }, { id: 'y', op: '2' }, { id: 5 }])).toEqual([
      { id: 'x', op: '3' },
      { id: 'y', op: '2' },
    ]);
  });
  it('leesplan: gelezen blijft gelezen, datum gaat voor', () => {
    const s = voegLeesplanSamen({ 1: { ot: true, nt: '2026-12-01' } }, { 1: { ot: '2026-11-30' }, 2: { ot: true } });
    expect(s).toEqual({ 1: { ot: '2026-11-30', nt: '2026-12-01' }, 2: { ot: true } });
  });
  it('alleen een echte backup inlezen, en schoon', () => {
    expect(() => leesBackup('geen json')).toThrow();
    expect(() => leesBackup(JSON.stringify({ soort: 'iets anders' }))).toThrow();
    const b = leesBackup(
      JSON.stringify({
        soort: SOORT,
        gemaakt: '2026-12-13T10:00:00.000Z',
        aantekeningen: [a('x', 'Licht', '2026-12-01'), { code: 'XXX', hoofdstuk: 1, tekst: 'fout' }],
        leesplan: { 1: { ot: true, nt: '2026-12-01' }, 999: { ot: true }, 2: { ot: '<b>' } },
        voorkeuren: { 'bijbel:letter': '22', 'boeken:iets': '1', 'bijbel:laatsteBackup': '"x"' },
      })
    );
    expect(b.aantekeningen.map((x) => x.id)).toEqual(['x']);
    expect(b.leesplan).toEqual({ 1: { ot: true, nt: '2026-12-01' } });
    expect(b.voorkeuren).toEqual({ 'bijbel:letter': '22' });
  });
});
