"""Met les cartes Télé dans le catalogue (base Etoiles + illustrations + albums). Une seule fois, depuis la racine, sur v2.
  python scripts/tele/installe.py          puis make-etoiles.py"""
import json, os, re, shutil, sys, openpyxl
from PIL import Image

sys.stdout.reconfigure(encoding='utf8')
os.chdir(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
D = 'donnees/tele/'
load = lambda f: json.load(open(D + f, encoding='utf8'))
L, notes, alb = {c['id']: c for c in load('liste.json')}, load('notes.json'), load('albums.json')
ALB = [('tele-koh-lanta', 'Koh-Lanta', 'KOH', 'Koh-Lanta'), ('tele-fort-boyard', 'Fort Boyard (jeu télé)', 'FBY', 'Fort Boyard (game show)'), ('tele-star-academy', 'Télé-crochets & Miss', 'TCR', 'Talent shows & Miss France'),
       ('tele-realite', 'Téléréalité', 'TRL', 'Reality TV'), ('tele-cuisine', 'Cuisine télé', 'CTV', 'TV cooking'), ('tele-jeux', 'Jeux télévisés', 'JTV', 'Game shows'),
       ('tele-jeunesse', 'Émissions jeunesse', 'JNS', "Children's TV"), ('tele-humour', 'Humour télé', 'HTV', 'TV comedy'), ('tele-emissions', 'Émissions & magazines', 'EMG', 'TV shows & magazines'),
       ('tele-journal', 'Info & journalistes', 'INF', 'News & journalists'), ('tele-animateurs', 'Animateurs', 'ANM', 'TV hosts'), ('tele-chaines', 'Chaînes & télévision', 'CHN', 'TV channels')]
assert {a[0] for a in ALB} == set(alb.values())
cat = json.load(open('.cache/avant-tele.json', encoding='utf8'))
raw = json.load(open('.cache/catalogue-brut.json', encoding='utf8'))
codes = {s.get('code') for s in cat['subs'] + raw['subs']}
subids = {s['id'] for s in cat['subs'] + raw['subs']}
f = 'scripts/make-etoiles.py'
t = open(f, encoding='utf8', newline='').read()
nl = '\r\n' if '\r\n' in t else '\n'
a = '    # (lot 6) albums absents'
assert t.count(a) == 1 and 'tele-koh-lanta' not in t
new = ['    # (30/11) groupe « Télé » (themesCore.ts le crée), donnees/tele/']
for sid, label, code, en in ALB:
    assert sid not in subids
    k, b = 0, code
    while code in codes:
        k += 1
        code = b[:2] + str(k)
    codes.add(code)
    new.append(f'    {sid!r}: ({label!r}, {code!r}, {"tele"!r}, {en!r}),')
open(f, 'w', encoding='utf8', newline='').write(t.replace(a, nl.join(new) + nl + a))

wb = openpyxl.load_workbook('donnees/base/Etoiles-8.xlsx')
ws = wb['Cartes']
taken = {r[4].value for r in ws.iter_rows(min_row=2)} | {c['id'] for c in cat['cards']} | {c['id'] for c in raw['cards']}
IMG = 'scripts/data/etoiles-images.json'
txt0 = open(IMG, encoding='utf8', newline='').read()
log = json.loads(txt0)
A = 'public/art/pop'
os.makedirs(A + '/thumbs', exist_ok=True)
order = [x[0] for x in ALB]
k = 0
for i in sorted(alb, key=lambda i: (order.index(alb[i]), -notes[i], L[i]['nom'])):
    cid = 'pop-' + i
    assert cid not in taken, cid
    assert len(L[i]['nom']) < 80 and notes[i] in (1, 2, 3, 4, 5, 6)
    assert not os.path.exists(f'{A}/{i}.jpg'), i
    shutil.copy(f'{D}cartes/{i}.jpg', f'{A}/{i}.jpg')
    im = Image.open(f'{A}/{i}.jpg')
    im.thumbnail((256, 256), Image.LANCZOS)
    im.save(f'{A}/thumbs/{i}.webp', quality=80, method=5)
    log[cid] = {'file': i + '.jpg', 'art': 'c', 'src': 'tele'}
    ws.append([L[i]['nom'], notes[i], 'pop', alb[i], cid])
    k += 1
wb.save('donnees/base/Etoiles-8.xlsx')
NL, CR = chr(10), chr(13)
p = txt0.split(NL)
head = p[1] if len(p) > 1 else ''
txt = json.dumps(log, ensure_ascii=False, indent=(len(head) - len(head.lstrip(' '))) if head else None)
if CR + NL in txt0:
    txt = txt.replace(NL, CR + NL)
open(IMG, 'w', encoding='utf8', newline='').write(txt + txt0[len(txt0.rstrip()):])
print(k, 'cartes')
