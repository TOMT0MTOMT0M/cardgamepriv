"""
Images choisies (donnees/tele/images) -> cartes plein cadre 768x1072 (donnees/tele/cartes) + planches de contrôle (.claude-tmp/tele-pl-*.jpg).

  python scripts/tele/recadre.py <yunet.onnx>

Photo : recadrée sur les visages (YuNet), sans bande. Logo, ou image large sans visage : posée entière sur un fond plein cadre
(couleur du bord si elle est unie, sinon l'image elle-même agrandie et floue) : jamais de marge vide, même en 6 étoiles.
donnees/tele/cadres.json {id: "plein" | "entier" | "clair" (fond clair) | [x, zoom, y]} force le cadrage d'une carte (x = centre, de 0 à 1).
"""
import collections, json, os, re, sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = os.path.join(ROOT, 'donnees', 'tele')
W, H = 768, 1072
R = W / H
det = cv2.FaceDetectorYN.create(sys.argv[1], '', (320, 320), 0.75, 0.3, 50)


def load(f, d=None):
    p = os.path.join(D, f)
    return json.load(open(p, encoding='utf8')) if os.path.exists(p) else d


def faces(im):
    a = cv2.cvtColor(np.array(im), cv2.COLOR_RGB2BGR)
    k = min(1, 640 / max(a.shape[:2]))
    b = cv2.resize(a, None, fx=k, fy=k) if k < 1 else a
    det.setInputSize((b.shape[1], b.shape[0]))
    _, f = det.detect(b)
    return [] if f is None else [tuple(float(v) / k for v in x[:4]) for x in f if x[2] / k > im.size[0] * .03]


def sans_bandes(im):
    """Retire les bandes noires d'une vignette vidéo."""
    g = np.array(im.convert('L')).astype(int)
    li = np.where((g.max(1) > 40))[0]
    co = np.where((g.max(0) > 40))[0]
    if len(li) < 40 or len(co) < 40:
        return im
    x0, y0, x1, y1 = co[0], li[0], co[-1] + 1, li[-1] + 1
    return im.crop((x0, y0, x1, y1)) if (x1 - x0) * (y1 - y0) > .35 * im.size[0] * im.size[1] else im


def plein(im, fs, cx=None, zoom=1, cy=None):
    w, h = im.size
    cw, ch = (w, w / R) if w / h <= R else (h * R, h)
    cw, ch = cw / zoom, ch / zoom
    if cx is not None:
        x = cx * w
    elif fs:
        gros = max(f[2] * f[3] for f in fs)
        fs = [f for f in fs if f[2] * f[3] > gros * .35]
        x = max(np.linspace(cw / 2, w - cw / 2, 81), key=lambda c: (round(sum(min(1, max(0, min(f[0] + f[2], c + cw / 2) - max(f[0], c - cw / 2)) / f[2]) * f[2] * f[3] for f in fs) / gros, 2), -abs(np.mean([f[0] + f[2] / 2 for f in fs]) - c)))
    else:
        x = w / 2
    y = np.mean([f[1] + f[3] / 2 for f in fs]) - ch * .36 if fs else (h - ch) * .4
    if cy is not None:
        y = cy * (h - ch)
    x0 = min(max(0, x - cw / 2), w - cw)
    y0 = min(max(0, y), h - ch)
    return im.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((W, H), Image.LANCZOS)


