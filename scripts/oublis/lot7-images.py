import json, os, re, time, io, requests, openpyxl, unicodedata, shutil, glob
from PIL import Image
H = {'User-Agent': 'image-lookup/1.0 (generic client)'}
SRC = os.path.expanduser('~/Downloads/LOT 7 monde.xlsx')
COPY = 'C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-7-monde-notes-hugo.xlsx'


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', s.replace('ø', 'o').replace('Ø', 'O').replace('ł', 'l')).encode('ascii', 'ignore').decode().lower()).strip('-')


rows = [(r[1], int(r[0]), r[2]) for r in openpyxl.load_workbook(COPY, data_only=True)['Lot 7 Monde'].iter_rows(min_row=2, values_only=True) if r[1] and str(r[0]).upper() != 'X']
T = {}
OK = re.compile('.')
W = 'wiki7.json'
res = json.load(open(W, encoding='utf8')) if os.path.exists(W) else {}


def api(lang, titles):
    out = {}
    for i in range(0, len(titles), 40):
        b = titles[i:i + 40]
        for k in range(6):
            r = requests.post(f'https://{lang}.wikipedia.org/w/api.php', headers=H, data={'action': 'query', 'titles': '|'.join(b), 'redirects': 1, 'prop': 'pageimages|description', 'piprop': 'thumbnail', 'pithumbsize': 960, 'pilicense': 'any', 'pilimit': 50, 'format': 'json', 'formatversion': 2}, timeout=60)
            if r.status_code == 200:
                break
            time.sleep(20 * (k + 1))
        q = r.json()['query']
        al = {x['from']: x['to'] for x in q.get('normalized', []) + q.get('redirects', [])}
        P = {p['title']: p for p in q['pages']}
        for t in b:
            u = t
            for _ in range(4):
                u = al.get(u, u)
            out[t] = P.get(u, {})
        time.sleep(3)
    return out


if not res:
    for lang in ('fr', 'en'):
        todo = [n for n, s, a in rows if n not in res]
        P = api(lang, [T.get(n, n) for n in todo])
        for n in todo:
            p = P[T.get(n, n)]
            th = (p.get('thumbnail') or {})
            if th.get('source') and not re.search(r'homonym|disambiguation|surname|given name|prénom|patronyme|topics referred', p.get('description', ''), re.I):
                res[n] = {'lang': lang, 'title': p['title'], 'desc': p.get('description', ''), 'url': th['source']}
    json.dump(res, open(W, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
print('pages trouvees', len(res), 'sur', len(rows))
print('SANS', [n for n, s, a in rows if n not in res], flush=True)
os.makedirs('img7', exist_ok=True)
fail = []
for n, s, a in rows:
    p = f'img7/{slug(n)}.png'
    if n not in res or os.path.exists(p):
        continue
    u = res[n]['url'].split('?utm')[0]
    code = None
    for k in range(4):
        q = requests.get(u, headers=H, timeout=60)
        code = q.status_code
        if code == 429:
            time.sleep(min(90, int(q.headers.get('retry-after', 15))) + 3)
            continue
        break
    if code == 200:
        try:
            Image.open(io.BytesIO(q.content)).convert('RGBA').save(p)
            print('ok', n, flush=True)
        except Exception as e:
            fail.append((n, str(e)))
    else:
        fail.append((n, code))
    time.sleep(2.5)
print('FINI images', len(os.listdir('img7')), 'echecs', fail)
