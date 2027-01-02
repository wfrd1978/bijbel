# CLAUDE.md — Bijbel

Lees dit bestand en `SPEC.md` aan het begin van elke sessie.

## Wat dit is

Een aparte, rustige Bijbellezer voor de iPad van de eigenaar (ook gebruikt op een iPhone), met eigen aantekeningen.
Adres: https://wfrd1978.github.io/bijbel/. Gebouwd vanuit het Bijbeldeel van de boeken-app
'Uitgelezen' (repository `boeken-app`). Het leesplan 'De Bijbel in twee jaar' zet je aan of uit in Instellingen
(`bijbel:leesplanAan`); vormgeving van de kaart en de pagina zoals in Uitgelezen (zie SPEC.md, 'Leesplan').
Kleuren: wit en lichtgrijs zoals Uitgelezen, groen en goud als accent. Lettertype overal het systeemlettertype zoals Uitgelezen (`--letterfam`), ook voor de Bijbeltekst.
De eigenaar is geen programmeur: eenvoud gaat boven features.

## Werkafspraken

1. **Kleine stappen.** Eén stap = één zichtbaar resultaat dat de eigenaar op zijn iPad kan testen. Begin elke stap met één zin: wat we bouwen en hoe hij het test.
2. **De eigenaar test zelf** (maximaal drie handelingen). Pas als hij zegt dat het werkt, is de stap klaar.
3. **Git-commit na elke werkende stap**, in duidelijk Nederlands.
4. **Uitleg in gewoon Nederlands**, zonder vakjargon.
5. **Data is heilig.** Nooit iets aan de opslag wijzigen zonder te waarschuwen en eerst een backup te laten maken.
6. **Spec bijhouden** in `SPEC.md`, in dezelfde commit.
7. **Geen metadata onder antwoorden.**
8. **Anoniem committen.** De repository is openbaar. Commits altijd als `boeken-app <345948944+wfrd1978@users.noreply.github.com>`. Geen namen, mailadressen of persoonlijke gegevens in de code of de bestanden.
9. **Direct online.** Sinds 13 dec mag elke kleine stap direct op `main` (en dus online) zodra de tests slagen; niet eerst vragen. Wel melden wat er online staat en hoe hij het test.
10. Geen betaalde diensten of API-sleutels zonder expliciete toestemming.
11. **Auteursrecht.** Bijbelteksten en epub-bestanden komen nooit in de repository (de epubs bevatten bovendien een watermerk met de naam van de eigenaar). De tekst staat alleen op het apparaat. Tests gebruiken verzonnen tekst.

## Samenwonen met Uitgelezen en Boeken

Alle apps staan op wfrd1978.github.io en delen dus dezelfde browseropslag. Daarom:

- eigen database: `bijbel` (Uitgelezen gebruikt `boeken`, de deelbare app `boeken-gedeeld`);
- eigen voorkeuren: alles met voorvoegsel `bijbel:` (nooit zonder voorvoegsel in `localStorage`);
- eigen service-worker-opslag: namen beginnen met `bijbel-`, en de app ruimt alleen `bijbel-…` op.

## Stappenplan

