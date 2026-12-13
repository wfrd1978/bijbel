# SPEC — Bijbel

Rustige Bijbellezer voor de iPad, als webapp op het beginscherm (PWA), online via GitHub Pages.

## Techniek

- Vite + gewoon JavaScript, geen framework (zoals Uitgelezen).
- Opslag op het apparaat (IndexedDB, database `bijbel`; voorkeuren met voorvoegsel `bijbel:`).
- Eigen vertalingen als epub inladen; de tekst blijft op het apparaat, nooit in de repository.
- Service worker `bijbel-v1`: app opent snel en werkt zonder internet.
- Licht en donker: standaard 's avonds (20:00–7:00) donker en als de iPad donker staat (`bijbel:weergave`).

## Leesplan (uitgezet)

Op 13 dec gebouwd en getest, daarna op verzoek uitgezet. Terughalen: `LEESPLAN = true` in `src/main.js`.
Alles is blijven staan:

- rooster `public/leesplan.json`: 730 dagen, per dag `{ d, ot, nt }` met de gedeelten als tekst ('Genesis 1-2'), uit Uitgelezen zonder podcast;
- `src/leesplan.js`: voortgang in de database onder `leesplan` (`{ '12': { ot: '2026-12-13', nt: true } }`; `true` = gelezen zonder datum, via 'Ik ben bij dag N'), afvinken, de dag van nu (een vandaag voltooide dag blijft tot morgen staan), en welke hoofdstukken bij een gedeelte horen in de telling van de vertaling (Joël en Maleachi);
- in `src/main.js`: de knop Leesplan op de startpagina, het vak onder de tekst in de lezer ('Gelezen, verder met …' of 'Voltooi dag N', daarna terug naar het Leesplan), en de pagina `#/leesplan` (dagen per dertig, rondjes om af te vinken, opent bij de laatst afgevinkte dag);
- de voortgang op de iPad is niet gewist en gaat mee in de backup.

## Logboek

