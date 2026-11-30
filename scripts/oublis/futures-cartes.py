import json, os, re, unicodedata, collections, copy, openpyxl
S = os.path.dirname(os.path.abspath(__file__))
os.chdir('C:/Users/soeti/Desktop/cardgamepriv')
D_DIR = 'donnees/futures-cartes-a-chercher'


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', s.replace('œ', 'oe')).encode('ascii', 'ignore').decode().lower()).strip('-')


cat = json.load(open('.wt-master/.cache/apres.json', encoding='utf8'))  # catalogue avec le lot 6
taken = {c['id'] for c in cat['cards']}
albums = {s['label']: s['id'] for s in cat['subs'] if s.get('theme') == 'pop'}
html = open(D_DIR + '/OUTIL-IMAGES.html', encoding='utf8', newline='').read()
i = html.index('const D=') + 8
D, end = json.JSONDecoder().raw_decode(html[i:])
deja = {d['id'] for d in D}
assert not any(d.get('lot') for d in D), 'deja ajoute'
taken |= deja

items = []  # (nom, étoiles, album, lot)
# lot 3 : héros notés par Hugo, pas encore créés (sans image)
crees3 = {n for n in ('Aladdin', 'Jafar', 'Kai Hiwatari', 'Tyson Granger', 'La Méchante Reine', 'Bob le bricoleur', 'Lucy (Elfen Lied)', 'Nana (Elfen Lied)', 'Yuka (Elfen Lied)', 'Mari Makinami', 'Hannibal Lecter (série)', 'Gaston', 'Olaf', 'Marin', 'Picsou', 'Pluto', 'Scar', 'Capitaine Crochet', 'La Fée Clochette', 'James (Team Rocket)', 'Jessie (Team Rocket)', 'Miaouss (Team Rocket)', 'Pierre (Pokémon)', 'Samouraï Jack', 'Fred Jones', "L'Âne", 'Le Chat Potté', 'Raven (Teen Titans)', 'Robin (Teen Titans)', 'Changelin', 'Cyborg', 'Tom', 'Raphael', 'Shredder', 'Anxiété')}
ws3 = openpyxl.load_workbook('donnees/oublis/lot-3-heros-notes-hugo.xlsx', data_only=True).worksheets[0]
rows3 = [r for r in ws3.iter_rows(min_row=2, values_only=True) if r[1] and str(r[0]).upper() != 'X']
assert crees3 <= {r[1] for r in rows3}, crees3 - {r[1] for r in rows3}
for r in rows3:
    if r[1] not in crees3:
        items.append((r[1], int(r[0]), r[2], 3))
n3 = len(items)
# lot 6 : cartes des albums vides, reportées
for no, n, st, alb, art in json.load(open(S + '/lot6-bilan.json', encoding='utf8'))['reportes']:
    items.append((n, st, alb, 6))
n6 = len(items) - n3
EXIST = {"L'Étrange Noël de M. Jack": 'l-etrange-noel-de-m-jack', 'KPop Demon Hunters': 'kpop-demon-hunters'}
new = []
for n, st, alb, lot in sorted(items, key=lambda x: (-x[1], x[2], x[0])):
    clean = re.sub(r' \((Elfen Lied|série|Teen Titans|Team Rocket|Pokémon|Winx|Kid Paddle|la tortue)\)$', '', n)
    sub = albums.get(alb) or EXIST.get(alb) or slug(alb)
    cid = 'pop-' + slug(clean)
    if cid in taken:
        cid = f'pop-{slug(clean)}-{sub}'
    k = 2
    while cid in taken:
        cid = f'pop-{slug(clean)}-{sub}-{k}'
        k += 1
    taken.add(cid)
    existe = alb in albums or alb in EXIST
    new.append({'id': cid, 'n': clean, 'f': alb, 's': st, 'e': 'manquante', 'w': '', 'q': f'{clean} {alb}', 'lot': lot, 'sub': sub, 'albumExiste': existe})

# outil Ctrl+V
blob = json.dumps(D + new, ensure_ascii=False)
html = html[:i] + blob + html[i + end:]
open(D_DIR + '/OUTIL-IMAGES.html', 'w', encoding='utf8', newline='').write(html)
# liste Excel (mêmes colonnes)
x = D_DIR + '/futures-cartes-jeux-video.xlsx'
wb = openpyxl.load_workbook(x)
ws = wb['Nouvelles cartes']
head = [c.value for c in ws[1]]
assert head[0] == 'Thème' and head[-1] == 'ID de fichier' and len(head) == 9, head
last = ws.max_row
for d in new:
    ws.append(['Pop Culture', d['f'], d['n'], 'Personnage', d['s'], None, None, d['e'], d['id']])
    for col in range(1, 10):
        ws.cell(ws.max_row, col)._style = copy.copy(ws.cell(last, col)._style)
if ws.auto_filter.ref:
    ws.auto_filter.ref = f'A1:I{ws.max_row}'
wb.save(x)
json.dump(new, open(D_DIR + '/oublis-reportes.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
md = open(D_DIR + '/LISEZ-MOI.md', encoding='utf8').read()
md += f'''
## Ajout du 30/11 — cartes mises de côté des lots d'oublis (Pop Culture)

{len(new)} cartes notées par Hugo, pas encore créées, ajoutées à la même liste Excel et au même outil : {n3} héros du lot 3, {n6} cartes des albums du lot 6 entièrement sans image (Winx, Gumball, Very Bad Trip, Mary Poppins, Boule & Bill, Kid Paddle, Yakari, et le reste de L'Étrange Noël de M. Jack et de KPop Demon Hunters).
Détail pour l'import (album, lot, album déjà créé ou non) : `oublis-reportes.json`. Les images des cartes DÉJÀ en jeu mais sans photo ne vont PAS ici (elles créeraient des doublons).
'''
open(D_DIR + '/LISEZ-MOI.md', 'w', encoding='utf8', newline='\n').write(md)
print(len(D), 'deja +', len(new), f'(lot 3 : {n3}, lot 6 : {n6}) =', len(D) + len(new))
print(collections.Counter(d['s'] for d in new))
print('6*:', [d['n'] for d in new if d['s'] == 6])
