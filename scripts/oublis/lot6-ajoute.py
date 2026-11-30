import json, os, re, shutil, unicodedata, collections, openpyxl
from PIL import Image
S = os.path.dirname(os.path.abspath(__file__))
os.chdir('C:/Users/soeti/Desktop/cardgamepriv/.wt-master')
exec(re.search(r'def slug\(s\):\n    return.*\n', open(S + '/img6.py', encoding='utf8').read())[0])

meta = json.load(open(S + '/meta6.json', encoding='utf8'))  # [no, nom, étoiles, album, art|None]
assert len(meta) == 225
famille = {r[2]: r[3] for r in openpyxl.load_workbook('C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-6-albums-notes-hugo.xlsx', data_only=True).worksheets[0].iter_rows(min_row=2, values_only=True) if r[1]}
# libellé -> (id, code, libellé anglais)
ALB = {'Kingdom': ('kingdom-manga', 'KGD', 'Kingdom'), 'Gundam': ('gundam', 'GDM', 'Gundam'), 'Fate': ('fate', 'FTE', 'Fate'),
       'Puella Magi Madoka Magica': ('madoka-magica', 'MDK', 'Puella Magi Madoka Magica'), 'Initial D': ('initial-d', 'IND', 'Initial D'),
       'Moi, moche et méchant & Minions': ('moi-moche-et-mechant', 'MMM', 'Despicable Me & Minions'), 'Bambi': ('bambi', 'BMB', 'Bambi'),
       'Les 101 Dalmatiens': ('les-101-dalmatiens', 'DLM', '101 Dalmatians'), "Winnie l'ourson": ('winnie-l-ourson', 'WNP', 'Winnie-the-Pooh'),
       "L'Étrange Noël de M. Jack": ('l-etrange-noel-de-m-jack', 'NBC', 'The Nightmare Before Christmas'),
       'KPop Demon Hunters': ('kpop-demon-hunters', 'KDH', 'KPop Demon Hunters'), 'Hazbin Hotel': ('hazbin-hotel', 'HZB', 'Hazbin Hotel'),
       'K-On!': ('k-on', 'KON', 'K-On!'), 'Claymore': ('claymore', 'CLY', 'Claymore'), 'Kakegurui': ('kakegurui', 'KKG', 'Kakegurui'),
       'Saiki Kusuo': ('saiki-kusuo', 'SKI', 'The Disastrous Life of Saiki K.'), 'Reborn!': ('reborn', 'RBN', 'Reborn!'),
       'Coraline': ('coraline', 'CRL', 'Coraline'), 'La Planète des singes': ('la-planete-des-singes', 'PDS', 'Planet of the Apes'),
       'Le Grinch': ('le-grinch', 'GRN', 'The Grinch'), 'Marsupilami': ('marsupilami', 'MSP', 'Marsupilami'),
       'WandaVision': ('wandavision', 'WDV', 'WandaVision'), 'The Punisher': ('the-punisher', 'PNS', 'The Punisher')}
GROUP = {'Animé': 'anime', 'Film': 'films', 'Série': 'series', 'Dessin animé': 'dessins'}
# albums entièrement sans image : pas publiés, sauf les cartes demandées par Hugo
avec = {m[3] for m in meta if m[4]}
FORCE = {("L'Étrange Noël de M. Jack", 'Jack Skellington'), ('KPop Demon Hunters', 'Rumi')}
# images écartées (dessins des livres d'origine / couverture) : carte créée avec son nom seul
ECARTEES = {('Bambi', 'Bambi'), ("Winnie l'ourson", "Winnie l'ourson"), ("Winnie l'ourson", 'Tigrou'), ("Winnie l'ourson", 'Bourriquet'), ("Winnie l'ourson", 'Porcinet'), ('Coraline', 'Coraline Jones')}
garde = [m for m in meta if m[3] in avec or (m[3], m[1]) in FORCE]
reporte = [m for m in meta if m not in garde]
print('albums vides reportes :', sorted({m[3] for m in meta if m[3] not in avec}))
assert len(garde) + len(reporte) == 225
albums = []
for m in garde:
    if m[3] not in albums:
        albums.append(m[3])

