import json, os, re, shutil, time, unicodedata, openpyxl, importlib.util
from PIL import Image
S = os.path.dirname(os.path.abspath(__file__))
os.chdir('C:/Users/soeti/Desktop/cardgamepriv/.wt-master')
exec(re.search(r'def slug\(s\):\n    return.*\n', open(S + '/img5.py', encoding='utf8').read())[0])
slug_img = slug
meta = json.load(open(S + '/meta5.json', encoding='utf8'))  # [no, nom, étoiles, genre, art|None]
alb_of = {r[1]: r[2] for r in openpyxl.load_workbook('C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-5-acteurs-youtube-notes-hugo.xlsx', data_only=True).worksheets[0].iter_rows(min_row=2, values_only=True) if r[1]}
SUBID = {'Acteurs': 'acteurs', 'YouTube FR': 'youtube-fr', 'YouTube Monde': 'youtube-monde'}
assert len(meta) == 156
# Antoine Daniel : retire a la demande de Tom (PURGE_23_11), pas recree. 3 anciennes cartes purgees faute d image : meme id, par la base Etoiles
REVIENT = {'Le Rire Jaune': 'pop-le-rire-jaune', 'Terracid': 'pop-terracid', 'CaseOh': 'pop-caseoh'}
retour = [r for r in meta if r[1] in REVIENT]
meta = [r for r in meta if r[1] not in REVIENT and r[1] != 'Antoine Daniel']
assert len(meta) == 152 and len(retour) == 3
ranges = (21055, 21055 + len(meta))

P = 'donnees/patchs/Patch-pop-ajouts-30-11-lot5.xlsx'
assert not os.path.exists(P)
wb = openpyxl.Workbook()
ws = wb.active
ws.title = 'Nouvelles cartes'
ws.append([f'PATCH POP CULTURE — 30/11/2026 : {len(meta)} acteurs, réalisateurs, humoristes et youtubeurs, lot 5 (étoiles de Hugo)'])
ws.append([f'N° {ranges[0]} → {ranges[1] - 1} (21020 → 21054 : héros du lot 3, couche Etoiles).'])
ws.append([])
ws.append(['N°', 'Sous-thème', 'Carte', 'Type', 'Étoiles finales', 'Score notoriété', 'Image URL'])
for i, r in enumerate(meta):
    a = alb_of[r[1]]
    ws.append([ranges[0] + i, a, r[1], 'Acteur' if a == 'Acteurs' else 'Youtubeur', r[2], None, None])
wb.save(P)

f = 'scripts/make-pop.py'
t = open(f, encoding='utf8', newline='').read()
for a, b in (("'Patch-pop-ajouts-30-11.xlsx']", "'Patch-pop-ajouts-30-11.xlsx', 'Patch-pop-ajouts-30-11-lot5.xlsx']"), ('LATER = range(20756, 21020)', f'LATER = list(range(20756, 21020)) + list(range({ranges[0]}, {ranges[1]}))  # trou 21020 → 21054 : héros du lot 3 (couche Etoiles)')):
    assert t.count(a) == 1, a
    t = t.replace(a, b)
open(f, 'w', encoding='utf8', newline='').write(t)

spec = importlib.util.spec_from_file_location('mp', f)
mp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mp)
ids_raw = open(mp.IDS, encoding='utf8', newline='').read()
before = set(json.loads(ids_raw).values())
cards = {c['n']: c for c in mp.build('donnees/tri-etoiles/Tri-etoiles-popculture.xlsx')}
purged = mp._purged() if hasattr(mp, '_purged') else set(json.load(open('scripts/data/purged-ids.json', encoding='utf8')))
ids = [(cards[ranges[0] + i]['id'], r) for i, r in enumerate(meta)]
catalogue = {c['id'] for c in json.load(open('.cache/v54.json', encoding='utf8'))['cards']}
wb = openpyxl.load_workbook('donnees/base/Etoiles-8.xlsx')
ws = wb['Cartes']
inbase = {row[4].value for row in ws.iter_rows(min_row=2)}
bad = [(i, r[1], i in purged, i in catalogue, i in before, i in inbase) for i, r in ids if i in purged or i in catalogue or i in before or i in inbase]
if bad:
    open(mp.IDS, 'w', encoding='utf-8', newline='').write(ids_raw)
    os.remove(P)
    raise SystemExit(f'ids deja pris ou purges : {bad}')

A, root = 'public/art/pop', 'C:/Users/soeti/Desktop/cardgamepriv/public/art/pop'
for d in (A, root):
    os.makedirs(d + '/thumbs', exist_ok=True)
log = json.load(open(mp.LOG, encoding='utf8'))
sans = []
for cid, r in ids:
    n, art, name = r[1], r[4], cid[4:]
    if not art:
        sans.append(n)
        continue
    fn = name + '.jpg'
    assert not os.path.exists(f'{A}/{fn}') and not os.path.exists(f'{root}/{fn}'), fn
    shutil.copy(f'{S}/out5/{slug_img(n)}.jpg', f'{A}/{fn}')
    im = Image.open(f'{A}/{fn}')
    im.thumbnail((256, 256), Image.LANCZOS)
    im.save(f'{A}/thumbs/{name}.webp', quality=80, method=5)
    shutil.copy(f'{A}/{fn}', f'{root}/{fn}')
    shutil.copy(f'{A}/thumbs/{name}.webp', f'{root}/thumbs/{name}.webp')
    log[cid] = {'file': fn, 'art': art, 'src': 'lot5-stars', 't': int(time.time())}
mp.write_log(log)

for cid, r in ids:
    ws.append([r[1], r[2], 'pop', SUBID[alb_of[r[1]]], cid])
IMG = 'scripts/data/etoiles-images.json'
raw_log = open(IMG, encoding='utf8', newline='').read()
et = json.loads(raw_log)
for r in retour:
    n, cid = r[1], REVIENT[r[1]]
    assert cid not in inbase and cid not in catalogue, cid
    ws.append([n, r[2], 'pop', SUBID[alb_of[n]], cid])
    if r[4]:
        name = cid[4:]
        fn = name + '-r2611301700.jpg'
        shutil.copy(f'{S}/out5/{slug_img(n)}.jpg', f'{A}/{fn}')
        im = Image.open(f'{A}/{fn}')
        im.thumbnail((256, 256), Image.LANCZOS)
        im.save(f'{A}/thumbs/{fn[:-4]}.webp', quality=80, method=5)
        shutil.copy(f'{A}/{fn}', f'{root}/{fn}')
        shutil.copy(f'{A}/thumbs/{fn[:-4]}.webp', f'{root}/thumbs/{fn[:-4]}.webp')
        et[cid] = {'file': fn, 'art': r[4], 'src': 'lot5-stars'}
    else:
        sans.append(n)
NL, CR = chr(10), chr(13)
parts = raw_log.split(NL)
head = parts[1] if len(parts) > 1 else ''
txt = json.dumps(et, ensure_ascii=False, indent=(len(head) - len(head.lstrip(' '))) if head else None)
if CR + NL in raw_log:
    txt = txt.replace(NL, CR + NL)
open(IMG, 'w', encoding='utf8', newline='').write(txt + raw_log[len(raw_log.rstrip()):])
wb.save('donnees/base/Etoiles-8.xlsx')
print(len(ids), 'ajouts ; sans image', len(sans), sans)
