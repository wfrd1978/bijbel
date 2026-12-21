import { describe, expect, it } from 'vitest';
import { leesHoofdstuk, vertalingNaam, uitBestand } from '../src/bijbeltekst.js';

// Verzonnen voorbeeld in dezelfde opbouw als een Bijbel-epub (geen echte Bijbeltekst).
const PROSA = `<html><body><div><div class="chapnavcontainer"><a href="x">[INHOUD]</a></div><h2>Genesis 1</h2>
<h3>Een kopje</h3>
<div class="ppar">
<span class="verseNum">1 </span>Eerste vers.<span class="noteref">(1)</span>
<span class="verseNum">2 </span>Tweede &amp; vers.</div>
<div class="notesContainer"><div class="note">noot</div></div><br/><hr/><div class="socont">De uitgever bedankt <strong>Iemand</strong> voor het aanschaffen.</div></div></body></html>`;
const POEZIE = `<h2>Psalmen 3</h2>
<div class="pogroup">
<div class="poline1">
<span class="verseNum">1 </span>Een regel</div>
<div class="poline1">nog een <span class="divineName">HEER</span>,</div></div>
&nbsp;<div class="pogroup">
<div class="poline1">
<span class="verseNum">2 </span>Tweede groep</div></div>`;

describe('hoofdstuk uit een epub', () => {
  it('prosa met kopje, zonder noten en watermerk', () => {
    const h = leesHoofdstuk(PROSA);
    expect(h).toMatchObject({ code: 'GEN', hoofdstuk: 1 });
    expect(h.blokken).toEqual([{ k: 'kop', t: 'Een kopje' }, { k: 'p', v: [[1, 'Eerste vers.'], [2, 'Tweede & vers.']] }]);
    expect(JSON.stringify(h)).not.toMatch(/Iemand|noot/);
  });
  it('poëzie', () => {
    const h = leesHoofdstuk(POEZIE);
    expect(h.code).toBe('PSA');
    expect(h.blokken).toEqual([
      { k: 'q', r: [[[1, 'Een regel']], [[null, 'nog een HEER,']]] },
      { k: 'q', r: [[[2, 'Tweede groep']]] },
    ]);
  });
  it('boek van één hoofdstuk', () => {
    expect(leesHoofdstuk('<h2>Obadja</h2><div class="ppar"><span class="verseNum">1 </span>Tekst.</div>')).toMatchObject({ code: 'OBA', hoofdstuk: 1 });
  });
  it('naam van de vertaling', () => {
    expect(vertalingNaam('Nieuwe Bijbelvertaling').kort).toBe('NBV');
    expect(vertalingNaam('De Bijbel in Gewone Taal').kort).toBe('BGT');
  });
});

import { kaleBoeknaam } from '../src/bijbeltekst.js';
describe('lange boeknamen', () => {
  it('worden kort', () => {
    expect(kaleBoeknaam('Het evangelie volgens Matteüs')).toBe('Matteüs');
    expect(kaleBoeknaam('De eerste brief aan de Korintiërs')).toBe('1 Korintiërs');
    expect(kaleBoeknaam('De derde brief van Johannes')).toBe('3 Johannes');
    expect(kaleBoeknaam('De brief van Jakobus')).toBe('Jakobus');
    expect(kaleBoeknaam('De handelingen van de apostelen')).toBe('Handelingen');
    expect(kaleBoeknaam('Openbaring van Johannes')).toBe('Openbaring');
    expect(kaleBoeknaam('Rechters')).toBe('Rechters');
  });
});

describe('samen genummerde verzen', () => {
  it('blijven als 1-2 staan', () => {
    const h = leesHoofdstuk('<h2>Rechters 2</h2><div class="ppar"><span class="verseNum">1-2 </span>Samen. <span class="verseNum">3 </span>Los.</div>');
    expect(h.code).toBe('JDG');
    expect(h.blokken[0].v).toEqual([['1-2', 'Samen.'], [3, 'Los.']]);
  });
});

