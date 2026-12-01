"""46 oublis de cohérence (01/12) → base Etoiles + images + noms anglais.
  python scripts/oublis/images-16-ajoute.py <dossier de travail>   (après images-16-prepare.py ; .cache/cat.json = catalogue d'avant)
Puis : make-etoiles.py (cf. son en-tête). Les 6 images fausses : reillustrer.py sur <dossier>/fausses16."""
import json, os, re, shutil, sys, unicodedata, openpyxl
from PIL import Image
W = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.chdir(ROOT)
MAIN = os.path.join(ROOT, '..', 'public', 'art', 'pop')
A = 'public/art/pop'
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()).strip('-')
meta = json.load(open(W + '/meta16.json', encoding='utf8'))
cat = json.load(open('.cache/cat.json', encoding='utf8'))
alb = {}
for s in cat['subs']:
    if s['theme'] == 'pop':
        alb.setdefault(s['label'].lower(), []).append(s['id'])
os.makedirs(W + '/fausses16', exist_ok=True)
for m in meta:
    if m['fausse']:
        shutil.copy(f"{W}/out16/{m['id']}.jpg", f"{W}/fausses16/{m['id']}.jpg")
new = [m for m in meta if not m['fausse']]
assert len(new) == 46, len(new)
EN = {'Tristesse': 'Sadness', 'Colère': 'Anger', 'Roi Louie': 'King Louie', 'Grosminet': 'Sylvester', 'La Chose': 'The Thing', 'Docteur Octopus': 'Doctor Octopus', 'Aphrodite des Poissons': 'Pisces Aphrodite',
      'Sailor Saturne': 'Sailor Saturn', "Perry l'ornithorynque": 'Perry the Platypus', 'Dôma': 'Doma'}
NAME = {'Hawks (Keigo Takami)': 'Hawks', 'Overhaul (Kai Chisaki)': 'Overhaul'}
wb = openpyxl.load_workbook('donnees/base/Etoiles-8.xlsx')
ws = wb['Cartes']
taken = {r[4].value for r in ws.iter_rows(min_row=2)} | {c['id'] for c in cat['cards']} | set(json.load(open('scripts/data/purged-ids.json', encoding='utf8')))
srv = open('convex/purgedCards.ts', encoding='utf8').read() + open('src/core/sets/curation.ts', encoding='utf8').read()
free = lambda c: c not in taken and f'"{c}"' not in srv and f"'{c}'" not in srv and not any(os.path.exists(f'{d}/{c[4:]}{e}') for d in (A, MAIN) for e in ('.jpg', '.png'))
IMG = 'scripts/data/etoiles-images.json'
raw_log = open(IMG, encoding='utf8', newline='').read()
log = json.loads(raw_log)
out = []
for m in new:
    hit = alb.get(m['f'].lower())
    assert hit and len(hit) == 1, (m['f'], hit)
    sid, n = hit[0], NAME.get(m['n'], m['n'])
    cid = next(c for c in (f'pop-{slug(n)}', f'pop-{slug(n)}-{sid}') if free(c))
    taken.add(cid)
    stem = cid[4:]
    shutil.copy(f"{W}/out16/{m['id']}.jpg", f'{A}/{stem}.jpg')
    im = Image.open(f'{A}/{stem}.jpg')
    im.thumbnail((256, 256), Image.LANCZOS)
    im.save(f'{A}/thumbs/{stem}.webp', quality=80, method=5)
    shutil.copy(f'{A}/{stem}.jpg', f'{MAIN}/{stem}.jpg')
    shutil.copy(f'{A}/thumbs/{stem}.webp', f'{MAIN}/thumbs/{stem}.webp')
    log[cid] = {'file': stem + '.jpg', 'art': 'c', 'src': 'images-16-hugo'}
    ws.append([n, m['s'], 'pop', sid, cid])
    out.append((cid, n, m['s'], sid, m['n']))
wb.save('donnees/base/Etoiles-8.xlsx')
NL, CR = chr(10), chr(13)
parts = raw_log.split(NL)
head = parts[1] if len(parts) > 1 else ''
txt = json.dumps(log, ensure_ascii=False, indent=(len(head) - len(head.lstrip(' '))) if head else None)
if CR + NL in raw_log:
    txt = txt.replace(NL, CR + NL)
open(IMG, 'w', encoding='utf8', newline='').write(txt + raw_log[len(raw_log.rstrip()):])
# noms anglais
en = {cid: EN[n] for cid, n, *_ in out if n in EN}
k = 1
while os.path.exists(f'scripts/data/en/manuel-cartes-{k}.json'):
    k += 1
k = max([int(x) for x in re.findall(r'manuel-cartes-(\d+)\.json', ' '.join(os.listdir('scripts/data/en')))] + [0]) + 1
json.dump({'names': dict(sorted(en.items()))}, open(f'scripts/data/en/manuel-cartes-{k}.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0)
p = 'src/core/sets/popculture.en.ts'
t = open(p, encoding='utf8', newline='').read()
nl = '\r\n' if '\r\n' in t else '\n'
lines, rx = t.split(nl), re.compile(r'^  "([^"]+)": ')
for c, v in sorted(en.items()):
    assert not any(l.startswith(f'  "{c}":') for l in lines), c
    idx = [i for i, l in enumerate(lines) if rx.match(l)]
    pos = next((i for i in idx if rx.match(lines[i])[1] > c), idx[-1] + 1)
    lines.insert(pos, f'  {json.dumps(c)}: {json.dumps(v, ensure_ascii=False)},')
t = nl.join(lines)
x = re.search(r'\.ts, (\d+) cartes', t)
if x:
    t = t.replace(x[0], f'.ts, {int(x[1]) + len(en)} cartes')
open(p, 'w', encoding='utf8', newline='').write(t)
json.dump(out, open(W + '/new16.json', 'w', encoding='utf8'), ensure_ascii=False)
for o in out:
    print(o)