b = 'donnees/base/Etoiles-8.xlsx'
wb = openpyxl.load_workbook(b)
ws = wb['Cartes']
inbase = {row[4].value for row in ws.iter_rows(min_row=2)}
catalogue = json.load(open('.cache/v58.json', encoding='utf8'))
raw = json.load(open('.cache/brut-avant6.json', encoding='utf8'))
codes = {s.get('code') for s in catalogue['subs']} | {s.get('code') for s in raw['subs']}
subids = {s['id'] for s in catalogue['subs']} | {s['id'] for s in raw['subs']}
taken = inbase | {c['id'] for c in catalogue['cards']} | {c['id'] for c in raw['cards']} | set(json.load(open('scripts/data/purged-ids.json', encoding='utf8')))
srv = open('convex/purgedCards.ts', encoding='utf8').read() + open('src/core/sets/curation.ts', encoding='utf8').read()

# 1. nouveaux albums
f = 'scripts/make-etoiles.py'
t = open(f, encoding='utf8', newline='').read()
nl = '\r\n' if '\r\n' in t else '\n'
a = "    'transports': ('Transports', 'TRN', 'voitures', 'Transport'),"
assert t.count(a) == 1
lignes = ['    # (lot 6) albums absents']
for lab in albums:
    sid, code, en = ALB[lab]
    k = 0
    while code in codes:
        k += 1
        code = code[:2] + str(k)
    codes.add(code)
    assert sid not in subids and f"'{sid}':" not in t, sid
    lignes.append(f'    {sid!r}: ({lab!r}, {code!r}, {GROUP[famille[lab]]!r}, {en!r}),')
t = t.replace(a, a + nl + nl.join(lignes))
open(f, 'w', encoding='utf8', newline='').write(t)

# 2. cartes + images
IMG = 'scripts/data/etoiles-images.json'
raw_log = open(IMG, encoding='utf8', newline='').read()
log = json.loads(raw_log)
A, root = 'public/art/pop', 'C:/Users/soeti/Desktop/cardgamepriv/public/art/pop'
for d in (A, root):
    os.makedirs(d + '/thumbs', exist_ok=True)
STRIP = r' \((Minion|La Planète des singes|Fate|Winnie|Hazbin Hotel|Winx|Coraline|Le Grinch|Kid Paddle|Frank Castle)\)$'
out, sans = [], []
for no, n, stars, lab, art in garde:
    sid = ALB[lab][0]
    clean = re.sub(STRIP, '', n)
    cid = f'pop-{slug(clean)}'
    if cid in taken or f'"{cid}"' in srv or f"'{cid}'" in srv or os.path.exists(f'{A}/{cid[4:]}.jpg') or os.path.exists(f'{root}/{cid[4:]}.jpg'):
        cid = f'pop-{slug(clean)}-{sid}'
    assert cid not in taken and f'"{cid}"' not in srv and f"'{cid}'" not in srv and not os.path.exists(f'{A}/{cid[4:]}.jpg'), cid
    taken.add(cid)
    if art and (lab, n) not in ECARTEES:
        fn = cid[4:] + '.jpg'
        shutil.copy(f'{S}/out6/{slug(lab)}--{slug(n)}.jpg', f'{A}/{fn}')
        im = Image.open(f'{A}/{fn}')
        im.thumbnail((256, 256), Image.LANCZOS)
        im.save(f'{A}/thumbs/{cid[4:]}.webp', quality=80, method=5)
        shutil.copy(f'{A}/{fn}', f'{root}/{fn}')
        shutil.copy(f'{A}/thumbs/{cid[4:]}.webp', f'{root}/thumbs/{cid[4:]}.webp')
        log[cid] = {'file': fn, 'art': art, 'src': 'lot6-albums'}
    else:
        sans.append((clean, lab, stars))
    ws.append([clean, stars, 'pop', sid, cid])
    out.append((cid, clean, stars, lab, n))
wb.save(b)
NL, CR = chr(10), chr(13)
parts = raw_log.split(NL)
head = parts[1] if len(parts) > 1 else ''
txt = json.dumps(log, ensure_ascii=False, indent=(len(head) - len(head.lstrip(' '))) if head else None)
if CR + NL in raw_log:
    txt = txt.replace(NL, CR + NL)
open(IMG, 'w', encoding='utf8', newline='').write(txt + raw_log[len(raw_log.rstrip()):])
json.dump({'crees': out, 'sans': sans, 'reportes': reporte}, open(S + '/lot6-bilan.json', 'w', encoding='utf8'), ensure_ascii=False)
print(len(out), 'ajouts dans', len(albums), 'albums ; sans image', len(sans), '; reportes', len(reporte))
print('6* :', sum(o[2] == 6 for o in out))
