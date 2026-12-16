"""File « cartes à créer » du lanceur (Admin › 🆕 À créer) : réunit les cartes déjà validées sans image (liste Excel), les idées
(idees.json) et les gros manques (gros-manques.py), puis cherche une image sur des sources ouvertes.
  python scripts/futures/recolte.py            relançable : ne retouche jamais une carte qui a déjà une image
Sort : donnees/futures-cartes-a-chercher/cartes.json (versionné) + images/<id>.(png|jpg) (pas versionné)."""
import importlib.util, io, json, os, re, sys, time, unicodedata, urllib.parse, concurrent.futures as cf
import openpyxl, requests
from PIL import Image
ICI = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(ICI))
DIR = os.path.join(ROOT, 'donnees', 'futures-cartes-a-chercher')
IMG = os.path.join(DIR, 'images')
S = requests.Session()
S.headers['User-Agent'] = 'Mozilla/5.0 (compatible; card-collection-bot/1.0)'
sys.stdout.reconfigure(encoding='utf8')


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', s.replace('œ', 'oe').replace('Œ', 'oe')).encode('ascii', 'ignore').decode().lower()).strip('-')


def get(u, **p):
    for i in range(4):
        r = S.get(u, params=p or None, timeout=60)
        if r.status_code in (429, 500, 502, 503):
            time.sleep(3 * (i + 1))
            continue
        r.raise_for_status()
        return r
    raise RuntimeError(f'HTTP {r.status_code}')


def mw(api, page):
    d = get(api, action='query', prop='pageimages', piprop='original', titles=page, redirects=1, format='json').json()
    for p in (d.get('query', {}).get('pages', {}) or {}).values():
        if 'original' in p:
            return p['original']['source']
    # wiki sans PageImages : la première grande image de l'introduction (l'infobox)
    t = get(api, action='parse', page=page, redirects=1, prop='text', section=0, format='json').json()
    html = ((t.get('parse') or {}).get('text') or {}).get('*', '')
    for m in re.finditer(r'<img[^>]+>', html):
        src = re.search(r'src="([^"]+)"', m[0])
        wd = re.search(r'width="(\d+)"', m[0])
        if src and wd and int(wd[1]) >= 120:
            u = urllib.parse.urljoin(api, src[1].replace('&amp;', '&'))
            return re.sub(r'/thumb/(.+?\.(?:png|jpe?g|webp|gif))/.*$', r'/\1', u, flags=re.I)
    return None


def fichier(api, noms):
    for n in noms:
        d = get(api, action='query', prop='imageinfo', iiprop='url', titles='File:' + n, format='json').json()
        for p in d['query']['pages'].values():
            if p.get('imageinfo'):
                return p['imageinfo'][0]['url']
    return None


def steam(nom):
    norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
    for it in get('https://store.steampowered.com/api/storesearch/', term=nom, l='english', cc='US').json().get('items', []):
        if norm(it['name']) == norm(nom):
            return f'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/{it["id"]}/library_600x900_2x.jpg'
    return None


def une(c):
    k = c['_src'][0]
    try:
        u = {'mw': lambda: mw(*c['_src'][1:3]), 'file': lambda: fichier(*c['_src'][1:3]), 'steam': lambda: steam(c['_src'][1]), 'url': lambda: c['_src'][1]}[k]()
        if not u:
            return c, 'pas d’image'
        im = Image.open(io.BytesIO(get(u).content))
        im.load()
        if min(im.size) < 250:
            return c, f'trop petite {im.size}'
        if im.mode in ('P', 'LA', 'PA'):
            im = im.convert('RGBA')
        im.thumbnail((1600, 1600), Image.LANCZOS)
        if im.mode == 'RGBA' and im.getchannel('A').getextrema()[0] < 250:
            im.save(os.path.join(IMG, c['id'] + '.png'), optimize=True)
        else:
            im.convert('RGB').save(os.path.join(IMG, c['id'] + '.jpg'), quality=92)
        c['src'] = u.split('?')[0]
        return c, None
    except Exception as e:
        return c, f'{type(e).__name__} {str(e)[:90]}'


def main():
    cat = json.load(open(os.path.join(ROOT, '.claude-tmp', 'all.json'), encoding='utf8')) if len(sys.argv) < 2 else [[x['id']] for x in json.load(open(sys.argv[1], encoding='utf8'))['cards']]
    pris = {x[0] for x in cat}
    html = open(os.path.join(DIR, 'OUTIL-IMAGES.html'), encoding='utf8').read()
    D, _ = json.JSONDecoder().raw_decode(html[html.index('const D=') + 8:])
    D = {d['id']: d for d in D}
    cartes, vus = [], set()

    def ajoute(cid, n, s, f, lot, src=None, w='', q=''):
        if cid in pris or cid in vus:
            return print('deja la :', cid)
        vus.add(cid)
        cartes.append({'id': cid, 'n': n, 's': s, 'f': f, 'lot': lot, 'w': w, 'q': q or f'{n} {f}', 'src': '', **({'_src': src} if src else {})})

    ws = openpyxl.load_workbook(os.path.join(DIR, 'futures-cartes-jeux-video.xlsx'), read_only=True, data_only=True).worksheets[0]
    for r in list(ws.iter_rows(values_only=True))[1:]:
        if r[8]:
            d = D.get(r[8], {})
            ajoute(r[8], r[2], int(r[4]), r[1], 'validee', w=d.get('w', ''), q=d.get('q', ''))
    sp = importlib.util.spec_from_file_location('gm', os.path.join(ICI, 'gros-manques.py'))
    gm = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(gm)
    for fid, lab, n, s, src in gm.liste():
        ajoute(f'{fid}-{slug(re.sub(r" [(]GTA[)]$", "", n))}', n, s, lab, 'manque', src)
    for fid, lab, n, s, src in json.load(open(os.path.join(ICI, 'idees.json'), encoding='utf8')):
        ajoute(f'{fid}-{slug(n)}', n, s, lab, 'idee', src)
    os.makedirs(IMG, exist_ok=True)
    la = {f.rsplit('.', 1)[0] for f in os.listdir(IMG)}
    ancien = {c['id']: c for c in json.load(open(os.path.join(DIR, 'cartes.json'), encoding='utf8'))} if os.path.exists(os.path.join(DIR, 'cartes.json')) else {}
    for c in cartes:
        c['src'] = ancien.get(c['id'], {}).get('src', '')
    fd = os.path.join(DIR, 'decisions.json')
    dec = json.load(open(fd, encoding='utf8')) if os.path.exists(fd) else {}
    # une image refusée ou une carte écartée dans le lanceur n'est pas reprise
    todo = [c for c in cartes if '_src' in c and c['id'] not in la and not dec.get(c['id'], {}).get('refusee') and not dec.get(c['id'], {}).get('non')]
    rate = []
    with cf.ThreadPoolExecutor(4) as ex:
        for i, (c, e) in enumerate(ex.map(une, todo)):
            if e:
                rate.append((c['f'], c['n'], e))
    for c in cartes:
        c.pop('_src', None)
    json.dump(cartes, open(os.path.join(DIR, 'cartes.json'), 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0)
    print(len(cartes), 'cartes ;', len(todo) - len(rate), 'images trouvées ; ratées', len(rate))
    for r in rate:
        print('  ', *r)


main()