| Datum | Wat |
|-------|-----|
| 2026-12-13 | Stap 1: lege app met logo (groen, crèmekleurig boek met kruis en gouden legger), uitleg 'Zet op beginscherm' in Safari, versie onderaan — getest en goed |
| 2026-12-13 | Stap 2 (ter test): eerste vertaling inladen vanaf het welkomstscherm (epub; de lezer uit Uitgelezen: `src/epub.js`, `src/bijbeltekst.js`, `src/bijbel.js`). Startpagina met Verder lezen, zoeken ('jes 58', `src/zoek.js`), Oude/Nieuwe Testament als tegels; boekpagina met hoofdstukken; lezer met grote letter (Iowan Old Style), letters groter/kleiner (`bijbel:letter`), vegen of pijltjestoetsen om te bladeren, knoppen Vorig/Volgend; vertaling kiezen in een venster; pagina Vertalingen (toevoegen, kiezen, verwijderen) en Weergave (licht/donker). Leesplek in `bijbel:leesplek` — getest en goed |
| 2026-12-13 | Stap 3 (getest en goed): aantekeningen (`src/aantekeningen.js`, sleutel `aantekeningen` in de database, zelfde vorm als in Uitgelezen). Tik op verzen (aaneengesloten, gouden markering) en '+ Aantekening', of '+ Bij dit hoofdstuk'; schrijven op een eigen scherm zoals Notities (`src/notitie.js`, opmaak vet/cursief/onderstreept als Markdown, `src/opmaak.js`). Verzen met een aantekening: gouden stippellijn. Liggend op de iPad staan de aantekeningen rechts naast de tekst, staand eronder. Overzicht `#/aantekeningen` (knop rechtsboven op de startpagina): zoeken, volgorde Bijbel of Nieuwste (`bijbel:aantVolgorde`), het vers zelf uit de vertaling waarin je leest, wijzigen en verwijderen (eerst een vraag). Verwijderde aantekeningen worden onthouden (`aantekeningenWeg`: id en moment) voor het samenvoegen in stap 4 |
| 2026-12-13 | Naast elkaar lezen (ter test): in het vertalingvenster een schakelaar 'Naast elkaar lezen'; vink twee of drie vertalingen aan en Klaar. De lezer toont per vers een rij met de vertalingen in kolommen (afkortingen bovenaan, blijven staan bij scrollen; `src/naast.js`, keuze in `bijbel:naast`). De vertaling waarin je leest staat links. Tik op een vers voor een aantekening; de aantekeningen staan dan onder de tekst |
| 2026-12-13 | Vertalingen aanvinken (ter test): het vertalingvenster heeft geen schakelaar meer; je vinkt vertalingen aan (hooguit drie, minstens één). Eén aangevinkt: daarin lezen; twee of drie: per vers naast elkaar (`bijbel:naast`). Verder waar je was (ter test): de app onthoudt de laatste pagina (`bijbel:laatstePagina`) en in de lezer het vers bovenaan (`vers` in `bijbel:leesplek`); open je de app opnieuw, dan ga je daar verder. Op de startpagina gebleven: de app opent op de startpagina |
| 2026-12-13 | Volgorde van de boeken (ter test): onder de schakelaar Oude/Nieuwe Testament de knopjes Bijbel, A–Z en Laatst gelezen (keuze onthouden, `bijbel:sortering`). Bij Laatst gelezen eerst de boeken die je opende, nieuwste bovenaan, met 'vandaag', 'gisteren' of de datum; daarna de rest in Bijbelvolgorde. Wanneer je een boek opende staat in `bijbel:gelezenOp` |
| 2026-12-13 | Stap 3, naast elkaar lezen, verder waar je was en volgorde van de boeken — getest en goed |
| 2026-12-13 | Leesplan (ter test): rooster `public/leesplan.json` (730 dagen, uit Uitgelezen, zonder podcast), `src/leesplan.js` (voortgang in de database onder `leesplan`, zelfde vorm als in Uitgelezen; alleen op dit apparaat, niet uitgewisseld). Kaartje bovenaan de startpagina: Dag N van 730, balk, de twee gedeelten (tik om te lezen; bij een versbereik springt de lezer naar het eerste vers) en '✓ Dag N gelezen (ergens anders)'; na voltooien een smalle balk met 'Morgen dag N+1'. In de lezer aan het eind van een gedeelte: 'Gelezen, verder met …' of 'Voltooi dag N' (rekening houdend met de telling bij Joël en Maleachi). Pagina `#/leesplan`: aantal gelezen dagen, 'Ik ben bij dag N' (dagen ervoor gelezen, zonder datum), dagen per dertig met rondje om af te vinken. Het plan loopt op dagen, niet op de kalender |
| 2026-12-13 | Leesplan kleiner (ter test): het groene kaartje op de startpagina is vervangen door een knop 'Leesplan' naast de vertalingknop (omlijnd, zelfde vorm). De pagina Leesplan opent bij het blok met de laatst afgevinkte dag en scrolt ernaartoe (licht goud gemarkeerd). Na 'Voltooi dag N' in de lezer ga je terug naar het Leesplan |
| 2026-12-13 | Meer witruimte (ter test): Verder lezen en de schakelaar Oude/Nieuwe Testament liepen staand op de iPad van rand tot rand; nu dezelfde marge als de rest. Het leesplanvak in de lezer staat onder de tekst in dezelfde kolom (liggend niet meer midden over tekst en aantekeningen) |
| 2026-12-13 | Instellingenknop (ter test): het icoontje rechtsboven leek op een zon; nu een tandwiel. De pagina erachter heet Instellingen (vertalingen en weergave) |
| 2026-12-13 | Leesplan, meer witruimte en tandwiel — getest en goed |
| 2026-12-13 | Stap 5 backup (ter test): blok Backup op de pagina Instellingen (`src/backup.js`). 'Maak backup' maakt `bijbel-backup-JJJJ-MM-DD.json` met aantekeningen, verwijderde aantekeningen, leesplan en voorkeuren (`bijbel:…`), en opent het deelmenu (bewaren in Bestanden, iCloud Drive, AirDrop); moment in `bijbel:laatsteBackup`. 'Zet backup terug' controleert het bestand, vraagt eerst en voegt dan samen: aantekeningen per id (nieuwste blijft, wat later verwijderd is dan gewijzigd blijft weg), gelezen leesplandagen komen erbij, voorkeuren worden die uit de backup. Er wordt nooit iets overschreven of gewist dat niet als verwijderd is onthouden. De Bijbeltekst gaat niet mee |
| 2026-12-13 | Leesplan uitgezet (op verzoek): geen knop meer op de startpagina, geen vak in de lezer, `#/leesplan` gaat naar de startpagina. Code, rooster en voortgang blijven bewaard (zie 'Leesplan (uitgezet)'). Stap 5 nog niet online |
| 2026-12-13 | Online gezet zonder leesplan en zonder backup: het blok Backup op Instellingen staat uit (`BACKUP = false`), de code in `src/backup.js` blijft bewaard |
| 2026-12-13 | Controle veiligheid, privacy en bouw: in orde. Daarna dichtgezet: de beveiligingsregel staat alleen nog verbindingen met het eigen adres toe (`connect-src 'self'`), en de ongebruikte links naar bible.com (uit Uitgelezen) zijn opgeruimd |
| 2026-12-13 | Telefoon (ter test): teksten noemen het apparaat waarop de app draait ('deze iPhone', 'deze iPad', anders 'dit apparaat'; ook 'Zoals de iPhone' bij Weergave). Op een smal scherm (tot 600 px) wordt de kop niet meer afgekapt: past hij niet, dan gaan de knoppen naar een tweede regel; in de lezer een kleinere titel zodat korte boeknamen op één regel passen. Naast elkaar lezen op de telefoon: per vers de vertalingen onder elkaar, elk met de afkorting erboven, in plaats van smalle kolommen. Op de iPad verandert niets |
| 2026-12-13 | Geschikt voor de iPhone — getest en goed |
| 2026-12-13 | Huisje in de lezer (ter test): linksboven naast de terugpijl een knop met een huisje, die direct naar de startpagina (Oude en Nieuwe Testament) gaat. De terugpijl gaat nog steeds naar de hoofdstukken van het boek. Op de telefoon zijn de knoppen in de lezer iets kleiner (40 px), zodat alles op één regel past |
| 2026-12-13 | Verder lezen als kaart (ter test): in plaats van de groene balk een lichte kaart als een stukje bladzijde, met een gouden rand links. Bovenaan 'Verder lezen' en de vertaling, dan de eerste zinnen vanaf het vers waar je was (in de leesletter, met versnummer, hooguit vier regels; afgebroken aan het eind van een zin, `tekstVanaf` in `src/bijbeltekst.js`), onderaan de plek ('Johannes 1:4') en een rond pijltje. Tik op de kaart om daar verder te lezen. Ook in donker |
| 2026-12-13 | Verder lezen als kaart: geen verbetering, teruggezet naar de groene balk |
| 2026-12-13 | Zoeken als vergrootglas (ter test): de zoekbalk is weg; in de knoppenrij rechtsboven op de startpagina een rond vergrootglas (vóór de vertalingknop). Tik erop: het zoekveld verschijnt onder de kop en je kunt meteen typen (knop wordt groen). Nog eens tikken sluit en wist het zoeken. Tijdens het zoeken verdwijnt Verder lezen, zodat alleen de zoekresultaten te zien zijn; de knop 'Lees …' is even breed als de rest |
