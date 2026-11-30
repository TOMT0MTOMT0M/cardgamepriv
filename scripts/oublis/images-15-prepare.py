import json, os, re, sys, shutil, unicodedata, collections
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter, ImageStat, PngImagePlugin
PngImagePlugin.MAX_TEXT_CHUNK = 64 * 1024 * 1024
S = 'C:/Users/soeti/AppData/Local/Temp/claude/7d74d6a32dff67b9/bdc390ec-4b38-4e31-af6c-8a39e9c0c2b9/scratchpad'
sys.path.insert(0, S)
from sheet_lib import crop, R as RATIO
D = os.path.expanduser('~/Desktop/15 images')
exec(open('.claude-tmp/match15.py', encoding='utf8').read().split("def show(c)")[0].replace('print(', 'print('))
# correspondances verifiees a l'oeil (planches) quand le nom du fichier ne suffit pas
FIX = {'ail': 'miam-ail', 'billy': 'pop-billy-youtube-fr', 'grenade': 'miam-grenade', 'pluto': 'pop-pluto-le-monde-magique-de-disney', 'rumi': 'pop-rumi-kpop-demon-hunters', 'nautilus': 'geo-sous-marin-nautilus',
       'grey fullbuster': 'pop-gray-fullbuster', 'antraigues': 'ard-antraigues-sur-volane', 'bob le minion': 'pop-bob-moi-moche-et-mechant', 'byilhan': 'pop-byilhann', 'coraline': 'pop-coraline-jones', 'cesar ape': 'pop-cesar',
       'disneyland tokio': None, 'glen viel': 'miam-glenn-viel', 'higuita': 'spt-rene-higuita', 'kevin moi moche mechant': 'pop-kevin-moi-moche-et-mechant', 'manstatuono': 'spt-franco-mastantuono', 'marin nemo': 'pop-marin-le-monde-de-nemo',
       'mickey3d': 'pop-mickey-3d', 'mr bison sf': 'jv-street-fighter-m-bison', 'obelisk le tourmenteur': 'pop-obelisk-the-tormentor', 'raiden mortal kombat': 'jv-mortal-kombat-raiden', 'shin kingdom': 'pop-shin-xin',
       'stuart moi moche mechant': 'pop-stuart', 'teen tians changelin': 'pop-changelin-teen-titans', 'teen titan raven': 'pop-raven-teen-titans', 'teen titans cyborg': 'pop-cyborg-teen-titans', 'teen titans robin': 'pop-robin-teen-titans',
       'tom aspinaal': 'spt-tom-aspinall', 'valverde': 'spt-federico-valverde', 'vivier': 'ard-viviers', 'weah george': 'spt-george-weah', 'winnie': 'pop-winnie-l-ourson'}
byid = {c['id']: c for c in C}
FIX['disneyland tokio'] = next(c['id'] for c in C if c['name'] == 'Tokyo Disneyland')
pairs = {}
for fn in files:
    k = f(os.path.splitext(fn)[0])
    if k in FIX:
        cid = FIX[k]
    else:
        h = res[fn][0]
        assert len(h) == 1, (fn, [c['id'] for c in h])
        cid = h[0]['id']
    assert cid in byid, (fn, cid)
    assert not cid.startswith('mrv-')
    pairs[fn] = cid
assert len(set(pairs.values())) == len(pairs), 'deux images pour une carte'
# recadrages poses a la main : centre horizontal du sujet (0 = gauche, 1 = droite)
FOCUS = json.load(open('.claude-tmp/focus15.json', encoding='utf8')) if os.path.exists('.claude-tmp/focus15.json') else {}
MARGES = set(json.load(open('.claude-tmp/marges15.json', encoding='utf8'))) if os.path.exists('.claude-tmp/marges15.json') else set()


