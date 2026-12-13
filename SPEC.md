# SPEC — Bijbel

Rustige Bijbellezer voor de iPad, als webapp op het beginscherm (PWA), online via GitHub Pages.

## Techniek

- Vite + gewoon JavaScript, geen framework (zoals Uitgelezen).
- Opslag op het apparaat (IndexedDB, database `bijbel`; voorkeuren met voorvoegsel `bijbel:`).
- Eigen vertalingen als epub inladen; de tekst blijft op het apparaat, nooit in de repository.
- Service worker `bijbel-v1`: app opent snel en werkt zonder internet.
- Licht en donker: standaard 's avonds (20:00–7:00) donker en als de iPad donker staat (`bijbel:weergave`).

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
