// Bijbelboeken, verwijzingen ('Genesis 1', 'Handelingen 8: 26-40'), telling en bladeren.

// Boeken van de Bijbel naar hun afkortingen (de gangbare drieletter-codes).
const BOEKEN = {
  genesis: 'GEN', exodus: 'EXO', leviticus: 'LEV', numeri: 'NUM', deuteronomium: 'DEU', jozua: 'JOS',
  richteren: 'JDG', richters: 'JDG', rechters: 'JDG', ruth: 'RUT', '1 samuel': '1SA', '2 samuel': '2SA',
  '1 koningen': '1KI', '2 koningen': '2KI', '1 kronieken': '1CH', '2 kronieken': '2CH', ezra: 'EZR',
  nehemia: 'NEH', ester: 'EST', esther: 'EST', job: 'JOB', psalmen: 'PSA', psalm: 'PSA', spreuken: 'PRO',
  prediker: 'ECC', hooglied: 'SNG', jesaja: 'ISA', jeremia: 'JER', klaagliederen: 'LAM', ezechiel: 'EZK',
  daniel: 'DAN', hosea: 'HOS', joel: 'JOL', amos: 'AMO', obadja: 'OBA', jona: 'JON', micha: 'MIC',
  nahum: 'NAM', habakuk: 'HAB', sefanja: 'ZEP', zefanja: 'ZEP', haggai: 'HAG', zacharia: 'ZEC', maleachi: 'MAL',
  matteus: 'MAT', mattheus: 'MAT', marcus: 'MRK', markus: 'MRK', lucas: 'LUK', lukas: 'LUK', johannes: 'JHN',
  handelingen: 'ACT', romeinen: 'ROM', '1 korintiers': '1CO', '2 korintiers': '2CO', galaten: 'GAL',
  efeziers: 'EPH', filippenzen: 'PHP', kolossenzen: 'COL', '1 tessalonicenzen': '1TH', '2 tessalonicenzen': '2TH',
  '1 timoteus': '1TI', '2 timoteus': '2TI', titus: 'TIT', filemon: 'PHM', hebreeen: 'HEB', jakobus: 'JAS',
  '1 petrus': '1PE', '2 petrus': '2PE', '1 johannes': '1JN', '2 johannes': '2JN', '3 johannes': '3JN',
  judas: 'JUD', openbaring: 'REV',
};

export function boekCode(naam) {
  const kaal = naam
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/th/g, 't')
    .replace(/\s+/g, ' ')
    .trim();
  return BOEKEN[kaal] ?? BOEKEN[kaal.replace(/t/g, 'th')] ?? '';
}

// 'Leviticus 11, 12' -> twee hoofdstukken; 'Handelingen 8: 26-40' -> één hoofdstuk met verzen;
// 'Genesis 4-5' -> twee hoofdstukken. Uitkomst: [{ boek, code, hoofdstuk, verzen, tekst }].
export function delen(gedeelte) {
  const uit = [];
  let boek = '';
  for (const stuk of String(gedeelte ?? '').split(/\s*[,;]\s*|\s+en\s+/)) {
    const m = stuk.trim().match(/^((?:[1-3]\s*)?[A-Za-zÀ-ÿ]+(?:\s+[A-Za-zÀ-ÿ]+)?)?\s*(\d+)(?:\s*:\s*(\d+(?:\s*-\s*\d+)?))?(?:\s*-\s*(\d+))?$/);
    if (!m) continue;
    if (m[1]) boek = m[1].replace(/\s+/g, ' ').trim();
    const code = boekCode(boek);
    if (!code) continue;
    const van = Number(m[2]);
    const tot = m[4] && !m[3] ? Number(m[4]) : van;
    for (let h = van; h <= tot; h++) {
      const verzen = h === van && m[3] ? m[3].replace(/\s+/g, '') : '';
      uit.push({ boek, code, hoofdstuk: h, verzen, tekst: `${boek} ${h}${verzen ? `: ${verzen}` : ''}` });
    }
  }
  return uit;
}

