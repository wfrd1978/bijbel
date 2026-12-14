// Eén vraag per hoofdstuk om de tekst op je eigen leven toe te passen. Zelf geschreven.
// Streng: een vraag verwijst alleen naar wat duidelijk in het hoofdstuk zelf staat, zonder uitleg die niet vaststaat.
// Per boek een lijst, in volgorde van de hoofdstukken (index 0 = hoofdstuk 1).
export const VRAGEN = {
  JHN: [
    'Johannes de Doper wijst van zichzelf weg, naar Jezus. En de eerste leerlingen krijgen geen uitleg, maar een uitnodiging: ‘Kom maar kijken.’ Waar zou jij deze week willen gaan kijken?',
    'Op de bruiloft in Kana zegt Maria: ‘Doe maar wat hij zegt.’ De bedienden vullen gewone waterkruiken tot de rand. Wat is jouw gewone kruik vandaag, en durf je die te vullen zonder te weten wat er gebeurt?',
    'Nicodemus komt ’s nachts, met zijn vragen. Jezus stuurt hem niet weg. Welke vraag draag je mee die je nog nooit hardop aan God hebt gesteld?',
    'De Samaritaanse vrouw komt water halen en vindt iemand die haar hele verhaal kent en haar toch niet afwijst. Waar zoek jij je ‘water’, en wat zou levend water voor jou betekenen?',
    'Bij het bad van Betesda vraagt Jezus een man die al achtendertig jaar ziek is: ‘Wilt u gezond worden?’ Wat zou jij antwoorden als hij jou die vraag stelt over iets dat al lang vastzit?',
    'Na de toespraak over het brood haken velen af. Petrus zegt: ‘Heer, naar wie zouden we gaan?’ Wat houdt jou vast op de momenten dat geloven moeilijk is?',
    'Op het feest roept Jezus: ‘Laat wie dorst heeft bij mij komen.’ Waar heb jij op dit moment dorst naar?',
    'Jezus zegt: ‘De waarheid zal jullie bevrijden.’ Is er iets in je leven waar je liever niet eerlijk naar kijkt, terwijl de waarheid je juist zou kunnen bevrijden?',
    'De genezen man kan niet alles uitleggen, maar hij weet één ding: ‘Ik was blind en nu kan ik zien.’ Wat is het ene dat jij zeker weet over God, ook als je niet alles kunt uitleggen?',
    'De goede herder kent zijn schapen, en zij kennen zijn stem. Hoe herken jij de stem van God tussen alle andere stemmen in je week?',
    'Bij het graf van Lazarus huilt Jezus, ook al weet hij wat hij gaat doen. Wat betekent het voor jou dat God niet op afstand blijft van verdriet?',
    'Maria giet kostbare nardusolie over de voeten van Jezus, en het hele huis ruikt ernaar. Wat zou jij uit liefde willen geven, ook als anderen het verspilling vinden?',
    'Jezus wast de voeten van zijn leerlingen en zegt: ‘Doe wat ik voor jullie gedaan heb.’ Wiens voeten zou jij deze week kunnen wassen, in de vorm van een gewone, onopvallende dienst?',
    '‘Maak je niet ongerust,’ zegt Jezus, en hij belooft vrede, anders dan de wereld die geeft. Waar maak jij je nu ongerust over, en hoe zou zijn vrede daar kunnen landen?',
    'Een rank draagt vrucht door aan de wijnstok vast te blijven, niet door harder te werken. Wat helpt jou om met Jezus verbonden te blijven, en wat haalt je daar het vaakst bij weg?',
    'Jezus zegt dat zijn leerlingen het zwaar zullen hebben, maar dat hun verdriet zal veranderen in vreugde. Welk verdriet leg je vandaag bij hem neer, in de hoop op die vreugde?',
    'Jezus bidt voor zijn leerlingen, en ook voor wie later door hun woorden zou gaan geloven. Hij bidt dat ze één zijn. Met wie zou jij de verbondenheid willen herstellen of versterken?',
    'Petrus zegt drie keer dat hij Jezus niet kent, juist toen het erop aankwam. Waar herken jij jezelf in Petrus, en durf je dat eerlijk voor God neer te leggen?',
    'Aan het kruis zorgt Jezus nog voor zijn moeder en vertrouwt haar toe aan zijn leerling. Voor wie mag jij zorgen, juist nu het misschien niet goed uitkomt?',
    'Maria van Magdala herkent Jezus pas als hij haar bij haar naam noemt. En Tomas mag zijn twijfel uitspreken. Hoe zou het voor jou zijn als Jezus jou vandaag bij je naam noemt?',
    'Na zijn verloochening vraagt Jezus Petrus drie keer: ‘Heb je mij lief?’ en geeft hem opnieuw een opdracht. Waar heb jij een nieuw begin nodig, en wat zou jouw antwoord op zijn vraag zijn?',
  ],
};

export const vraagBij = (code, hoofdstuk) => VRAGEN[code]?.[hoofdstuk - 1] ?? null;