describe('BasisBijbel-opmaak', () => {
  // Verzonnen tekst in de opmaak van die epub: het begin van een hoofdstuk staat los, niet in een blok.
  const LOS = '<body><div><h2>Zefanja 1</h2><h3>Kop</h3><span class="verseNum"> 1 </span>Eerste.<span class="verseNum"> 2 </span>Tweede.\n\n<div class="x-continued"><span class="verseNum"> 3 </span>Derde.\n</div></div></body>';
  const LIED = '<body><div><h2>Psalmen 9</h2><span class="verseNum"> 1 </span>Regel een.\n<span class="q-italic">.</span>\nRegel twee.<span class="verseNum"> 2 </span>Regel drie.\n</div></body>';
  it('neemt losse tekst aan het begin mee', () => {
    const h = leesHoofdstuk(LOS, { regels: true });
    expect(h.code).toBe('ZEP');
    expect(h.blokken).toEqual([
      { k: 'kop', t: 'Kop' },
      { k: 'p', v: [[1, 'Eerste.'], [2, 'Tweede.']] },
      { k: 'p', v: [[3, 'Derde.']] },
    ]);
  });
  it('maakt van losse regels dichtregels, elk vers op een nieuwe regel', () => {
    expect(leesHoofdstuk(LIED, { regels: true }).blokken).toEqual([
      { k: 'q', r: [[[1, 'Regel een.']], [[null, 'Regel twee.']], [[2, 'Regel drie.']]] },
    ]);
  });
  it('haalt een tussenkopje midden in een alinea eruit', () => {
    const MIDDEN = '<body><div><h2>Genesis 12</h2><div class="x-continued"><span class="verseNum"> 9 </span>Naar het zuiden.<h3>Een kopje</h3><span class="verseNum"> 10 </span>Daarna.\n</div></div></body>';
    expect(leesHoofdstuk(MIDDEN, { regels: true }).blokken).toEqual([
      { k: 'p', v: [[9, 'Naar het zuiden.']] },
      { k: 'kop', t: 'Een kopje' },
      { k: 'p', v: [[10, 'Daarna.']] },
    ]);
  });
  it('houdt een alinea met een div erin bij elkaar', () => {
    const GENEST = '<body><div><h2>Genesis 12</h2><div class="x-continued"><span class="verseNum"> 1 </span>Een.<div class="iets">Twee.</div> Drie.<span class="verseNum"> 2 </span>Vier.\n</div><div class="x-continued"><span class="verseNum"> 3 </span>Vijf.\n</div></div></body>';
    expect(leesHoofdstuk(GENEST, { regels: true }).blokken).toEqual([
      { k: 'p', v: [[1, 'Een.Twee. Drie.'], [2, 'Vier.']] },
      { k: 'p', v: [[3, 'Vijf.']] },
    ]);
  });
  it('laat (lees verder) aan het eind van een hoofdstuk weg', () => {
    const LV = '<body><div><h2>Genesis 3</h2><div class="x-continued"><span class="verseNum"> 1 </span>Laatste zin. <a href="x.html">(lees verder)</a>\n</div></div></body>';
    expect(leesHoofdstuk(LV, { regels: true }).blokken).toEqual([{ k: 'p', v: [[1, 'Laatste zin.']] }]);
  });
  it('ziet verzen die elk op een eigen regel staan als gewone tekst, niet als gedicht', () => {
    const PROZA = '<body><div><h2>Matteüs 12</h2><div class="x-continued"><span class="verseNum"> 42 </span>Eerste zin.\n<span class="verseNum"> 43 </span>Tweede zin.\n<span class="verseNum"> 44 </span>Derde zin.\n</div></div></body>';
    expect(leesHoofdstuk(PROZA, { regels: true }).blokken).toEqual([{ k: 'p', v: [[42, 'Eerste zin.'], [43, 'Tweede zin.'], [44, 'Derde zin.']] }]);
  });
  it('herkent de BasisBijbel aan de titel', () => {
    expect(vertalingNaam('BasisBijbel')).toEqual({ kort: 'BB', telling: 'bb' });
  });
});

