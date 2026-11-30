import json, os, re, shutil, unicodedata, openpyxl
from PIL import Image, PngImagePlugin
PngImagePlugin.MAX_TEXT_CHUNK = 64 * 1024 * 1024
S = os.path.dirname(os.path.abspath(__file__))
os.chdir('C:/Users/soeti/Desktop/cardgamepriv/.wt-master')
exec(re.search(r'def slug\(s\):\n    return.*\n', open(S + '/img7.py', encoding='utf8').read())[0])
slug_img = slug


def ident(s):
    s = unicodedata.normalize('NFKD', s.replace('œ', 'oe').replace('Œ', 'oe')).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


meta = json.load(open(S + '/meta7.json', encoding='utf8'))  # [no, nom, étoiles, album (libellé), art|None]
assert len(meta) == 177
# libellé de l'Excel -> (id d'album, préfixe d'id)
ALB = {'Chefs': ('chefs', 'miam'), 'Parcs d\'attractions': ('parcs-d-attractions', 'geo'), 'Villes d\'Europe': ('villes-d-europe', 'geo'),
       'Villes d\'Amérique du Sud': ('villes-d-amerique-du-sud', 'geo'), 'Villes d\'Asie & d\'Océanie': ('villes-d-asie-d-oceanie', 'geo'),
       'Ardèche': ('ardeche', 'ard'), 'Snacks, marques & fast food': ('snacks-marques-fast-food', 'miam'), 'Boissons': ('boissons', 'miam'),
       'Fruits & légumes (nouvel album)': ('fruits-legumes', 'miam'), 'Transports (nouvel album)': ('transports', 'geo')}

# 1. les deux nouveaux albums
f = 'scripts/make-etoiles.py'
t = open(f, encoding='utf8', newline='').read()
nl = '\r\n' if '\r\n' in t else '\n'
a = "    'parasite-film': ('Parasite (film)', 'PAF', 'films', 'Parasite (film)'),"
assert t.count(a) == 1 and "'fruits-legumes'" not in t
t = t.replace(a, a + nl + "    # (lot 7) le groupe doit exister dans le thème : Fruits & légumes avec la nourriture, Transports avec les voitures" + nl
              + "    'fruits-legumes': ('Fruits & légumes', 'FLG', 'nourriture', 'Fruits & vegetables'),"
              + nl + "    'transports': ('Transports', 'TRN', 'voitures', 'Transport'),")
open(f, 'w', encoding='utf8', newline='').write(t)

# 2. cartes dans la base Etoiles + images
b = 'donnees/base/Etoiles-8.xlsx'
wb = openpyxl.load_workbook(b)
ws = wb['Cartes']
inbase = {row[4].value for row in ws.iter_rows(min_row=2)}
catalogue = {c['id'] for c in json.load(open('.cache/v55.json', encoding='utf8'))['cards']}
raw = {c['id'] for c in json.load(open('.cache/brut-avant7.json', encoding='utf8'))['cards']}
purged = set(json.load(open('scripts/data/purged-ids.json', encoding='utf8')))
srv = open('convex/purgedCards.ts', encoding='utf8').read() + open('src/core/sets/curation.ts', encoding='utf8').read()
IMG = 'scripts/data/etoiles-images.json'
raw_log = open(IMG, encoding='utf8', newline='').read()
log = json.loads(raw_log)
A, root = 'public/art/monde', 'C:/Users/soeti/Desktop/cardgamepriv/public/art/monde'
for d in (A, root):
    os.makedirs(d + '/thumbs', exist_ok=True)
taken = inbase | catalogue | raw | purged
out, sans = [], []
for no, n, stars, lab, art in meta:
    sub, pre = ALB[lab]
    cid = f'{pre}-{ident(n)}'
    k = 2
    while cid in taken or f'"{cid}"' in srv or f"'{cid}'" in srv or os.path.exists(f'{A}/{cid}.jpg') or os.path.exists(f'{root}/{cid}.jpg'):
        cid = f'{pre}-{ident(n)}-{sub}' if k == 2 else f'{pre}-{ident(n)}-{sub}-{k}'
        k += 1
        assert k < 6, cid
    taken.add(cid)
    if art:
        fn = cid + '.jpg'
        shutil.copy(f'{S}/out7/{slug_img(n)}.jpg', f'{A}/{fn}')
        im = Image.open(f'{A}/{fn}')
        im.thumbnail((256, 256), Image.LANCZOS)
        im.save(f'{A}/thumbs/{cid}.webp', quality=80, method=5)
        shutil.copy(f'{A}/{fn}', f'{root}/{fn}')
        shutil.copy(f'{A}/thumbs/{cid}.webp', f'{root}/thumbs/{cid}.webp')
        log[cid] = {'file': fn, 'art': art, 'src': 'lot7-monde'}
    else:
        sans.append(n)
    ws.append([n, stars, 'monde', sub, cid])
    out.append((cid, n, stars, sub, art))

# 3. les cinq villes passent à 5★ (demande de Hugo)
villes = []
for name in ('Lyon', 'Marseille', 'Nice', 'Bordeaux', 'Toulouse'):
    hit = [row for row in ws.iter_rows(min_row=2) if row[0].value == name and row[2].value == 'monde' and str(row[3].value).startswith('villes')]
    assert len(hit) == 1, (name, len(hit))
    villes.append((hit[0][4].value, int(hit[0][1].value), 5))
    hit[0][1].value = 5
wb.save(b)

NL, CR = chr(10), chr(13)
parts = raw_log.split(NL)
head = parts[1] if len(parts) > 1 else ''
txt = json.dumps(log, ensure_ascii=False, indent=(len(head) - len(head.lstrip(' '))) if head else None)
if CR + NL in raw_log:
    txt = txt.replace(NL, CR + NL)
open(IMG, 'w', encoding='utf8', newline='').write(txt + raw_log[len(raw_log.rstrip()):])
json.dump(out, open(S + '/newids7.json', 'w', encoding='utf8'), ensure_ascii=False)
print(len(out), 'ajouts ; sans image', len(sans))
print('suffixes', [c for c, n, s, sb, a in out if c.split('-', 1)[1] != ident(n)])
print('villes', villes)
