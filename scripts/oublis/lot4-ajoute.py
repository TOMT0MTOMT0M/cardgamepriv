import json, os, re, shutil, time, io, unicodedata, openpyxl, importlib.util
from PIL import Image
S = os.path.dirname(os.path.abspath(__file__))
os.chdir('C:/Users/soeti/Desktop/cardgamepriv/.wt-master')
exec(re.search(r'def slug\(s\):\n    return.*\n', open(S + '/img4.py', encoding='utf8').read())[0])
meta = json.load(open(S + '/meta4.json', encoding='utf8'))  # [no, nom, étoiles, album, art|None]
assert len(meta) == 206
R = [l.rstrip('\n').split('\t') for l in open(S + '/all.tsv', encoding='utf8')]
alb = {r[3]: r[2] for r in R if r[0] == 'sport'}
TEAM = lambda r: r[3] == 'Football américain' and r[1] not in ('Patrick Mahomes', 'Travis Kelce', 'Lamar Jackson', 'Josh Allen', 'Lawrence Taylor')
first, last = 8358, 8358 + len(meta) - 1

# 1. patch du thème
P = 'donnees/patchs/Patch-sport-v5-ajouts-30-11.xlsx'
assert not os.path.exists(P)
wb = openpyxl.Workbook()
ws = wb.active
ws.title = 'Nouvelles cartes'
ws.append([f'PATCH SPORT — 30/11/2026 : {len(meta)} cartes oubliées, lot 4 (étoiles de Hugo)'])
ws.append([f'N° {first} → {last}.'])
ws.append([])
ws.append(['N°', 'Sous-thème', 'Carte', 'Type', 'Étoiles finales', 'Image URL'])
for i, r in enumerate(meta):
    ws.append([first + i, r[3], r[1], 'Club' if TEAM(r) else 'Athlete', r[2], None])
wb.save(P)

f = 'scripts/make-sport.py'
t = open(f, encoding='utf8', newline='').read()
for a, b in (("'Patch-sport-v4-ajouts-30-11.xlsx']", "'Patch-sport-v4-ajouts-30-11.xlsx', 'Patch-sport-v5-ajouts-30-11.xlsx']"), ('LATER = range(8263, 8358)', f'LATER = range(8263, {last + 1})')):
    assert t.count(a) == 1, a
    t = t.replace(a, b)
open(f, 'w', encoding='utf8', newline='').write(t)

spec = importlib.util.spec_from_file_location('ms', f)
ms = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ms)
before = set(json.load(open(ms.IDS, encoding='utf8')).values())
ids_raw = open(ms.IDS, encoding='utf8').read()
cards = {c['n']: c for c in ms.build('donnees/tri-etoiles/Tri-etoiles-sport.xlsx')}
purged = ms._purged()
ids = [(cards[first + i]['id'], r) for i, r in enumerate(meta)]
catalogue = {c['id'] for c in json.load(open('.cache/v52.json', encoding='utf8'))['cards']}
wb = openpyxl.load_workbook('donnees/base/Etoiles-8.xlsx')
ws = wb['Cartes']
inbase = {row[4].value for row in ws.iter_rows(min_row=2)}
bad = [(i, r[1], i in purged, i in catalogue, i in before, i in inbase) for i, r in ids if i in purged or i in catalogue or i in before or i in inbase]
if bad:
    open(ms.IDS, 'w', encoding='utf-8').write(ids_raw)
    raise SystemExit(f'ids deja pris ou purges : {bad}')

# 2. images
A, root = 'public/art/sport', 'C:/Users/soeti/Desktop/cardgamepriv/public/art/sport'
for d in (A, root):
    os.makedirs(d + '/thumbs', exist_ok=True)
log = json.load(open(ms.LOG, encoding='utf8'))
sans = []
for cid, r in ids:
    n, art, name = r[1], r[4], cid[4:]
    if not art:
        sans.append((cid, n))
        continue
    for e in ('.jpg', '.png'):
        assert not os.path.exists(f'{A}/{name}{e}') and not os.path.exists(f'{root}/{name}{e}'), name + e
    if art == 'i':
        buf = io.BytesIO()
        Image.open(f'{S}/img4/{slug(n)}.png').save(buf, 'PNG')
        fn, a = ms.save({'file': name}, buf.getvalue())
    else:
        fn, a = name + '.jpg', 'c'
        shutil.copy(f'{S}/out4/{slug(n)}.jpg', f'{A}/{fn}')
        im = Image.open(f'{A}/{fn}')
        im.thumbnail((256, 256), Image.LANCZOS)
        im.save(f'{A}/thumbs/{name}.webp', quality=80, method=5)
    shutil.copy(f'{A}/{fn}', f'{root}/{fn}')
    shutil.copy(f'{A}/thumbs/{name}.webp', f'{root}/thumbs/{name}.webp')
    log[cid] = {'file': fn, 'art': a, 'src': 'lot4-sport', 't': int(time.time())}
ms.write_log(log)

# 3. base Etoiles
for cid, r in ids:
    ws.append([r[1], r[2], 'sport', alb[r[3]], cid])
wb.save('donnees/base/Etoiles-8.xlsx')
json.dump([(c, r[1]) for c, r in ids], open(S + '/newids4.json', 'w', encoding='utf8'), ensure_ascii=False)
print(len(ids), 'ajouts ; sans image :', sans)
