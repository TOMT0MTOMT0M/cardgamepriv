import json, os, re, time, io, requests, openpyxl, unicodedata
from PIL import Image, PngImagePlugin
PngImagePlugin.MAX_TEXT_CHUNK = 64 * 1024 * 1024
H = {'User-Agent': 'image-lookup/1.0 (generic client)'}
SRC = 'C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-6-albums-notes-hugo.xlsx'


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', s.replace('œ', 'oe')).encode('ascii', 'ignore').decode().lower()).strip('-')


rows = [(r[1], int(r[0]), r[2]) for r in openpyxl.load_workbook(SRC, data_only=True).worksheets[0].iter_rows(min_row=2, values_only=True) if r[1] and str(r[0]).upper() != 'X']
os.makedirs('img6', exist_ok=True)
RES = 'img6.json'
res = json.load(open(RES, encoding='utf8')) if os.path.exists(RES) else {}
key = lambda alb, n: slug(alb) + '--' + slug(n)


def save(alb, n, url, src):
    k = key(alb, n)
    u = url.split('?utm')[0]
    code = None
    for t in range(4):
        q = requests.get(u, headers=H, timeout=60)
        code = q.status_code
        if code == 429:
            time.sleep(min(90, int(q.headers.get('retry-after', 15))) + 3)
            continue
        break
    if code != 200:
        print('ECHEC', alb, n, code, flush=True)
        return
    Image.open(io.BytesIO(q.content)).convert('RGBA').save(f'img6/{k}.png')
    res[k] = {'src': src}
    json.dump(res, open(RES, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    print('ok', alb, n, '<-', src, flush=True)
    time.sleep(1.5)


# 1. animés : AniList, le personnage doit appartenir à l'œuvre
ANI = {'Kingdom': ['Kingdom'], 'Gundam': ['Mobile Suit Gundam', 'Mobile Suit Gundam Wing', 'Mobile Suit Gundam SEED', 'Mobile Suit Gundam 00', 'Mobile Suit Gundam: The Witch from Mercury', 'Mobile Suit Zeta Gundam', 'Mobile Suit Gundam Unicorn'],
       'Fate': ['Fate/stay night', 'Fate/Zero', 'Fate/Grand Order: Zettai Majuu Sensen Babylonia', 'Fate/stay night: Unlimited Blade Works'], 'Puella Magi Madoka Magica': ['Mahou Shoujo Madoka Magica'], 'Initial D': ['Initial D', 'Initial D Second Stage', 'Initial D Fourth Stage'],
       'K-On!': ['K-On!'], 'Claymore': ['Claymore'], 'Kakegurui': ['Kakegurui'], 'Saiki Kusuo': ['Saiki Kusuo no Psi-nan'], 'Reborn!': ['Katekyou Hitman REBORN!']}
ALIAS = {'Shin (Xin)': ['xin', 'shin'], 'Ei Sei': ['ei sei', 'sei ei', 'zheng ying', 'ying zheng'], 'Ou Ki': ['ou ki', 'ki ou', 'wang qi'], 'Kyou Kai': ['kyou kai', 'qiang lei', 'kai kyou'], 'Saber (Artoria Pendragon)': ['artoria pendragon', 'saber'],
         'Archer (Emiya)': ['emiya', 'archer'], 'Lancer (Cú Chulainn)': ['cu chulainn', 'lancer'], 'Rider (Medusa)': ['medusa', 'rider'], 'Berserker (Héraclès)': ['heracles', 'berserker'], 'Caster (Médée)': ['medea', 'caster'], "Jeanne d'Arc (Fate)": ["jeanne d arc"],
         'Iskandar': ['iskandar', 'rider'], 'Char Aznable': ['char aznable'], 'Takumi Fujiwara': ['takumi fujiwara'], 'Kyubey': ['kyubey', 'kyuubee'], 'Reborn': ['reborn'], 'Clare': ['clare']}
Q = 'query($s:String,$p:Int){Media(search:$s,type:ANIME){title{romaji} characters(page:$p,perPage:25,sort:[ROLE,FAVOURITES_DESC]){pageInfo{hasNextPage} nodes{name{full alternative} image{large}}}}}'


def norm(s):
    return ' '.join(sorted(slug(s).replace('ou-', 'o-').split('-')))


for alb, medias in ANI.items():
    names = [n for n, s, a in rows if a == alb and key(a, n) not in res]
    if not names:
        continue
    nodes = []
    for m in medias:
        for p in range(1, 4):
            for t in range(4):
                r = requests.post('https://graphql.anilist.co', json={'query': Q, 'variables': {'s': m, 'p': p}}, headers=H, timeout=40)
                if r.status_code == 429:
                    time.sleep(int(r.headers.get('retry-after', 60)) + 2)
                    continue
                break
            j = r.json()
            if not (j.get('data') or {}).get('Media'):
                print('AniList rien', m, flush=True)
                break
            c = j['data']['Media']['characters']
            nodes += c['nodes']
            time.sleep(2.2)
            if not c['pageInfo']['hasNextPage']:
                break
    for n in names:
        wants = ALIAS.get(n, [re.sub(r' \([^)]*\)$', '', n)])
        hit = None
        for w in wants:
            for x in nodes:
                cand = [x['name']['full'] or ''] + [a for a in (x['name']['alternative'] or []) if a]
                if any(norm(w) == norm(c) for c in cand):
                    hit = x
                    break
            if hit:
                break
        if hit and hit['image']['large'] and 'default' not in hit['image']['large']:
            save(alb, n, hit['image']['large'], 'anilist:' + hit['name']['full'])

# 2. le reste : page Wikipédia consacrée au personnage seulement (jamais la page de l'œuvre ni une liste)
WP = {'Gru': 'Gru (Despicable Me)', 'Bob (Minion)': None, 'Bambi': 'Bambi (character)', "Cruella d'Enfer": 'Cruella de Vil', "Winnie l'ourson": 'Winnie-the-Pooh', 'Tigrou': 'Tigger', 'Porcinet': 'Piglet (Winnie-the-Pooh)', 'Bourriquet': 'Eeyore', 'Jack Skellington': 'Jack Skellington', 'Sally': 'Sally (The Nightmare Before Christmas)', 'Oogie Boogie': 'Oogie Boogie',
      'Gumball Watterson': 'Gumball Watterson', 'Charlie Morningstar': 'Charlie Morningstar', 'Alastor': 'Alastor (Hazbin Hotel)', 'César (La Planète des singes)': 'Caesar (Planet of the Apes)', 'Mary Poppins': 'Mary Poppins (character)', 'Le Grinch': 'Grinch', 'Le Marsupilami': 'Marsupilami', 'Coraline Jones': 'Coraline Jones', 'Agatha Harkness': 'Agatha Harkness', 'Monica Rambeau': 'Monica Rambeau', 'The Punisher (Frank Castle)': 'Punisher', 'Billy Russo': 'Jigsaw (Marvel Comics)', 'Micro': 'Microchip (comics)', 'George Taylor': 'George Taylor (Planet of the Apes)', 'Cornelius': 'Cornelius (Planet of the Apes)', 'Koba': 'Koba (Planet of the Apes)',
      'Bloom': 'Bloom (Winx Club)', 'Yakari': 'Yakari', 'Alan Garner': 'Alan Garner (The Hangover)', 'Lucky': 'Lucky (101 Dalmatians)', 'Panpan': 'Thumper (Bambi)', 'Zéro': None, 'RX-78-2 Gundam': 'RX-78-2 Gundam', 'Toyota AE86 Trueno': 'Toyota AE86', "Char's Zaku II": 'Zaku', 'Unicorn Gundam': None, 'Kid Paddle': None, 'Boule': None, 'Bill': None}
todo = [(n, a) for n, s, a in rows if key(a, n) not in res and WP.get(n)]
titles = [WP[n] for n, a in todo]
P = {}
for i in range(0, len(titles), 40):
    for t in range(6):
        r = requests.post('https://en.wikipedia.org/w/api.php', headers=H, data={'action': 'query', 'titles': '|'.join(titles[i:i + 40]), 'redirects': 1, 'prop': 'pageimages|description', 'piprop': 'thumbnail', 'pithumbsize': 960, 'pilicense': 'any', 'pilimit': 50, 'format': 'json', 'formatversion': 2}, timeout=60)
        if r.status_code == 200:
            break
        time.sleep(20 * (t + 1))
    q = r.json()['query']
    al = {x['from']: x['to'] for x in q.get('normalized', []) + q.get('redirects', [])}
    PP = {p['title']: p for p in q['pages']}
    for t in titles[i:i + 40]:
        u = t
        for _ in range(4):
            u = al.get(u, u)
        P[t] = PP.get(u, {})
    time.sleep(3)
for n, a in todo:
    p = P.get(WP[n], {})
    title = p.get('title', '')
    th = (p.get('thumbnail') or {}).get('source', '')
    work = re.search(r'\b(film|series|franchise|novel|musical)\b', p.get('description', '') or '') and not re.search(r'character', p.get('description', ''), re.I)
    if p.get('missing') or not th or title.startswith(('List of', 'Characters')) or work:
        print('rien', a, n, '(', title, '|', p.get('description'), ')', flush=True)
        continue
    save(a, n, th, 'wikipedia:' + title)
print('FINI', len(res), 'sur', len(rows))
