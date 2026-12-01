"""Dossier « 16 images » de Hugo (01/12) : 46 oublis + 6 images fausses → recadrage 768:1072 et planche à relire.
  python scripts/oublis/images-16-prepare.py <dossier de travail>   (.cache/yunet.onnx, .cache/cat.json requis)
Sort out16/<id>.jpg, meta16.json, c16-N.jpg"""
import json, os, re, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageStat
W = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = os.path.expanduser('~/Desktop/16 images')
R = 768 / 1072
MAIN = os.path.join(ROOT, '..', 'donnees', 'coherence', 'images-a-faire', 'OUTIL-IMAGES.html')
t = open(MAIN, encoding='utf8').read()
LIST, _ = json.JSONDecoder().raw_decode(t[t.index('const D=') + 8:])
by = {d['id']: d for d in LIST}
name = {d['n']: d['id'] for d in LIST}
# fichier (sans extension) → nom de la carte dans la liste ; None = pas importé (existe déjà, Hugo : « pas de double »)
MAP = {'Tadej_Pogacar': 'Tadej Pogačar', 'agumon': None, 'wargreymon': None, 'aphrodite des poissons': 'Aphrodite des Poissons', 'atsmu mita': 'Atsumu Miya', 'averell': 'Averell Dalton',
       'boromir': 'Boromir', 'caesar zeppeli': 'Caesar Zeppeli', 'colere vice versa': 'Colère', 'daki demon slayer': 'Daki', 'dee dee': 'Dee Dee', 'docteur octopus': 'Docteur Octopus',
       'doma demon slayer': 'Dôma', 'donatello tortue': 'Donatello', 'eri mha': 'Eri', 'eve wall e': 'EVE', 'falco grice': 'Falco Grice', 'gabi braun': 'Gabi Braun', 'grosminet': 'Grosminet',
       'gyutaro': 'Gyutaro', 'hawks': 'Hawks (Keigo Takami)', 'jack': 'Jack', 'kars jojo': 'Kars', 'kenny acjerman': 'Kenny Ackerman', 'king one piece': 'King', 'kokushibo': 'Kokushibo',
       'kronk': 'Kronk', 'la chose marvel': 'La Chose', 'marky': 'Marky', 'max mayfield': 'Max Mayfield', 'merlin': 'Merlin', 'michangello tortue': 'Michelangelo', 'mirio togata': 'Mirio Togata',
       'osamu miya': 'Osamu Miya', 'overhaul': 'Overhaul (Kai Chisaki)', 'peak finger': 'Peak Finger', "perry l'onithorynque": "Perry l'ornithorynque", 'peter muller': 'Peter Müller',
       'porco gailliard': 'Porco Galliard', 'queen one piece': 'Queen', 'robert eo speedwagon': 'Robert E. O. Speedwagon', 'roi louie': 'Roi Louie', 'sailor neptune': 'Sailor Neptune',
       'sailor saturne': 'Sailor Saturne', 'sailor uranus': 'Sailor Uranus', 'shazam': 'Shazam', 'shinsuke kita': 'Shinsuke Kita', 'taz': 'Taz', 'thor marvel': 'Thor', 'tristesse versa': 'Tristesse',
       'venom marvel': 'Venom', 'yoriichii trugikuni': 'Yoriichi Tsugikuni', 'yzma': 'Yzma', 'émilien taxi': 'Émilien'}
# centre horizontal du sujet (images larges), posé à l'œil
FOCUS = {'Aphrodite des Poissons': .53, 'Atsumu Miya': .30, 'Daki': .40, 'Docteur Octopus': .50, 'Gabi Braun': .5, 'King': .5, 'Kronk': .53, 'Merlin': .45, 'Osamu Miya': .58, 'Peak Finger': .53,
         "Perry l'ornithorynque": .52, 'Peter Müller': .54, 'Porco Galliard': .5, 'Queen': .52, 'Robert E. O. Speedwagon': .53, 'Roi Louie': .52, 'Sailor Saturne': .45, 'Sailor Uranus': .5,
         'Shazam': .77, 'Shinsuke Kita': .42, 'Thor': .53, 'Yoriichi Tsugikuni': .55, 'Émilien': .50}
# sujet trop large pour un portrait : (début, fin) gardés, le reste en fond uni
FLOU = {'Grosminet': (.17, .86)}
# haut du cadre gardé pour les images plus hautes que la carte (0 = tout en haut)
HAUT = {'Tristesse': .49, 'Donatello': 0, 'Averell Dalton': 0, 'EVE': 0, 'Kenny Ackerman': 0}
det = cv2.FaceDetectorYN.create(os.path.join(ROOT, '.cache', 'yunet.onnx'), '', (320, 320), 0.7, 0.3, 50)


def faces(im):
    a = cv2.cvtColor(np.array(im), cv2.COLOR_RGB2BGR)
    k = min(1, 640 / max(a.shape[:2]))
    b = cv2.resize(a, None, fx=k, fy=k)
    det.setInputSize((b.shape[1], b.shape[0]))
    _, f = det.detect(b)
    return [] if f is None else [tuple(float(v) / k for v in x[:4]) for x in f]


