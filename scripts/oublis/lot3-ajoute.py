import json, os, re, shutil, sys, unicodedata, collections, openpyxl
from PIL import Image, ImageDraw, ImageFont
S = os.path.dirname(os.path.abspath(__file__))
os.chdir('C:/Users/soeti/Desktop/cardgamepriv/.wt-master')
sys.path.insert(0, S)


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()).strip('-')


R = [l.rstrip('\n').split('\t') for l in open(S + '/all.tsv', encoding='utf8')]
rows = [(r[1], int(r[0]), r[2]) for r in openpyxl.load_workbook('C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-3-heros-notes-hugo.xlsx', data_only=True).worksheets[0].iter_rows(min_row=2, values_only=True) if r[1] and str(r[0]).upper() != 'X']
have = [r for r in rows if os.path.exists(f'{S}/img3/{slug(r[0])}.jpg')]
assert len(have) == 35, len(have)
label2id = collections.defaultdict(set)
for r in R:
    if r[0] == 'pop':
        label2id[r[3]].add(r[2])
raw = {c['id'] for c in json.load(open('.cache/brut-avant3.json', encoding='utf8'))['cards']}
taken = raw | {r[4] for r in R}
b = 'donnees/base/Etoiles-8.xlsx'
wb = openpyxl.load_workbook(b)
ws = wb['Cartes']
taken |= {row[4].value for row in ws.iter_rows(min_row=2)}
purged = set(json.load(open('scripts/data/purged-ids.json', encoding='utf-8')))
curation = open('src/core/sets/curation.ts', encoding='utf8').read()
LOG = 'scripts/data/etoiles-images.json'
raw_log = open(LOG, encoding='utf8', newline='').read()
log = json.loads(raw_log)

# image au format carte : détourée sur fond blanc → marges blanches (rien de coupé) ; sinon recadrage
from sheet_lib import crop, R as RATIO


def cadre(im):
    w, h = im.size
    coins = [im.getpixel(p) for p in ((1, 1), (w - 2, 1), (1, h - 2), (w - 2, h - 2))]
    blanc = sum(min(c) > 238 for c in coins) >= 3
    if blanc:
        W, H = (w, round(w / RATIO)) if w / h > RATIO else (round(h * RATIO), h)
        bg = Image.new('RGB', (W, H), 'white')
        bg.paste(im, ((W - w) // 2, (H - h) // 2))
        return bg, 'marges'
    return crop(im)[0], 'recadre'


A, root = 'public/art/pop', 'C:/Users/soeti/Desktop/cardgamepriv/public/art/pop'
for d in (A, root):
    os.makedirs(d + '/thumbs', exist_ok=True)
out = []
for name, stars, alb in sorted(have, key=lambda r: (r[2], -r[1], r[0])):
    sub = label2id[alb]
    assert len(sub) == 1, (alb, sub)
    sub = next(iter(sub))
    clean = re.sub(r' \((Elfen Lied|série|Teen Titans|Team Rocket|Pokémon)\)$', '', name)
    cid = f'pop-{slug(clean)}'
    if cid in taken or cid in purged or os.path.exists(f'{A}/{cid[4:]}.jpg') or os.path.exists(f'{root}/{cid[4:]}.jpg'):
        cid = f'pop-{slug(clean)}-{sub}'
    assert cid not in taken and cid not in purged and f"'{cid}'" not in curation and f'"{cid}"' not in curation, cid
    taken.add(cid)
    f = cid[4:] + '.jpg'
    assert not os.path.exists(f'{A}/{f}'), f
    im, mode = cadre(Image.open(f'{S}/img3/{slug(name)}.jpg').convert('RGB'))
    if im.size[0] > 768:
        im = im.resize((768, 1072), Image.LANCZOS)
    im.save(f'{A}/{f}', quality=90)
    th = im.copy()
    th.thumbnail((256, 256), Image.LANCZOS)
    th.save(f'{A}/thumbs/{cid[4:]}.webp', quality=80, method=5)
    shutil.copy(f'{A}/{f}', f'{root}/{f}')
    shutil.copy(f'{A}/thumbs/{cid[4:]}.webp', f'{root}/thumbs/{cid[4:]}.webp')
    log[cid] = {'file': f, 'art': 'c', 'src': 'lot3-heros'}
    ws.append([clean, stars, 'pop', sub, cid])
    out.append((cid, clean, stars, sub, mode))
wb.save(b)
# même mise en forme que le journal existant
ind = re.match(r'\{\r?\n( *)', raw_log)
txt = json.dumps(log, ensure_ascii=False, indent=len(ind[1]) if ind else None)
if '\r\n' in raw_log:
    txt = txt.replace('\n', '\r\n')
open(LOG, 'w', encoding='utf8', newline='').write(txt + (raw_log[len(raw_log.rstrip()):]))
json.dump(out, open(S + '/newids3.json', 'w', encoding='utf8'), ensure_ascii=False)
W, H, cols = 150, 209, 7
sh = Image.new('RGB', (cols * (W + 6), -(-len(out) // cols) * (H + 18)), (60, 60, 60))
d = ImageDraw.Draw(sh)
ft = ImageFont.truetype('arial.ttf', 12)
for j, (cid, n, st, sb, mode) in enumerate(out):
    x, y = j % cols * (W + 6), j // cols * (H + 18)
    sh.paste(Image.open(f'{A}/{cid[4:]}.jpg').resize((W, H)), (x, y + 16))
    d.text((x + 2, y + 2), f'{n} {st}*'[:24], fill='white', font=ft)
sh.save(S + '/final3.jpg', quality=85)
print(len(out), 'ids avec suffixe :', [c for c, n, s, sb, m in out if c != 'pop-' + slug(n)])