| Stap | Resultaat om te testen |
|------|------------------------|
| 1 | ~~Lege app online, op de iPad op het beginscherm te zetten~~ — getest en goed (13 dec) |
| 2 | ~~Vertalingen inladen (epub) en lezen: boeken, hoofdstukken, zoeken, wisselen van vertaling, ruim opgemaakt voor de iPad~~ — getest en goed (13 dec) |
| 3 | ~~Aantekeningen bij verzen: schrijven zoals in Notities, overzicht, wijzigen en verwijderen~~ — getest en goed (13 dec) |
| 3b | ~~Twee of drie vertalingen naast elkaar lezen, door aanvinken in het vertalingvenster~~ — getest en goed (13 dec) |
| 3c | ~~Verder waar je was: na het openen van de app dezelfde pagina en hetzelfde vers~~ — getest en goed (13 dec) |
| 3d | ~~Volgorde van de boeken: Bijbel, A–Z of Laatst gelezen~~ — getest en goed (13 dec) |
| 3e | ~~Leesplan De Bijbel in twee jaar: knop Leesplan bovenaan de startpagina (geen kaartje meer), afvinken in de lezer, pagina Leesplan die opent bij de laatst afgevinkte dag, met 'Ik ben bij dag N'~~ — getest en goed; nu aan/uit in Instellingen, opmaak als in Uitgelezen (ter test, 13 dec) |
| 4 | ~~Aantekeningen uitwisselen met Uitgelezen~~ — vervallen (13 dec): houd het simpel, alleen de backup. De knop 'Ophalen uit Uitgelezen' is uit de app gehaald; de code (`leesUitgelezen`, `zetUitgelezenTerug` in `src/backup.js`) blijft bewaard |
| 5 | Backup van de hele app (aantekeningen, leesplan en voorkeuren; de Bijbeltekst niet): maken via het deelmenu, terugzetten door samen te voegen; aan (13 dec); backup maken getest en goed (14 dec); ophalen uit Uitgelezen is er weer uit |
| 6 | Uitleg bij de eerste keer openen (rondleiding van een paar schermen): hoe de app werkt (lezen, bladeren, zoeken, aantekeningen, naast elkaar lezen, Aa, backup) en meteen kiezen: standaardvertaling, meedoen met het leesplan, licht/donker. Eén keer te zien (onthouden in `bijbel:uitlegGezien`), later terug te halen via Instellingen. Ook wie de app al gebruikt krijgt hem de volgende keer één keer te zien — gebouwd (ter test, 13 dec) |

**Koppeling met Notitie** (2 jan 2027, ter test): aantekeningen gaan vanzelf en versleuteld naar de app Notitie, na eenmalig koppelen in Instellingen. Zie SPEC.md. De bestanden in `src/koppeling/` zijn gedeeld met Notitie en Uitgelezen: wijzig ze overal tegelijk.

**Apparaten gelijk houden** (2 jan 2027, ter test): schakelaar in Instellingen, op elk apparaat aan te zetten na een backup. Werkt via de koppeling met Notitie. Code in `src/gelijk.js`, zie SPEC.md.

## Backup (stap 5): stand en gedachten

Gebouwd in `src/backup.js`, sinds 13 dec aan (`BACKUP = true`). Terugzetten kan pas na een backup van vandaag. Statistiek (`statistiek`) en leesmomenten (`leesmomenten`, `src/statistiek.js`) gaan mee en worden samengevoegd.
Keuzes: één JSON-bestand (`soort: 'bijbel-backup'`) via het deelmenu; terugzetten voegt altijd samen,
nooit overschrijven (dezelfde regels als stap 4, zodat `voegAantekeningenSamen` daar hergebruikt kan
worden). Alleen voorkeuren worden vervangen. De leesplanvoortgang gaat mee, ook als het leesplan uit
staat, zodat er niets verloren gaat. Herinnering op de startpagina als de laatste backup 30 dagen of langer geleden is (of er nooit een was) en er aantekeningen of markeringen zijn; hooguit één keer per maand gevraagd: de vraag staat er de dag waarop hij verschijnt (tot 'Later'), daarna pas weer na 30 dagen (`bijbel:backupGevraagd`, gaat niet mee in de backup). Backup maken via het deelmenu is getest en werkt (14 dec).

## Aantekeningen uitwisselen (plan voor stap 4)

Zelfde vorm als in Uitgelezen: `{ id, code, hoofdstuk, vers, tekst, datum, gewijzigd?, vertaling? }`.
Samenvoegen per `id`: nieuw erbij, bij beide de nieuwste (`gewijzigd` of `datum`) houden. Verwijderen
moet worden onthouden (lijst met gewiste id's en datum), anders komt een gewiste aantekening terug.
Bestand via het deelmenu (AirDrop, iCloud Drive). Nooit alles overschrijven.
