# Tijdelijk hulpje: zoekt per regel van vragen.txt op Wikimedia Commons naar het schilderij
# en noteert per gevonden bestand licentie, maker, datum, titel en afbeeldingsadres. Rustig: één verzoek per paar seconden.
import json, re, time, urllib.request, urllib.parse
API = 'https://commons.wikimedia.org/w/api.php'
KOP = {'User-Agent': 'bijbel-kunstcheck/1.0 (GitHub Actions)'}
def vraag(p):
    for poging in range(4):
        try:
            time.sleep(3)
            u = API + '?' + urllib.parse.urlencode({**p, 'format': 'json'})
            return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=KOP), timeout=30))
        except Exception as e:
            print('opnieuw', e); time.sleep(20)
    return {}
kaal = lambda v: re.sub(r'\s+', ' ', re.sub('<[^>]+>', '', v or '')).strip()[:160]
uit = []
for regel in open('.github/kunst/vragen.txt', encoding='utf-8'):
    if not regel.strip(): continue
    code, h, vers, titel, maker, q = regel.rstrip('\n').split('|')
    zoek = vraag({'action': 'query', 'list': 'search', 'srsearch': q, 'srnamespace': 6, 'srlimit': 5})
    namen = [r['title'] for r in zoek.get('query', {}).get('search', [])]
    kandidaten = []
    if namen:
        info = vraag({'action': 'query', 'titles': '|'.join(namen), 'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': 1280})
        for p in info.get('query', {}).get('pages', {}).values():
            if 'imageinfo' not in p: continue
            ii = p['imageinfo'][0]; m = ii.get('extmetadata', {})
            g = lambda k: kaal(m.get(k, {}).get('value'))
            kandidaten.append({'bestand': p['title'], 'licentie': g('LicenseShortName'), 'maker': g('Artist'), 'datum': g('DateTimeOriginal'),
                               'titel': g('ObjectName'), 'omschrijving': g('ImageDescription'), 'breed': ii.get('width'), 'hoog': ii.get('height'),
                               'beeld': (ii.get('thumburl') or ii.get('url', '')).split('?')[0], 'pagina': ii.get('descriptionurl')})
    uit.append({'code': code, 'hoofdstuk': int(h), 'vers': vers, 'titel': titel, 'maker': maker, 'zoek': q, 'kandidaten': kandidaten})
    print(code, h, titel, '->', len(kandidaten))
json.dump(uit, open('.github/kunst/uitkomst.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