def entier(im, alpha, fond=None):
    """Image entière sur un fond plein cadre."""
    w, h = im.size
    k = min(W * .9 / w, H * .8 / h) if alpha is not None else min(W / w, H / h)
    s = im.resize((max(1, int(w * k)), max(1, int(h * k))), Image.LANCZOS)
    a = np.array(im).reshape(h, w, 3)
    bord = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    if alpha is not None:
        # logo détouré : fond sombre si le logo est clair, clair sinon, teinté par sa couleur dominante
        m = np.array(alpha) > 128
        c = a[m].mean(0) if m.any() else np.array([128, 128, 128])
        clair = c @ [.3, .59, .11] > 150 and fond != 'clair'
        haut, bas = (c * .28, c * .08) if clair else (c * .12 + 255 * .88, c * .32 + 255 * .68)
        t = np.linspace(0, 1, H)[:, None]
        bg = Image.fromarray(np.repeat((haut * (1 - t) + bas * t)[:, None, :], W, 1).clip(0, 255).astype('uint8'))
        bg.paste(s, ((W - s.size[0]) // 2, (H - s.size[1]) // 2), alpha.resize(s.size, Image.LANCZOS))
        return bg
    if np.percentile(np.abs(bord - np.median(bord, 0)).max(1), 90) < 18:
        bg = Image.new('RGB', (W, H), tuple(int(v) for v in np.median(bord, 0)))
    else:
        z = max(W / w, H / h)
        bg = im.resize((int(w * z) + 1, int(h * z) + 1), Image.LANCZOS)
        x, y = (bg.size[0] - W) // 2, (bg.size[1] - H) // 2
        bg = ImageEnhance.Brightness(bg.crop((x, y, x + W, y + H)).filter(ImageFilter.GaussianBlur(38))).enhance(.6)
    # bords fondus dans le fond
    m = Image.new('L', s.size, 255)
    p = np.array(m).astype(float)
    n = min(60, s.size[1] // 6)
    if s.size[1] < H - 4:
        r = np.linspace(0, 255, n)[:, None]
        p[:n] = np.minimum(p[:n], r)
        p[-n:] = np.minimum(p[-n:], r[::-1])
    bg.paste(s, ((W - s.size[0]) // 2, (H - s.size[1]) // 2), Image.fromarray(p.astype('uint8')))
    return bg


L = {c['id']: c for c in load('liste.json')}
notes, choix, auto, cadres, cand = load('notes.json'), load('choix.json'), load('choix-auto.json'), load('cadres.json', {}), load('candidats.json')
T = [i for i, s in notes.items() if s not in ('X', '-') and (i in choix or auto.get(i) not in (None, 'attente'))]
T.sort(key=lambda i: (-notes[i], i in choix and -1 or 0))
os.makedirs(os.path.join(D, 'cartes'), exist_ok=True)
meta = {}
for i in T:
    src = Image.open(os.path.join(D, 'images', i + '.png')).convert('RGBA')
    al = src.split()[3]
    trans = sum(al.histogram()[:128]) / (src.size[0] * src.size[1]) > .03
    im = Image.new('RGB', src.size, 'white')
    im.paste(src, mask=al)
    if trans:
        b = al.point(lambda v: 255 if v > 20 else 0).getbbox()
        im, al = im.crop(b), al.crop(b)
        # les pixels pleins sans le blanc du fond
        c = Image.new('RGB', src.size)
        c.paste(src.convert('RGB'))
        im = c.crop(b)
    else:
        im = sans_bandes(im)
    u = choix.get(i) if choix.get(i) != 'colle' else None
    u = u or (auto.get(i) if i not in choix else None)
    logo = any(x.get('logo') for x in cand.get(i, []) if x['url'] == u) or 'poster' in next((x['src'] for x in cand.get(i, []) if x['url'] == u), '')
    fs = [] if trans else faces(im)
    ratio = im.size[0] / im.size[1]
    f = cadres.get(i)
    pers = L[i]['type'] not in ('émission', 'chaîne', 'objet', 'lieu', 'épreuve', 'magazine')
    if isinstance(f, list):
        out, mode = plein(im, faces(im) if len(f) < 3 else [], *f), 'force'
    elif f == 'plein' or f is None and not trans and (ratio <= R * 1.12 or pers or (fs and not logo and L[i]['type'] != 'émission')):
        out, mode = plein(im, fs), 'plein'
    elif f is None and not trans and not logo and ratio <= .95:
        out, mode = plein(im, fs), 'plein'
    else:
        out, mode = entier(im, al if trans else None, f), 'entier'
    out.save(os.path.join(D, 'cartes', i + '.jpg'), quality=90)
    meta[i] = (mode, im.size, len(fs))
# un reste d'un ancien choix ne doit pas partir dans le jeu
for x in os.listdir(os.path.join(D, 'cartes')):
    if x[:-4] not in meta:
        os.remove(os.path.join(D, 'cartes', x))
print(len(meta), collections.Counter(m[0] for m in meta.values()))
w, h, C, P = 150, 209, 11, 66
ft = ImageFont.truetype('arial.ttf', 12)
for k in range(0, len(T), P):
    b = T[k:k + P]
    sh = Image.new('RGB', (C * (w + 5), -(-len(b) // C) * (h + 20)), (60, 60, 60))
    d = ImageDraw.Draw(sh)
    for j, i in enumerate(b):
        x, y = j % C * (w + 5), j // C * (h + 20)
        sh.paste(Image.open(os.path.join(D, 'cartes', i + '.jpg')).resize((w, h)), (x, y + 17))
        d.text((x + 2, y + 2), f'{k + j} {notes[i]}* {L[i]["nom"]}'[:23], fill='#9f9' if i in choix else 'white', font=ft)
    sh.save(os.path.join(ROOT, '.claude-tmp', f'tele-pl-{k // P}.jpg'), quality=82)
json.dump(T, open(os.path.join(ROOT, '.claude-tmp', 'tele-ordre.json'), 'w'))