def degrade(rgba):
    w, h = rgba.size
    W_, H_ = (w, round(w / R)) if w / h > R else (round(h * R), h)
    W_, H_ = int(W_ * 1.06), int(H_ * 1.06)
    base = ImageStat.Stat(rgba.convert('RGB'), mask=rgba.split()[3]).mean
    top, bot = [min(255, v * .75 + 40) for v in base], [v * .18 for v in base]
    g = Image.new('RGB', (1, H_))
    for y in range(H_):
        g.putpixel((0, y), tuple(int(a + (b - a) * y / (H_ - 1)) for a, b in zip(top, bot)))
    out = g.resize((W_, H_)).convert('RGBA')
    out.alpha_composite(rgba, ((W_ - w) // 2, (H_ - h) // 2))
    return out.convert('RGB')


def marges(im, color):
    w, h = im.size
    W_, H_ = (w, round(w / R)) if w / h > R else (round(h * R), h)
    out = Image.new('RGB', (W_, H_), color)
    out.paste(im, ((W_ - w) // 2, (H_ - h) // 2))
    return out


os.makedirs(W + '/out16', exist_ok=True)
files = sorted(os.listdir(D))
seen = {os.path.splitext(f)[0] for f in files}
assert seen == set(MAP), seen ^ set(MAP)
meta = []
for fn in files:
    n = MAP[os.path.splitext(fn)[0]]
    if not n:
        continue
    cid = name[n]
    im = ImageOps.exif_transpose(Image.open(os.path.join(D, fn))).convert('RGBA')
    orig, alpha = im.size, im.split()[3]
    if sum(alpha.histogram()[:16]) / (orig[0] * orig[1]) > .06:
        out, mode = degrade(im.crop(alpha.point(lambda v: 255 if v > 16 else 0).getbbox())), 'fond ajouté'
    else:
        bg = Image.new('RGB', orig, 'white')
        bg.paste(im, mask=alpha)
        w, h = orig
        co = [bg.getpixel(q) for q in ((1, 1), (w - 2, 1), (1, h - 2), (w - 2, h - 2))]
        if sum(min(c) > 238 for c in co) >= 3:
            out, mode = marges(bg, bg.getpixel((1, 1))), 'marges'
        elif n in FLOU:
            a, b = FLOU[n]
            s = bg.crop((int(w * a), 0, int(w * b), h))
            out, mode = marges(s, s.getpixel((s.size[0] - 3, 3))), 'fond uni'
        elif w / h > R * 1.02:
            nw = round(h * R)
            x = max(0, min(w - nw, round(w * FOCUS.get(n, .5) - nw / 2)))
            out, mode = bg.crop((x, 0, x + nw, h)), 'à la main' if n in FOCUS else 'centre'
        else:
            nh = min(h, round(w / R))
            fs = faces(bg)
            cy = np.mean([y + fh / 2 for _, y, _, fh in fs]) if fs else h * .4
            y0 = int(min(max(0, (h - nh) * HAUT[n] if n in HAUT else cy - nh * .36), h - nh))
            out, mode = bg.crop((0, y0, w, y0 + nh)), 'auto'
    if out.size[1] > 1072:
        out = out.resize((768, 1072), Image.LANCZOS)
    out.save(f'{W}/out16/{cid}.jpg', quality=93)
    meta.append({'id': cid, 'n': n, 'f': by[cid]['f'], 's': by[cid]['s'], 'fausse': 'FAUSSE' in by[cid]['e'], 'mode': mode, 'orig': orig, 'size': out.size})
json.dump(meta, open(W + '/meta16.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0)
cw, ch, cols = 190, 265, 7
ft = ImageFont.truetype('arial.ttf', 12)
for k in range(0, len(meta), 28):
    b = meta[k:k + 28]
    sh = Image.new('RGB', (cols * (cw + 6), -(-len(b) // cols) * (ch + 32)), (70, 70, 70))
    d = ImageDraw.Draw(sh)
    for j, m in enumerate(b):
        x, y = j % cols * (cw + 6), j // cols * (ch + 32)
        sh.paste(Image.open(f"{W}/out16/{m['id']}.jpg").resize((cw, ch)), (x, y + 30))
        d.text((x + 2, y + 1), f"{m['n']} {m['s']}*"[:30], fill='white', font=ft)
        d.text((x + 2, y + 15), f"{m['f'][:18]} {m['mode']} {m['size'][1]}px", fill=(255, 220, 120), font=ft)
    sh.save(f'{W}/c16-{k // 28 + 1}.jpg', quality=85)
print(len(meta), 'cartes, fausses', sum(m['fausse'] for m in meta))
print('petites (< 500 px de haut) :', [(m['n'], m['s'], m['size'][1]) for m in meta if m['size'][1] < 500])