def marges(im, color):
    w, h = im.size
    W_, H_ = (w, round(w / RATIO)) if w / h > RATIO else (round(h * RATIO), h)
    out = Image.new('RGB', (W_, H_), color)
    out.paste(im, ((W_ - w) // 2, (H_ - h) // 2))
    return out


def degrade(rgba):
    # fond sombre teinte de la couleur moyenne du personnage (images detourees)
    w, h = rgba.size
    W_, H_ = (w, round(w / RATIO)) if w / h > RATIO else (round(h * RATIO), h)
    W_, H_ = int(W_ * 1.06), int(H_ * 1.06)
    st = ImageStat.Stat(rgba.convert('RGB'), mask=rgba.split()[3])
    base = st.mean
    top = tuple(int(min(255, v * 0.75 + 40)) for v in base)
    bot = tuple(int(v * 0.18) for v in base)
    g = Image.new('RGB', (1, H_))
    for y in range(H_):
        t = y / (H_ - 1)
        g.putpixel((0, y), tuple(int(a + (b - a) * t) for a, b in zip(top, bot)))
    out = g.resize((W_, H_)).convert('RGBA')
    out.alpha_composite(rgba, ((W_ - w) // 2, (H_ - h) // 2))
    return out.convert('RGB')


os.makedirs('.claude-tmp/src15', exist_ok=True)
meta = []
STARS = {'common': 1, 'uncommon': 2, 'rare': 3, 'epic': 4, 'legendary': 5, 'mythic': 6, 'secret': 7}
for no, fn in enumerate(files, 1):
    cid = pairs[fn]
    im = ImageOps.exif_transpose(Image.open(os.path.join(D, fn))).convert('RGBA')
    alpha = im.split()[3]
    transp = sum(alpha.histogram()[:16]) / (im.size[0] * im.size[1]) > 0.06
    mode = ''
    if transp:
        bbox = alpha.point(lambda v: 255 if v > 16 else 0).getbbox()
        out = degrade(im.crop(bbox))
        mode = 'fond ajouté'
    else:
        bg = Image.new('RGB', im.size, 'white')
        bg.paste(im, mask=alpha)
        w, h = bg.size
        corners = [bg.getpixel(q) for q in ((1, 1), (w - 2, 1), (1, h - 2), (w - 2, h - 2))]
        blanc = sum(min(c) > 238 for c in corners) >= 3
        if (blanc or cid in MARGES) and cid not in FOCUS:
            out = marges(bg, bg.getpixel((1, 1)))
            mode = 'marges'
        elif cid in FOCUS and w / h > RATIO:
            nw = round(h * RATIO)
            x = max(0, min(w - nw, round(w * FOCUS[cid] - nw / 2)))
            out = bg.crop((x, 0, x + nw, h))
            mode = 'à la main'
        else:
            out = crop(bg)[0]
    if out.size[1] > 1072:
        out = out.resize((768, 1072), Image.LANCZOS)
    out.save(f'.claude-tmp/src15/{cid}.jpg', quality=93)
    c = byid[cid]
    meta.append({'no': no, 'file': fn, 'id': cid, 'name': c['name'], 'album': S_ if False else None, 'stars': STARS[c['rarity']], 'avant': bool(c['file']), 'size': out.size, 'mode': mode, 'orig': list(im.size)})
cat_s = {s['id']: s['label'] for s in cat['subs']}
for m in meta:
    m['album'] = cat_s[byid[m['id']]['sub']]
json.dump(meta, open('.claude-tmp/meta15.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0)
W, H, cols = 180, 251, 7
ft = ImageFont.truetype('arial.ttf', 12)
for k in range(0, len(meta), 28):
    b = meta[k:k + 28]
    sh = Image.new('RGB', (cols * (W + 8), -(-len(b) // cols) * (H + 34)), (70, 70, 70))
    d = ImageDraw.Draw(sh)
    for j, m in enumerate(b):
        x, y = j % cols * (W + 8), j // cols * (H + 34)
        sh.paste(Image.open(f".claude-tmp/src15/{m['id']}.jpg").resize((W, H)), (x, y + 32))
        d.text((x + 2, y + 2), f"{m['no']}. {m['name']} {m['stars']}*"[:30], fill='white', font=ft)
        d.text((x + 2, y + 17), m['album'][:30], fill=(255, 220, 120), font=ft)
    sh.save(f'.claude-tmp/c15-{k // 28 + 1}.jpg', quality=85)
print(len(meta), 'cartes ; sans image avant :', sum(not m['avant'] for m in meta), '; remplacées :', sum(m['avant'] for m in meta))
print('petites (<500 px de haut) :', [(m['no'], m['name'], m['size']) for m in meta if m['size'][1] < 500])
