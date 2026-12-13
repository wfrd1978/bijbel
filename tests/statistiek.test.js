import { describe, expect, it } from 'vitest';
import { registreerIn, leegStatistiek, telWoorden, voegMomentToe, voegMomentenSamen, schoneMomenten, voegStatistiekSamen, schoneStatistiek, berekenStatistiek, perUur } from '../src/statistiek.js';
import { leesUitgelezen } from '../src/backup.js';

describe('statistiek', () => {
  it('afvinken vastleggen, de eerste keer telt, weghalen wist', () => {
    const s = leegStatistiek();
    registreerIn(s, 5, ['ot'], { hoe: 'gelezen', vertaling: 'NBV21', woorden: 300, nu: new Date('2026-12-13T07:10:00Z') });
    registreerIn(s, 5, ['ot'], { hoe: 'elders', nu: new Date('2026-12-14T07:10:00Z') });
    expect(s.gedeelten['5:ot']).toEqual({ hoe: 'gelezen', tijd: '2026-12-13T07:10:00.000Z', vertaling: 'NBV21' });
    expect(s.woorden['5:ot']).toBe(300);
    registreerIn(s, 5, ['ot'], { aan: false });
    expect(s.gedeelten['5:ot']).toBeUndefined();
  });
  it('woorden tellen, ook alleen een paar verzen', () => {
    const b = [{ k: 'p', v: [[1, 'een twee drie'], [2, 'vier vijf']] }, { k: 'q', r: [[[3, 'zes']]] }];
    expect(telWoorden(b)).toBe(6);
    expect(telWoorden(b, '2-3')).toBe(3);
  });
  it('leesmoment: niet dubbel binnen een half uur', () => {
    const a = voegMomentToe([], { op: '2026-12-13T07:00:00Z', code: 'JHN', hoofdstuk: 1 });
    expect(voegMomentToe(a, { op: '2026-12-13T07:20:00Z', code: 'JHN', hoofdstuk: 1 })).toBe(a);
    expect(voegMomentToe(a, { op: '2026-12-13T07:20:00Z', code: 'JHN', hoofdstuk: 2 }).length).toBe(2);
    expect(voegMomentToe(a, { op: '2026-12-13T08:00:00Z', code: 'JHN', hoofdstuk: 1 }).length).toBe(2);
  });
  it('momenten samenvoegen en schoonmaken', () => {
    const m = { op: '2026-12-13T07:00:00Z', code: 'JHN', hoofdstuk: 1 };
    expect(voegMomentenSamen([m], [m, { ...m, op: '2026-12-12T07:00:00Z' }]).map((x) => x.op)).toEqual(['2026-12-12T07:00:00Z', '2026-12-13T07:00:00Z']);
    expect(schoneMomenten([m, { op: 'gisteren', code: 'JHN', hoofdstuk: 1 }, { ...m, code: 'XXX' }])).toEqual([m]);
  });
  it('statistiek samenvoegen: wat hier staat blijft', () => {
    const hier = { gedeelten: { '1:ot': { hoe: 'gelezen', tijd: 'a' } }, luisteren: { '2026-12-01': 100 }, woorden: {} };
    const daar = { gedeelten: { '1:ot': { hoe: 'geluisterd', tijd: 'b' }, '2:ot': { hoe: 'elders', tijd: 'c' } }, luisteren: { '2026-12-01': 300 }, woorden: {} };
    const s = voegStatistiekSamen(hier, daar);
    expect(s.gedeelten['1:ot'].hoe).toBe('gelezen');
    expect(s.gedeelten['2:ot'].hoe).toBe('elders');
    expect(s.luisteren['2026-12-01']).toBe(300);
    expect(schoneStatistiek({ gedeelten: { x: { hoe: 'gelezen' }, '3:nt': { hoe: 'raar' } } }).gedeelten).toEqual({});
  });
  it('per uur en uitrekenen', () => {
    expect(perUur([{ op: new Date(2026, 11, 13, 7, 5).toISOString() }])[7]).toBe(1);
    const rooster = [{ d: 1, ot: 'Genesis 1', nt: 'Matteüs 1' }, { d: 2, ot: 'Genesis 2', nt: 'Matteüs 2' }];
    const st = berekenStatistiek({ rooster, voortgang: { 1: { ot: '2026-12-10', nt: '2026-12-10' }, 2: { ot: true, nt: true } }, vandaag: '2026-12-12' });
    expect(st.totaalDagen).toBe(2);
    expect(st.leesdagen).toBe(1);
    expect(st.zonderLezen).toBe(2);
  });
});

describe('backup van Uitgelezen', () => {
  it('leest het leesplan en de statistieken, en weigert iets anders', () => {
    expect(() => leesUitgelezen('{"soort":"bijbel-backup"}')).toThrow();
    expect(() => leesUitgelezen(JSON.stringify({ app: 'boeken-app', bijbelVoortgang: {} }))).toThrow();
    const u = leesUitgelezen(JSON.stringify({ app: 'boeken-app', gemaakt: '2026-12-12', bijbelVoortgang: { 1: { ot: '2026-11-01', nt: '2026-11-01' }, 900: { ot: true } }, bijbelStatistiek: { gedeelten: { '1:ot': { hoe: 'geluisterd', tijd: 't' } } } }));
    expect(u.leesplan).toEqual({ 1: { ot: '2026-11-01', nt: '2026-11-01' } });
    expect(u.statistiek.gedeelten['1:ot'].hoe).toBe('geluisterd');
    expect(u.aantekeningen).toEqual([]);
  });
  it('Uitgelezen-backup: aantekeningen bij de Bijbel gaan mee, ook zonder leesplan', () => {
    const u = leesUitgelezen(JSON.stringify({ app: 'boeken-app', bijbelVoortgang: {}, bijbelAantekeningen: [{ id: 'b1', code: 'JHN', hoofdstuk: 3, vers: '16', tekst: 'Verzonnen', datum: '2026-11-01T08:00:00Z' }, { id: 'x', code: 'XXX', hoofdstuk: 1, tekst: 'fout' }] }));
    expect(u.aantekeningen.map((a) => a.id)).toEqual(['b1']);
    expect(u.leesplan).toEqual({});
  });
});
