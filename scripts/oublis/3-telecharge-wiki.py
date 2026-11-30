import json, sys, os, re, time, io, requests, unicodedata
from PIL import Image
S = sys.argv[1]; D = S + '/img'
def slug(s): return re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', s.replace('P!nk', 'pink')).encode('ascii', 'ignore').decode().lower()).strip('-')
W = json.load(open(S + '/wiki.json', encoding='utf8'))
L = "Bérurier Noir;Ariana Grande;Billie Eilish;Dua Lipa;Mariah Carey;Pink Floyd;Radiohead;The Cure;The Rolling Stones;Björk;Duran Duran;Eurythmics;Jessie J;Jimin;Kygo;Marshmello;Mika;Mobb Deep;SZA;Massive Attack;NewJeans;Oum Kalthoum;The Clash;The Chemical Brothers;Jessica Simpson;George Michael;Spice Girls;Hatsune Miku;Adele;Selena Gomez;Lana Del Rey;Post Malone;Kenshi Yonezu;aespa;YOASOBI".split(';')
for n in L:
    p = f'{D}/{slug(n)}.jpg'; r = W[n]; u = (r.get('img') or '').split('?')[0]
    if os.path.exists(p) or not u: print(n, 'deja' if u else 'RIEN'); continue
    m = re.match(r'(https://upload\.wikimedia\.org/wikipedia/[a-z]+)/(.+/)([^/]+)$', u); c = []
    if m and max(r['w'], r['h']) > 1300:
        for px in (960, 1280):
            if r['w'] > px: c.append(f'{m[1]}/thumb/{m[2]}{m[3]}/{px}px-{m[3]}')
    c.append(u); ok = 0
    for x in c:
        for k in range(3):
            q = requests.get(x, headers={'User-Agent': 'image-lookup/1.0 (generic client)'}, timeout=60)
            if q.status_code == 429: time.sleep(min(60, int(q.headers.get('retry-after', 10))) + 3); continue
            break
        if q.status_code == 200:
            try: Image.open(io.BytesIO(q.content)).convert('RGB').save(p, quality=92); ok = 1; break
            except Exception as e: print(e)
        time.sleep(2)
    print(n, 'ok' if ok else ('ECHEC', q.status_code, u), r['w'], r['h'], flush=True); time.sleep(2)