// Het rooster volgt de telling van de BasisBijbel. De NBV en de BGT (NBG) tellen bij Joël en
// Maleachi anders: Joël 2:28-32 is daar Joël 3, Joël 3 is Joël 4, en Maleachi 4 is Maleachi 3:19-24.
export function naarTelling(stukken, telling) {
  if (telling !== 'nbg') return stukken;
  const uit = [];
  for (const d of stukken) {
    if (d.code === 'JOL' && d.hoofdstuk === 2 && !d.verzen) uit.push({ ...d }, { ...d, hoofdstuk: 3 });
    else if (d.code === 'JOL' && d.hoofdstuk === 3) uit.push({ ...d, hoofdstuk: 4 });
    else if (d.code === 'MAL' && d.hoofdstuk === 4) uit.push({ ...d, hoofdstuk: 3, verzen: '19-24' });
    else uit.push({ ...d });
  }
  // Maleachi 3 en 4 samen is in de NBG-telling gewoon het hele hoofdstuk 3.
  const samen = [];
  for (const d of uit) {
    const vorige = samen.at(-1);
    if (vorige && vorige.code === d.code && vorige.hoofdstuk === d.hoofdstuk) vorige.verzen = '';
    else samen.push(d);
  }
  return samen.map((d) => ({ ...d, tekst: `${d.boek} ${d.hoofdstuk}${d.verzen ? `: ${d.verzen}` : ''}` }));
}

// Waar staat een vers in de andere telling (zie naarTelling)? { hoofdstuk, vers }, of null als het over de
// grens van twee hoofdstukken heen valt.
const VERSCHIL = { JOL: [[2, 28, 32, 3, 1], [3, 1, 99, 4, 1]], MAL: [[4, 1, 6, 3, 19]] }; // bb: hoofdstuk, van, tot; nbg: hoofdstuk, vanaf
export function andereTelling({ code, hoofdstuk, vers }, van, naar) {
  if (van === naar || !VERSCHIL[code]) return { hoofdstuk, vers };
  const schuif = (n) => {
    for (const [h, a, b, h2, a2] of VERSCHIL[code]) {
      if (van === 'bb' && hoofdstuk === h && n >= a && n <= b) return [h2, n - a + a2];
      if (van === 'nbg' && hoofdstuk === h2 && n >= a2 && n <= a2 + b - a) return [h, n - a2 + a];
    }
    return [hoofdstuk, n];
  };
  const [a, b] = [schuif(Number(vers.split('-')[0])), schuif(Number(vers.split('-').at(-1)))];
  return a[0] === b[0] ? { hoofdstuk: a[0], vers: a[1] === b[1] ? `${a[1]}` : `${a[1]}-${b[1]}` } : null;
}

// Valt dit vers binnen '26-40' (of is er geen bereik)?
// Een vers kan ook samen genummerd zijn ('1-2'): dan telt het als het bereik overlapt.
export function inBereik(vers, verzen) {
  if (!verzen) return true;
  const [van, tot = van] = verzen.split('-').map(Number);
  const [a, b = a] = String(vers).split('-').map(Number);
  return b >= van && a <= tot;
}