describe('BGT-opmaak', () => {
  // Verzonnen tekst: elke alinea, kop en dichtregel een eigen <p>.
  it('leest alinea’s, koppen en dichtregels', () => {
    const x = '<h2>Genesis 2</h2><p class="s">Kop</p><p class="p"><span class="verseNum">1 </span>Een. <span class="verseNum">2-3 </span>Twee.</p><p class="q"><span class="verseNum">4 </span>Regel a,</p><p class="q">regel b.</p><p> </p><p class="q"><span class="verseNum">5 </span>Regel c.</p>';
    expect(leesHoofdstuk(x).blokken).toEqual([
      { k: 'kop', t: 'Kop' },
      { k: 'p', v: [[1, 'Een.'], ['2-3', 'Twee.']] },
      { k: 'q', r: [[[4, 'Regel a,']], [[null, 'regel b.']]] },
      { k: 'q', r: [[[5, 'Regel c.']]] },
    ]);
  });
  it('vindt het boek via h1, de psalmkop of de bestandsnaam', () => {
    expect(leesHoofdstuk('<title>Ruth</title><h1>Ruth</h1><h2>Hoofdstuk 1</h2><p class="p"><span class="verseNum">1 </span>A.</p>')).toMatchObject({ code: 'RUT', hoofdstuk: 1 });
    expect(leesHoofdstuk('<title>Psalmen</title><p class="cl">Psalm 23</p><p class="q"><span class="verseNum">1 </span>A.</p>')).toMatchObject({ code: 'PSA', hoofdstuk: 23 });
    expect(leesHoofdstuk('<h1>Het eerste boek Kronieken</h1><h2>Hoofdstuk 1</h2><p class="p"><span class="verseNum">1 </span>A.</p>', { bestand: 'Ops/1Chr-1.html' })).toMatchObject({ code: '1CH', hoofdstuk: 1 });
    expect(uitBestand('Ops/Ps-0.html')).toBe(null);
    expect(vertalingNaam('Bijbel in Gewone Taal')).toEqual({ kort: 'BGT', telling: 'nbg' });
  });
});

import { epubKaft } from '../src/bijbeltekst.js';
describe('kaft uit een epub', () => {
  const zip = (bestanden) => new Map(Object.entries(bestanden).map(([n, t]) => [n, async () => new TextEncoder().encode(t)]));
  it('vindt de kaft via meta name="cover"', async () => {
    const b = zip({
      'Ops/boek.opf': '<package><metadata><meta name="cover" content="kaft"/></metadata><manifest><item id="kaft" href="plaatjes/voor.png" media-type="image/png"/></manifest></package>',
      'Ops/plaatjes/voor.png': 'PNG',
    });
    const kaft = await epubKaft(b);
    expect(kaft.type).toBe('image/png');
    expect(await kaft.text()).toBe('PNG');
  });
  it('vindt de kaft via cover-image', async () => {
    const b = zip({ 'boek.opf': '<manifest><item properties="cover-image" id="x" href="k.jpg"/></manifest>', 'k.jpg': 'JPG' });
    expect((await epubKaft(b)).type).toBe('image/jpeg');
  });
  it('valt terug op een bestand met cover in de naam', async () => {
    const b = zip({ 'Ops/inhoud.opf': '<manifest></manifest>', 'Ops/cover.png': 'P' });
    expect(await (await epubKaft(b)).text()).toBe('P');
  });
  it('zonder kaft: null', async () => {
    expect(await epubKaft(zip({ 'a.opf': '<manifest></manifest>', 'a.html': '<p/>' }))).toBeNull();
  });
});
