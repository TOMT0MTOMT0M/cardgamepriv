import json, os, re, shutil, time, unicodedata, openpyxl
from PIL import Image
S = os.path.dirname(os.path.abspath(__file__))
os.chdir('C:/Users/soeti/Desktop/cardgamepriv/.wt-master')
ALB = {'Attaquants': 'football-attaquants', 'Milieux': 'football-milieux', 'Défenseurs': 'football-defenseurs', 'Gardiens': 'football-gardiens'}


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', s.replace('Ø', 'O')).encode('ascii', 'ignore').decode().lower()).strip('-')


D = json.load(open(S + '/lot2.json', encoding='utf8'))
L = D['nouvelles']
assert len(L) == 95

# 1. patch du thème
P = 'donnees/patchs/Patch-sport-v4-ajouts-30-11.xlsx'
assert not os.path.exists(P)
wb = openpyxl.Workbook()
ws = wb.active
ws.title = 'Nouvelles cartes'
ws.append(['PATCH SPORT — 30/11/2026 : 95 footballeurs oubliés, lot 2 Foot (étoiles de Hugo)'])
ws.append(['N° 8263 → 8357 (8032 → 8262 : déjà pris par les ajouts de la couche Etoiles, rien ne doit être renuméroté).'])
ws.append([])
ws.append(['N°', 'Sous-thème', 'Carte', 'Type', 'Étoiles finales', 'Image URL'])
for i, r in enumerate(L):
    ws.append([8263 + i, 'Football — Autres championnats', r['nom'], 'Athlete', r['etoiles'], None])
wb.save(P)

# 2. make-sport.py : numéros réservés
f = 'scripts/make-sport.py'
t = open(f, encoding='utf8', newline='').read()


def sub(a, b):
    global t
    assert t.count(a) == 1, a
    t = t.replace(a, b)


nl = '\r\n' if '\r\n' in t else '\n'
sub("'Patch-sport-v3-ajouts.xlsx']", "'Patch-sport-v3-ajouts.xlsx', 'Patch-sport-v4-ajouts-30-11.xlsx']")
sub('TOTAL = 8031', 'TOTAL = 8031' + nl + '# (v2.1.51) lot 2 Foot : numéros APRÈS la couche Etoiles (8032 → 8262 = ses ajouts Sport, numérotés à la suite de TOTAL par themesCore)' + nl + 'LATER = range(8263, 8358)')
sub("assert len(rows) == TOTAL, f'{len(rows)} lignes avec les patchs ({TOTAL} attendues)'", "assert len(rows) == TOTAL + len(LATER), f'{len(rows)} lignes avec les patchs ({TOTAL + len(LATER)} attendues)'")
sub("assert sorted(r['n'] for r in rows) == list(range(1, TOTAL + 1)), f'colonne N° : 1 → {TOTAL} attendu'", "assert sorted(r['n'] for r in rows) == list(range(1, TOTAL + 1)) + list(LATER), f'colonne N° : 1 → {TOTAL} puis {LATER} attendu'")
open(f, 'w', encoding='utf8', newline='').write(t)

# 3. ids (même règle que make-sport.build), puis images et journal
import importlib.util
spec = importlib.util.spec_from_file_location('ms', f)
ms = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ms)
before = set(json.load(open(ms.IDS, encoding='utf8')).values())
cards = {c['n']: c for c in ms.build('donnees/tri-etoiles/Tri-etoiles-sport.xlsx')}
purged = ms._purged()
ids = [(cards[8263 + i]['id'], r['nom']) for i, r in enumerate(L)]
catalogue = {c['id'] for c in json.load(open('.cache/v50.json', encoding='utf8'))['cards']}
bad = [(i, n) for i, n in ids if i in purged or i in catalogue or i in before]
assert not bad, ('ids deja pris ou purges', bad)
A = 'public/art/sport'
os.makedirs(A + '/thumbs', exist_ok=True)
root = 'C:/Users/soeti/Desktop/cardgamepriv/public/art/sport'
os.makedirs(root + '/thumbs', exist_ok=True)
log = json.load(open(ms.LOG, encoding='utf8'))
for cid, n in ids:
    name = cid[4:]
    dst = f'{A}/{name}.jpg'
    assert not os.path.exists(dst), dst
    shutil.copy(f'{S}/out/{slug(n)}.jpg', dst)
    im = Image.open(dst)
    im.thumbnail((256, 256), Image.LANCZOS)
    im.save(f'{A}/thumbs/{name}.webp', quality=80, method=5)
    shutil.copy(dst, f'{root}/{name}.jpg')
    shutil.copy(f'{A}/thumbs/{name}.webp', f'{root}/thumbs/{name}.webp')
    log[cid] = {'file': name + '.jpg', 'art': 'c', 'src': 'lot2-foot', 't': int(time.time())}
ms.write_log(log)
json.dump(ids, open(S + '/newids.json', 'w', encoding='utf8'), ensure_ascii=False)

# 4. base Etoiles : nouvelles lignes + 9 renotations
b = 'donnees/base/Etoiles-8.xlsx'
wb = openpyxl.load_workbook(b)
ws = wb['Cartes']
for (cid, n), r in zip(ids, L):
    ws.append([n, r['etoiles'], 'sport', ALB[r['album']], cid])
done = []
for x in D['renotees']:
    hit = [row for row in ws.iter_rows(min_row=2) if row[0].value == x['nom'] and row[2].value == 'sport' and str(row[3].value).startswith('football')]
    assert len(hit) == 1, (x, len(hit))
    assert int(hit[0][1].value) == x['avant'], (x, hit[0][1].value)
    hit[0][1].value = x['apres']
    done.append((hit[0][4].value, x['avant'], x['apres']))
wb.save(b)
json.dump(done, open(S + '/renotes.json', 'w', encoding='utf8'), ensure_ascii=False)
print(len(ids), 'ajouts ;', done)