// Alle boeken in de gewone volgorde, met hun naam zoals de NBV ze schrijft.
export const BIJBELBOEKEN = [
  ['GEN', 'Genesis'], ['EXO', 'Exodus'], ['LEV', 'Leviticus'], ['NUM', 'Numeri'], ['DEU', 'Deuteronomium'],
  ['JOS', 'Jozua'], ['JDG', 'Rechters'], ['RUT', 'Ruth'], ['1SA', '1 Samuel'], ['2SA', '2 Samuel'],
  ['1KI', '1 Koningen'], ['2KI', '2 Koningen'], ['1CH', '1 Kronieken'], ['2CH', '2 Kronieken'], ['EZR', 'Ezra'],
  ['NEH', 'Nehemia'], ['EST', 'Ester'], ['JOB', 'Job'], ['PSA', 'Psalmen'], ['PRO', 'Spreuken'], ['ECC', 'Prediker'],
  ['SNG', 'Hooglied'], ['ISA', 'Jesaja'], ['JER', 'Jeremia'], ['LAM', 'Klaagliederen'], ['EZK', 'Ezechiël'],
  ['DAN', 'Daniël'], ['HOS', 'Hosea'], ['JOL', 'Joël'], ['AMO', 'Amos'], ['OBA', 'Obadja'], ['JON', 'Jona'],
  ['MIC', 'Micha'], ['NAM', 'Nahum'], ['HAB', 'Habakuk'], ['ZEP', 'Sefanja'], ['HAG', 'Haggai'], ['ZEC', 'Zacharia'],
  ['MAL', 'Maleachi'],
  ['MAT', 'Matteüs'], ['MRK', 'Marcus'], ['LUK', 'Lucas'], ['JHN', 'Johannes'], ['ACT', 'Handelingen'],
  ['ROM', 'Romeinen'], ['1CO', '1 Korintiërs'], ['2CO', '2 Korintiërs'], ['GAL', 'Galaten'], ['EPH', 'Efeziërs'],
  ['PHP', 'Filippenzen'], ['COL', 'Kolossenzen'], ['1TH', '1 Tessalonicenzen'], ['2TH', '2 Tessalonicenzen'],
  ['1TI', '1 Timoteüs'], ['2TI', '2 Timoteüs'], ['TIT', 'Titus'], ['PHM', 'Filemon'], ['HEB', 'Hebreeën'],
  ['JAS', 'Jakobus'], ['1PE', '1 Petrus'], ['2PE', '2 Petrus'], ['1JN', '1 Johannes'], ['2JN', '2 Johannes'],
  ['3JN', '3 Johannes'], ['JUD', 'Judas'], ['REV', 'Openbaring'],
];
export const EERSTE_NT = 'MAT';
export const boekNaam = (code) => BIJBELBOEKEN.find(([c]) => c === code)?.[1] ?? code;

// Het hoofdstuk ervoor of erna, ook over de grens van een boek heen.
// aantallen: { GEN: 50, ... } (hoeveel hoofdstukken elk boek in deze Bijbel heeft).
export function buurHoofdstuk(code, nr, stap, aantallen) {
  const codes = BIJBELBOEKEN.map(([c]) => c).filter((c) => aantallen[c]);
  let i = codes.indexOf(code);
  if (i < 0) return null;
  let h = nr + stap;
  if (h < 1) {
    if (--i < 0) return null;
    h = aantallen[codes[i]];
  } else if (h > aantallen[codes[i]]) {
    if (++i >= codes.length) return null;
    h = 1;
  }
  return { code: codes[i], hoofdstuk: h, boek: boekNaam(codes[i]) };
}

// Hoeveel hoofdstukken elk boek heeft in de BasisBijbel (gewone telling: Joël 3, Maleachi 4).
// Voor De Bijbel zonder eigen epub: dan opent elk hoofdstuk de BasisBijbel in een venster.
export const HOOFDSTUKKEN_BB = Object.fromEntries(
  BIJBELBOEKEN.map(([c], i) => [c, [50, 40, 27, 36, 34, 24, 21, 4, 31, 24, 22, 25, 29, 36, 10, 13, 10, 42, 150, 31, 12, 8, 66, 52, 5, 48, 12, 14, 3, 9, 1, 4, 7, 3, 3, 3, 2, 14, 4,
    28, 16, 24, 21, 28, 16, 16, 13, 6, 6, 4, 4, 5, 3, 6, 4, 3, 1, 13, 5, 5, 3, 5, 1, 1, 1, 22][i]])
);

// De delen van de Bijbel, voor kopjes boven de boeken (bij de volgorde 'Bijbel'): het eerste boek van elk deel.
export const DELEN = [
  ['GEN', 'De wet'],
  ['JOS', 'Geschiedenis'],
  ['JOB', 'Poëzie en wijsheid'],
  ['ISA', 'Grote profeten'],
  ['HOS', 'Kleine profeten'],
  ['MAT', 'Evangeliën'],
  ['ACT', 'Handelingen'],
  ['ROM', 'Brieven van Paulus'],
  ['HEB', 'Andere brieven'],
  ['REV', 'Openbaring'],
];
