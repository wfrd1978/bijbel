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
| 2026-12-13 | Stap 2 (ter test): eerste vertaling inladen vanaf het welkomstscherm (epub; de lezer uit Uitgelezen: `src/epub.js`, `src/bijbeltekst.js`, `src/bijbel.js`). Startpagina met Verder lezen, zoeken ('jes 58', `src/zoek.js`), Oude/Nieuwe Testament als tegels; boekpagina met hoofdstukken; lezer met grote letter (Iowan Old Style), letters groter/kleiner (`bijbel:letter`), vegen of pijltjestoetsen om te bladeren, knoppen Vorig/Volgend; vertaling kiezen in een venster; pagina Vertalingen (toevoegen, kiezen, verwijderen) en Weergave (licht/donker). Leesplek in `bijbel:leesplek` |
