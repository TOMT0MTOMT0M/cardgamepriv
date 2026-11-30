import json, os, sys, re, unicodedata, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
S = sys.argv[1]
def slug(s): return re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', s.replace('P!nk', 'pink')).encode('ascii', 'ignore').decode().lower()).strip('-')
det = cv2.FaceDetectorYN.create(S + '/yunet.onnx', '', (320, 320), 0.7, 0.3, 50)
def faces(im):
    a = cv2.cvtColor(np.array(im.convert('RGB')), cv2.COLOR_RGB2BGR); k = 640 / max(a.shape[:2]); b = cv2.resize(a, None, fx=k, fy=k) if k < 1 else a; k = min(1, k)
    det.setInputSize((b.shape[1], b.shape[0])); _, f = det.detect(b)
    return [] if f is None else [tuple(float(v) / k for v in x[:4]) for x in f]
R = 768 / 1072
def crop(im):
    w, h = im.size
    if w / h <= R * 1.02:
        nh = min(h, w / R); fs = faces(im)
        cy = (np.mean([y + fh / 2 for x, y, fw, fh in fs]) if fs else h * .4); y0 = min(max(0, cy - nh * .36), h - nh)
        return im.crop((0, int(y0), w, int(y0 + nh))), len(fs), 1.0
    nw = h * R; fs = faces(im); n = len(fs)
    if fs:
        # fenetre qui contient le plus de visage (surface), puis la plus centree
        best = None
        for c in np.linspace(nw / 2, w - nw / 2, 80):
            s = sum(fw * fh for x, y, fw, fh in fs if x >= c - nw / 2 and x + fw <= c + nw / 2)
            ins = [x + fw / 2 for x, y, fw, fh in fs if x >= c - nw / 2 and x + fw <= c + nw / 2]
            off = abs(np.mean(ins) - c) if ins else 1e9
            key = (round(s), -off)
            if best is None or key > best[0]: best = (key, c, len(ins))
        c = best[1]; kept = best[2] / n
    else: c, kept = w / 2, 0
    return im.crop((int(c - nw / 2), 0, int(c + nw / 2), h)), n, kept
if __name__ == '__main__':
    N = [n for i, n in json.load(open(S + '/newids.json', encoding='utf8'))]
    a, b = int(sys.argv[2]), int(sys.argv[3]); cols = 6; W, H = 130, 181
    L = N[a:b]; rows = -(-len(L) // cols)
    sh = Image.new('RGB', (cols * (2 * W + 14), rows * (H + 20)), 'white'); d = ImageDraw.Draw(sh); ft = ImageFont.truetype('arial.ttf', 12)
    for j, n in enumerate(L):
        x, y = (j % cols) * (2 * W + 14), (j // cols) * (H + 20)
        t = f'{a + j} {n}'
        for q, dd in enumerate(('img', 'dz')):
            p = f'{S}/{dd}/{slug(n)}.jpg'
            if os.path.exists(p):
                im = Image.open(p); c, nf, k = crop(im); sh.paste(c.resize((W, H)), (x + q * (W + 2), y + 18))
                d.text((x + q * (W + 2) + 2, y + 20), f'{"W" if q == 0 else "D"} {im.size[0]}x{im.size[1]} {nf}', fill='yellow', font=ft, stroke_width=1, stroke_fill='black')
        d.text((x + 2, y + 2), t, fill='black', font=ft)
    sh.save(f'{S}/sheet-{a}.jpg', quality=82)
