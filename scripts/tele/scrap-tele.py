"""
Récolte du booster Télé : émissions, jeux, animateurs, candidats + plusieurs images candidates par carte.

  python scripts/tele/scrap-tele.py liste      [--min 500] [--max 400]  noms, infobox, vues -> donnees/tele/liste.json
  python scripts/tele/scrap-tele.py images     [--n 20] [--video]        images candidates   -> donnees/tele/candidats.json
  python scripts/tele/scrap-tele.py sortie     [--catalogue all.tsv]     tele.xlsx, tele.csv, CHOISIR.html
  python scripts/tele/scrap-tele.py telecharge                           images choisies (choix.json) -> donnees/tele/images/

Wikimedia limite les robots anonymes à ≈ 10 requêtes par minute (tous ses sites ensemble) : tout part par paquets de 50,
une requête toutes les 6,3 s. Compter ≈ 30 min pour « liste » et ≈ 1 h pour « images ». Ne pas baisser PAUSE_WIKI (429).
Tout est mis en cache dans .cache/tele : on peut couper et relancer. noms.txt = noms ajoutés à la main ou par Gemini.
Sources, toutes par API publique (rien n'est contourné ; jamais d'adresse inventée) :
  Wikipédia FR (infobox, vues), Wikidata (photo P18, logo P154), Commons, autres Wikipédia, TVmaze,
  Dailymotion (vignettes, à vérifier à l'œil : seulement si le reste manque, ou --video),
  Openverse (photos libres) et Deezer (chanteurs de télé-crochet) pour les cartes pauvres,
  TMDB si la variable TMDB_KEY (clé gratuite) est posée.
"""
import argparse, collections, csv, hashlib, io, json, math, os, re, sys, time, unicodedata, urllib.parse
import requests

sys.stdout.reconfigure(encoding='utf8')
ICI = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(ICI))
D = os.path.join(ROOT, 'donnees', 'tele')
CACHE = os.path.join(ROOT, '.cache', 'tele')
os.makedirs(CACHE, exist_ok=True)
os.makedirs(D, exist_ok=True)
S = requests.Session()
S.headers['User-Agent'] = 'TvCardTool/1.0 (python-requests)'  # générique : aucune donnée personnelle
FR = 'https://fr.wikipedia.org/w/api.php'
WD = 'https://www.wikidata.org/w/api.php'
CO = 'https://commons.wikimedia.org/w/api.php'

EMISSIONS = [('Jeu télévisé français', 1), ('Émission de télévision produite en France', 0), ('Émission de télévision diffusée en France', 1),
             ('Émission de téléréalité', 1), ('Émission de télévision de divertissement', 0),
             ('Émission de télévision destinée à la jeunesse en France', 0), ("Émission de télévision d'information en France", 0),
             ('Émission de télévision sportive en France', 0)]
# catégorie, type de carte, émission (si la catégorie en désigne une)
PERSONNES = [('Animateur français de télévision', 'animateur', ''), ('Animatrice française de télévision', 'animateur', ''),
             ('Personnalité liée au jeu télévisé Fort Boyard', 'personnalité', 'Fort Boyard'), ('Participant à Koh-Lanta', 'candidat', 'Koh-Lanta'),
             ('Participant à Top Chef', 'candidat', 'Top Chef'), ('Membre du jury de Top Chef', 'juré', 'Top Chef'),
             ('Participant à Secret Story', 'candidat', 'Secret Story'), ('Participant à Loft Story (France)', 'candidat', 'Loft Story'),
             ('Participant aux Anges de la téléréalité', 'candidat', 'Les Anges'), ('Participant à Star Academy', 'candidat', 'Star Academy'),
             ('Présentateur de journaux télévisés en France', 'animateur', '')]
NON = re.compile(r'^(Liste |Saison |Palmarès|Audiences|Logo |Discographie|Modèle:|Portail:|Grille )|\bsaison \d|\(série|\(film|/', re.I)
CHAINES_FR = re.compile(r'\b(TF1|France ?[2345]|Antenne 2|FR3|M6|D8|C8|W9|TMC|NRJ ?12|La Cinq|Gulli|ORTF|RTF|Arte|TFX|NT1|TF6|France Télévisions|Direct 8|Paris Première|6ter|La Cinquième|Virgin 17|CStar|France)\b|Canal\+|Canal \+', re.I)

PAUSE_WIKI = 6.3
_last = {}


# ───────────────────────────── réseau : cache, rythme par site, respect des 429
def get(url, params=None, data=False):
    host = urllib.parse.urlparse(url).netloc
    path = os.path.join(CACHE, hashlib.sha1((url + json.dumps(params or {}, sort_keys=True)).encode()).hexdigest() + '.json')
    if not data and os.path.exists(path):
        return json.load(open(path, encoding='utf8'))
    wiki = not data and 'wiki' in host and host != 'query.wikidata.org'
    seau = 'wikimedia' if wiki else host  # une seule limite pour toutes les API de Wikimedia
    pause = PAUSE_WIKI if wiki else 2.0 if 'wiki' in host else 0.6
    for k in range(6):
        wait = _last.get(seau, 0) + pause - time.time()
        if wait > 0:
            time.sleep(wait)
        try:
            r = S.get(url, params=params, timeout=40)
        except requests.RequestException:
            time.sleep(5 * (k + 1))
            continue
        finally:
            _last[seau] = time.time()
        if r.status_code in (429, 503):
            ra = r.headers.get('retry-after', '')
            time.sleep(min(120, int(ra) if ra.isdigit() else 15 * (k + 1)) + 2)
            continue
        if r.status_code == 404:
            out = None
        elif r.status_code != 200:
            time.sleep(4)
            continue
        elif data:
            return r.content
        else:
            try:
                out = r.json()
            except ValueError:
                time.sleep(4)
                continue
            if isinstance(out, dict) and 'error' in out:  # une erreur d'API ne reste pas en cache
                e = out['error'] if isinstance(out['error'], dict) else {}
                if e.get('code') in ('maxlag', 'ratelimited'):
                    time.sleep(10)
                    continue
                print('   API :', host, str(e.get('info') or e.get('message') or out['error'])[:120])
                return None
        if not data:
            json.dump(out, open(path, 'w', encoding='utf8'), ensure_ascii=False)
        return out
    print('   ÉCHEC réseau', url[:100], flush=True)
    return None


def api(base, **p):
    """Toutes les pages d'une requête MediaWiki (suit « continue »)."""
    p = {**p, 'format': 'json', 'formatversion': 2}
    suite = {}
    while True:
        r = get(base, {**p, **suite})
        if not r:
            return
        yield r
        suite = r.get('continue')
        if not suite:
            return


def lots(L, n=50):
    for i in range(0, len(L), n):
        yield L[i:i + n]


def norm(s):
    s = unicodedata.normalize('NFKD', s.lower().replace('œ', 'oe')).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def slug(s):
    return norm(s).replace(' ', '-')


def nu(t):
    """« Fort Boyard (jeu télévisé) » -> « Fort Boyard »."""
    return re.sub(r'\s*\([^)]*\)$', '', t)


def save(f, o):
    json.dump(o, open(os.path.join(D, f), 'w', encoding='utf8'), ensure_ascii=False, indent=1)


def load(f, d=None):
    p = os.path.join(D, f)
    return json.load(open(p, encoding='utf8')) if os.path.exists(p) else d


# ───────────────────────────── infobox (texte source, pas le HTML : plus stable)
def infobox(w):
    m = re.search(r'\{\{\s*Infobox ([^|\n}<]+)', w or '', re.I)
    if not m:
        return '', {}
    i, depth, sq, part, parts = m.start(), 0, 0, '', []
    while i < len(w):
        two = w[i:i + 2]
        if two == '{{':
            depth += 1
            part += two if depth > 1 else ''
            i += 2
        elif two == '}}':
            depth -= 1
            i += 2
            if depth == 0:
                break
            part += two
        elif two in ('[[', ']]'):
            sq += 1 if two == '[[' else -1
            part += two
            i += 2
        elif w[i] == '|' and depth == 1 and sq <= 0:
            parts.append(part)
            part = ''
            i += 1
        else:
            part += w[i]
            i += 1
    parts.append(part)
    box = {}
    for x in parts[1:]:
        if '=' in x:
            k, v = x.split('=', 1)
            box[norm(k)] = v.strip()
    return norm(m.group(1)), box


def propre(v):
    v = re.sub(r'<!--.*?-->|<ref[^>]*/>|<ref.*?</ref>', '', v or '', flags=re.S)
    v = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', v)
    v = re.sub(r'\[https?://\S+ ([^\]]*)\]', r'\1', v)
    v = re.sub(r'\{\{\s*(?:date|unité|heure|lang)[^|}]*\|([^{}]*)\}\}', lambda m: m.group(1).replace('|', ' '), v, flags=re.I)
    v = re.sub(r'\{\{\s*(?:unbulleted list|plainlist|liste[^|}]*|nobr|incise)\|([^{}]*)\}\}', lambda m: m.group(1).replace('|', ', '), v, flags=re.I)
    v = re.sub(r'\{\{\s*drapeau[^{}]*\}\}', '', v, flags=re.I)
    v = re.sub(r'\{\{\s*([^|{}]*)[^{}]*\}\}', r'\1', v)
    v = re.sub(r'<br\s*/?>|\n\*?', ', ', v)
    v = re.sub(r"<[^>]+>|'{2,}|\[\d+\]", '', v).replace('&nbsp;', ' ')
    return re.sub(r'(\s*,\s*)+', ', ', re.sub(r'\s+', ' ', v)).strip(' ,;*')


CHAMPS = {'presentateur': ['presentation', 'presentateur', 'animateur', 'animation', 'ancien presentateur'],
          'chaine': ['chaine', 'diffuseur', 'diffusion', 'chaine de television'],
          'debut': ['premiere diffusion', 'date de creation', 'debut', 'creation'], 'fin': ['derniere diffusion', 'date de fin'],
          'genre': ['genre', 'type'], 'statut': ['statut'], 'societe': ['societe production', 'production']}


def champs(box):
    o = {}
    for k, al in CHAMPS.items():
        for a in al:
            if propre(box.get(a)):
                o[k] = propre(box[a])[:200]
                break
    for k in ('debut', 'fin'):
        a = re.search(r'\b(19[3-9]\d|20\d\d)\b', o.get(k, ''))
        o[k] = a.group(1) if a else ''
    return o


def fichier(v):
    m = re.search(r'(?:(?:Fichier|File|Image)\s*:)?\s*([^|\[\]{}<>\n:]+\.(?:png|jpe?g|svg|gif|webp))', v or '', re.I)
    return m.group(1).strip() if m else None


# ───────────────────────────── étape 1 : la liste
def membres(cat, prof, vu):
    if cat in vu:
        return []
    vu.add(cat)
    out = []
    for r in api(FR, action='query', list='categorymembers', cmtitle='Catégorie:' + cat, cmlimit=500, cmtype='page|subcat'):
        for m in r.get('query', {}).get('categorymembers', []):
            t = m['title']
            if m['ns'] == 14:
                sub = t.split(':', 1)[1]
                if prof > 0 and not re.search(r'ébauche|[Ss]érie|[Tt]éléfilm|Logo|[Ss]aison|Participant|LGBT|Adaptation|Film ', sub):
                    out += membres(sub, prof - 1, vu)
            elif m['ns'] == 0:
                out.append(t)
    return out


def textes(titres):
    """Introduction (infobox), Wikidata et description, 50 pages par appel."""
    P, W = {}, {}
    for k, b in enumerate(lots(titres)):
        for r in api(FR, action='query', titles='|'.join(b), redirects=1, prop='revisions|pageprops|description', rvprop='content', rvslots='main', rvsection=0):
            for p in r.get('query', {}).get('pages', []):
                if p.get('missing') or not p.get('title'):
                    continue
                q = P.setdefault(p['title'], {'titre': p['title']})
                pp = p.get('pageprops', {})
                q['q'] = pp.get('wikibase_item') or q.get('q')
                q['desc'] = p.get('description') or q.get('desc', '')
                if 'disambiguation' in pp:
                    q['homonymie'] = True
                if p.get('revisions'):
                    W[p['title']] = p['revisions'][0]['slots']['main'].get('content', '')
        if k % 5 == 4:
            print('   pages lues', len(P), '/', len(titres), flush=True)
    return P, W


def vues60(titres):
    V = collections.Counter()
    for k, b in enumerate(lots(titres)):
        vus = {}
        for r in api(FR, action='query', titles='|'.join(b), prop='pageviews', pvipdays=60):
            for p in r.get('query', {}).get('pages', []):
                if p.get('pageviews'):
                    vus[p['title']] = sum(v or 0 for v in p['pageviews'].values())
        V.update(vus)
        print('   vues', min((k + 1) * 50, len(titres)), '/', len(titres), flush=True)
    return V


def moyenne(titre):
    """Vues par mois depuis 2015 (une requête par page) : rattrape les vieilles émissions cultes."""
    fin = time.strftime('%Y%m01')
    u = 'https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/fr.wikipedia/all-access/user/' + urllib.parse.quote(titre.replace(' ', '_'), safe='') + f'/monthly/2015070100/{fin}00'
    L = [x['views'] for x in (get(u) or {}).get('items', []) if x['timestamp'][:6] < fin[:6]]
    return round(sum(L) / len(L)) if L else 0


def score(c):
    return math.sqrt((c['vues'] + 1) * (c['moyenne'] + 1)) if c.get('moyenne') else c['vues']


def liste(a):
    vu, em, pe = set(), [], {}
    for c, prof in EMISSIONS:
        L = membres(c, prof, vu)
        print(f'{len(L):5d}  {c}', flush=True)
        em += L
    # une catégorie d'émission (Koh-Lanta, Top Chef…) dit mieux qui c'est que « animateur »
    for c, typ, e in sorted(PERSONNES, key=lambda x: not x[2]):
        L = membres(c, 0, set())
        print(f'{len(L):5d}  {c}', flush=True)
        for t in L:
            pe.setdefault(t, (typ, e, c))
    manuel = []
    f = os.path.join(D, 'noms.txt')
    for l in open(f, encoding='utf8') if os.path.exists(f) else []:
        if l.strip() and not l.startswith('#'):
            manuel.append(([y.strip() for y in l.split(';')] + [''] * 5)[:6])
    em = [t for t in dict.fromkeys(em) if not NON.search(t) and t not in pe]
    P, W = textes(em + [t for t in pe if not NON.search(t)])
    cartes, rejet = [], collections.Counter()
    for t, p in P.items():
        if p.get('homonymie'):
            continue
        typ_box, box = infobox(W.get(t, ''))
        ch = champs(box)
        if t in pe:
            c = {'type': pe[t][0], 'source': pe[t][2], 'emission': pe[t][1]}
            ch = {}  # l'infobox d'une personne n'a pas de chaîne ni de dates d'émission
        else:
            # une fiction, un documentaire ou une émission étrangère ne sont pas des cartes du booster
            if not re.search(r'emission|jeu televise|telerealite|tele realite', typ_box):
                rejet[typ_box or '(sans infobox)'] += 1
                continue
            if not CHAINES_FR.search(ch.get('chaine', '') + ' ' + box.get('pays', '')):
                rejet['pas diffusée en France'] += 1
                continue
            c = {'type': 'émission', 'source': typ_box}
        img = next((fichier(box[k]) for k in ('image', 'logo', 'photo', 'image titre') if fichier(box.get(k))), None)
        cartes.append({**p, **ch, **c, 'nom': nu(t), 'image_infobox': img, 'id': 'tele-' + slug(nu(t))})
    print(len(cartes), 'pages gardées ; rejetées :', rejet.most_common(8), flush=True)
    V = vues60([c['titre'] for c in cartes])
    for c in cartes:
        c['vues'] = round(V[c['titre']] / 2)
    cartes = sorted((c for c in cartes if c['vues'] >= a.min), key=lambda c: -c['vues'])
    if a.historique:
        for i, c in enumerate(cartes, 1):
            c['moyenne'] = moyenne(c['titre'])
            if i % 20 == 0:
                print('   historique', i, '/', len(cartes), flush=True)
        cartes.sort(key=lambda c: -score(c))
    em_l = [c for c in cartes if c['type'] == 'émission'][:a.max]
    pe_l = [c for c in cartes if c['type'] != 'émission'][:a.max]
    pres = collections.defaultdict(list)  # qui présente quoi
    for c in em_l:
        for n in re.split(r',| et ', re.sub(r'\([^)]*\)', '', c.get('presentateur', ''))):
            pres[norm(n)].append(c['nom'])
    for c in pe_l:
        c['emission'] = c['emission'] or ', '.join(dict.fromkeys(pres.get(norm(c['nom']), [])))[:150]
    cartes = em_l + pe_l
    deja = {norm(c['nom']) for c in cartes}
    demandes = {norm(x[0]): x[3] for x in manuel if x[3]}
    for n, e, t, d, al, pg in manuel:
        if norm(n) not in deja:
            deja.add(norm(n))
            cartes.append({'nom': n, 'titre': '', 'id': 'tele-' + slug(n), 'type': t or 'à la main', 'emission': e, 'source': 'noms.txt', 'vues': 0, 'alias': al, 'page': pg})
    meme = collections.Counter(norm(c['nom']) for c in cartes)
    vus = collections.Counter()
    for c in cartes:
        if meme[norm(c['nom'])] > 1 and c['titre'] and '(' in c['titre']:
            c['nom'] = c['titre']  # « Journal de 20 heures (TF1) » / « (France 2) »
        c['remarque'] = demandes.get(norm(c['nom']), '')
        vus[c['id']] += 1
        if vus[c['id']] > 1:
            c['id'] += f'-{vus[c["id"]]}'
    save('liste.json', cartes)
    print(len(cartes), 'cartes :', dict(collections.Counter(c['type'] for c in cartes)), '-> donnees/tele/liste.json')


# ───────────────────────────── étape 2 : les images
SKIP = re.compile(r'^(File:|Fichier:|Image:)?(defaut|défaut|default)[ .]|image manquante|no.?image|flag of|drapeau|blason|icon|pencil|disambig|wp-orange|info simple|commons-logo|medal|arrow|loudspeaker|signature|audience|crystal|nuvola|lock-|\.(ogg|oga|webm|pdf|ogv|tiff?)$', re.I)


def infos(base, refs):
    """Adresse et taille réelles de fichiers MediaWiki, par paquets de 50 : {nom normalisé: image}. Un SVG sort en PNG."""
    out = {}
    noms = sorted({cle(n) for n in refs if n and not SKIP.search(n)})
    for k, b in enumerate(lots(noms)):
        r = get(base, {'action': 'query', 'titles': '|'.join('File:' + n for n in b), 'prop': 'imageinfo', 'iiprop': 'url|size|mime', 'iiurlwidth': 960, 'format': 'json', 'formatversion': 2})
        for p in (r or {}).get('query', {}).get('pages', []):
            ii = (p.get('imageinfo') or [None])[0]
            if not ii or not ii.get('mime', '').startswith('image/'):
                continue
            svg = 'svg' in ii['mime']
            w, h = ii['width'], ii['height']
            if svg or w > 960:
                w, h, u = 960, round(960 * h / max(1, w)), ii.get('thumburl') or ii['url']
            else:
                u = ii['url']
            n = cle(p['title'])
            out[n] = {'url': u.split('?')[0], 'w': w, 'h': h, 'titre': n, 'logo': svg or 'logo' in n.lower()}
        print('   fichiers', urllib.parse.urlparse(base).netloc, min((k + 1) * 50, len(noms)), '/', len(noms), flush=True)
    return out


def cle(n):
    n = re.sub(r'^(File|Fichier|Image|Archivo|Datei|Ficheiro|Bestand)\s*:', '', n, flags=re.I).replace('_', ' ').strip()
    return n[:1].upper() + n[1:]


def pages(base, titres, **p):
    """Pages demandées, par paquets, sous leur titre de départ (normalisation et redirections suivies)."""
    P, al = {}, {}
    for b in lots(sorted(set(titres))):
        for r in api(base, action='query', titles='|'.join(b), redirects=1, **p):
            q = r.get('query', {})
            al.update({x['from']: x['to'] for x in q.get('normalized', []) + q.get('redirects', [])})
            for x in q.get('pages', []):
                d = P.setdefault(x['title'], {})
                d['images'] = d.get('images', []) + x.get('images', [])
                d.update({k: v for k, v in x.items() if k != 'images'})
    out = {}
    for t in titres:
        u = t
        for _ in range(4):
            u = al.get(u, u)
        out[t] = P.get(u, {})
    return out


def entites(qs):
    E = {}
    for b in lots(sorted(set(qs))):
        r = get(WD, {'action': 'wbgetentities', 'ids': '|'.join(b), 'props': 'claims|sitelinks', 'format': 'json'})
        E.update((r or {}).get('entities', {}))
    return E


def val(e, p):
    return [x['mainsnak']['datavalue']['value'] for x in e.get('claims', {}).get(p, []) if x['mainsnak'].get('datavalue')]


def jetons(c):
    return [t for t in norm(c['nom']).split() if len(t) > 2 and t not in ('des', 'les', 'une', 'aux', 'the')] or norm(c['nom']).split()


def contient(titre, c):
    mots = norm(titre).split()
    if c['source'] == 'noms.txt' and len(norm(c['nom']).split()) == 1:  # un prénom seul : mot entier, et l'émission citée
        em = [m for m in norm(c.get('emission', '')).split() if len(m) > 3]
        return norm(c['nom']) in mots and all(m in mots for m in em)
    return all(j in ''.join(mots) for j in jetons(c))


def tvmaze(c, e):
    if c['type'] == 'émission':
        tid = (val(e, 'P8600') or [None])[0]
        if not tid:
            for x in get('https://api.tvmaze.com/search/shows', {'q': c['nom']}) or []:
                s = x['show']
                pays = ((s.get('network') or s.get('webChannel') or {}).get('country') or {}).get('code')
                if norm(s['name']) == norm(c['nom']) and pays == 'FR':
                    tid = s['id']
                    break
        L = (get(f'https://api.tvmaze.com/shows/{tid}/images') or []) if tid else []
        return [{'url': o['url'], 'w': o.get('width') or 0, 'h': o.get('height') or 0, 'src': 'tvmaze ' + (x['type'] or ''), 'sur': True, 'titre': x['type'] or ''}
                for x in L[:6] for o in [x.get('resolutions', {}).get('original')] if o]
    if ' ' not in norm(c['nom']):
        return []
    for x in get('https://api.tvmaze.com/search/people', {'q': c['nom']}) or []:
        p = x['person']
        if norm(p['name']) == norm(c['nom']) and p.get('image') and (p.get('country') or {}).get('code') in ('FR', None):
            return [{'url': p['image']['original'], 'w': 0, 'h': 0, 'src': 'tvmaze personne', 'sur': False, 'titre': p['name']}]
    return []


def tmdb(c, e):
    k = os.environ.get('TMDB_KEY')
    show = c['type'] == 'émission'
    tid = (val(e, 'P4983' if show else 'P4985') or [None])[0]
    if not k or not tid:
        return []
    r = get(f'https://api.themoviedb.org/3/{"tv" if show else "person"}/{tid}/images', {'api_key': k, **({'include_image_language': 'fr,null'} if show else {})}) or {}
    return [{'url': 'https://image.tmdb.org/t/p/w1280' + x['file_path'] if t == 'backdrops' else 'https://image.tmdb.org/t/p/w780' + x['file_path'] if t == 'posters' else 'https://image.tmdb.org/t/p/h632' + x['file_path'],
             'w': x['width'], 'h': x['height'], 'src': 'tmdb ' + t, 'sur': True, 'titre': t} for t in ('posters', 'backdrops', 'profiles') for x in r.get(t, [])[:3]]


def dailymotion(c):
    q = c['nom'] + (' ' + c['emission'].split(',')[0] if c.get('emission') and c['type'] not in ('émission', 'animateur') else '')
    r = get('https://api.dailymotion.com/videos', {'search': q, 'fields': 'id,title,verified,thumbnail_1080_url,owner.screenname', 'limit': 25})
    L = [v for v in (r or {}).get('list', []) if contient(v['title'], c) and v.get('thumbnail_1080_url')]
    return [{'url': v['thumbnail_1080_url'], 'w': 0, 'h': 0, 'src': 'dailymotion ' + (v.get('owner.screenname') or ''), 'sur': False, 'titre': v['title'][:90]}
            for v in sorted(L, key=lambda v: not v.get('verified'))[:8]]


def openverse(c):
    if ' ' not in norm(c['nom']) or c['source'] == 'noms.txt':  # trop d'homonymes sur les noms ajoutés à la main
        return []
    r = get('https://api.openverse.org/v1/images/', {'q': '"' + c['nom'] + '"', 'page_size': 20}) or {}
    return [{'url': x['url'], 'w': x.get('width') or 0, 'h': x.get('height') or 0, 'src': 'openverse ' + (x.get('source') or ''), 'sur': False, 'titre': (x.get('title') or '')[:90]}
            for x in r.get('results', []) if x.get('source') != 'wikimedia' and contient(x.get('title') or '', c)][:5]


def deezer(c):
    if not re.search(r'Star Academy|Nouvelle Star|The Voice|Popstars', c.get('emission', '')) or ' ' not in norm(c['nom']):
        return []
    r = get('https://api.deezer.com/search/artist', {'q': c['nom']}) or {}
    return [{'url': x['picture_xl'], 'w': 1000, 'h': 1000, 'src': 'deezer', 'sur': True, 'titre': x['name']} for x in r.get('data', [])
            if norm(x['name']) == norm(c['nom']) and '/artist//' not in x['picture_xl']][:1]


def mesure(x):
    """Taille réelle d'une image dont l'API ne dit rien (vignettes vidéo) + empreinte, pour écarter vides et doublons."""
    from PIL import Image, ImageStat
    f = os.path.join(CACHE, 'm-' + hashlib.sha1(x['url'].encode()).hexdigest() + '.json')
    if os.path.exists(f):
        m = json.load(open(f))
    else:
        try:
            im = Image.open(io.BytesIO(get(x['url'], data=True))).convert('RGB')
            g = list(im.convert('L').resize((8, 8)).getdata())
            m = [*im.size, ImageStat.Stat(im.convert('L')).stddev[0], ''.join('1' if v > sum(g) / 64 else '0' for v in g)]
        except Exception:
            m = [0, 0, 0, '']
        json.dump(m, open(f, 'w'))
    return m


def mesurees(L):
    out, vues = [], []
    for x in L:
        if x['w']:
            out.append(x)
            continue
        w, h, ecart, emp = mesure(x)
        if min(w, h) < 250 or ecart < 12 or any(sum(p != q for p, q in zip(emp, v)) <= 4 for v in vues):
            continue
        vues.append(emp)
        out.append({**x, 'w': w, 'h': h})
    return out


def note(x, c):
    """Classement : sûre d'abord, puis assez grande, puis en hauteur (format carte) ; le logo seul passe après."""
    cote = min(x['w'], x['h']) if x['w'] else 400
    n = (100 if x['sur'] else 0) + min(cote, 900) / 15
    if x['w'] and x['h'] >= x['w']:
        n += 25
    if x['w'] and x['w'] > 2.2 * x['h']:
        n -= 45
    if x.get('logo'):
        n += 80 if c['type'] == 'chaîne' else -30 if c['type'] == 'émission' else -120
    if cote < 300:
        n -= 60
    # l'image mise en avant est le bon sujet ; une image de catégorie ou d'article peut être un groupe ou un décor
    if c['source'] == 'noms.txt' and not x['sur'] and c['type'] != 'émission':  # le titre qui cite aussi l'émission passe devant
        em = [m for m in norm(c.get('emission', '')).split() if len(m) > 3]
        n += 60 if em and all(m in norm(x['titre']).split() for m in em) else -60 if em else 0
    if x['src'] in ('wikidata', 'wikipédia infobox', 'wikipédia page', 'deezer') or x['src'].startswith(('tvmaze poster', 'tmdb posters')):
        n += 50
    return n


def images(a):
    cartes = load('liste.json') or sys.exit('lancer « liste » d’abord')
    R = load('candidats.json', {})
    bonne = lambda c: any(x['sur'] and (not x.get('logo') or c['type'] in ('émission', 'chaîne')) and min(x['w'], x['h']) >= 350 for x in R[c['id']])
    todo = [c for c in cartes if a.refaire or c['id'] not in R or a.faibles and not bonne(c)]
    # les noms ajoutés à la main passent en tête : ils ne doivent pas attendre la fin d'un essai court
    todo.sort(key=lambda c: c['source'] != 'noms.txt')
    todo = todo[:a.n] if a.n else todo
    # noms.txt : la page Wikipédia du même nom exact, si elle parle bien de télé. Une redirection vers l'émission
    # donnerait l'image de l'émission : seulement si le titre est le nom.
    sans = [c for c in todo if not c['titre']]
    P = pages(FR, [c.get('page') or c['nom'] for c in sans], prop='pageprops|description') if sans else {}
    for c in sans:
        p = P[c.get('page') or c['nom']]
        # page donnée dans noms.txt = voulue ; sinon même titre, et une description qui va avec le type
        sujet = r't[ée]l[ée]|animat|candidat|acteur|actrice|com[ée]dien|cuisini|chef|chanteu|danseu|humorist|journalist|mannequin|musicien|chor[ée]graph|producteur'
        if p.get('pageid') and 'disambiguation' not in p.get('pageprops', {}) and (c.get('page') or norm(nu(p['title'])) == norm(c['nom']) and re.search(sujet if ' ' in norm(c['nom']) else r't[ée]l[ée]', p.get('description') or '', re.I)):
            c['titre'], c['q'] = p['title'], p.get('pageprops', {}).get('wikibase_item')
    refs = collections.defaultdict(list)  # id -> [(wiki, fichier, source, sûre)]
    E = entites([c['q'] for c in todo if c.get('q')])
    ent = lambda c: E.get(c.get('q'), {})
    avec = [c for c in todo if c['titre']]
    print('   entités', len(E), flush=True)
    # 1. images mises en avant, puis fichiers de l'article qui citent le nom (émissions : logos successifs, plateau…)
    P = pages(FR, [c['titre'] for c in avec], prop='pageimages', piprop='name', pilicense='any', pilimit=50)
    A = pages(FR, [c['titre'] for c in avec if c['type'] == 'émission'], prop='images', imlimit=500)
    for c in todo:
        L = refs[c['id']]
        if c.get('image_infobox'):
            L.append((FR, c['image_infobox'], 'wikipédia infobox', True))
        L += [(CO, v, 'wikidata', True) for p in ('P18', 'P154') for v in val(ent(c), p)]
        if c['titre']:
            if P[c['titre']].get('pageimage'):
                L.append((FR, P[c['titre']]['pageimage'], 'wikipédia page', True))
            L += [(FR, i['title'], 'wikipédia article', True) for i in A.get(c['titre'], {}).get('images', []) if contient(i['title'], c)][:10]
    # 2. les autres Wikipédia (logos et affiches), seulement pour les cartes encore pauvres
    for lang in ('en', 'de', 'es', 'pt', 'it', 'nl'):
        T = {c['id']: ent(c)['sitelinks'][lang + 'wiki']['title'] for c in avec if len({cle(x[1]) for x in refs[c['id']]}) < 2 and ent(c).get('sitelinks', {}).get(lang + 'wiki')}
        if T:
            b = f'https://{lang}.wikipedia.org/w/api.php'
            P = pages(b, list(T.values()), prop='pageimages', piprop='name', pilicense='any', pilimit=50)
            for i, t in T.items():
                if P[t].get('pageimage'):
                    refs[i].append((b, P[t]['pageimage'], 'wikipédia ' + lang, True))
    print('   articles lus', flush=True)
    # 3. catégorie ou recherche Commons : une requête par carte, donc seulement s'il manque une vraie photo
    photo = lambda n: not SKIP.search(n) and not re.search(r'logo|\.svg$', n, re.I)
    for i, c in enumerate(todo, 1):
        L = refs[c['id']]
        if not any(photo(x[1]) for x in L):
            cat = (val(ent(c), 'P373') or [None])[0]
            if cat:
                p = {'list': 'categorymembers', 'cmtitle': 'Category:' + cat, 'cmtype': 'file', 'cmlimit': 12, 'cmsort': 'timestamp', 'cmdir': 'desc'}
            else:
                ctx = '' if c['titre'] else ' ' + c.get('emission', '').split(',')[0]
                p = {'list': 'search', 'srsearch': '"' + c['nom'] + '"' + ctx, 'srnamespace': 6, 'srlimit': 12}
            r = get(CO, {'action': 'query', **p, 'format': 'json', 'formatversion': 2})
            for m in (r or {}).get('query', {}).get('categorymembers' if cat else 'search', []):
                if (cat and c['type'] != 'chaîne') or contient(m['title'], c) and (c['type'] != 'chaîne' or 'logo' in m['title'].lower()):
                    L.append((CO, m['title'], 'commons catégorie' if cat else 'commons recherche', bool(cat)))
            if i % 10 == 0:
                print('   commons', i, '/', len(todo), flush=True)
    # 4. tailles réelles, par paquets et par wiki
    I = {b: infos(b, [x[1] for L in refs.values() for x in L if x[0] == b]) for b in {x[0] for L in refs.values() for x in L}}
    # 5. TVmaze, TMDB, Dailymotion (autres sites : pas la limite de Wikimedia)
    for i, c in enumerate(todo, 1):
        L = [{**I[b][cle(n)], 'src': src, 'sur': sur} for b, n, src, sur in refs[c['id']] if cle(n) in I[b]]
        L += tvmaze(c, ent(c)) + tmdb(c, ent(c))
        if a.video or len([x for x in L if not x.get('logo') and (not x['w'] or min(x['w'], x['h']) >= 300)]) < 2:
            L += deezer(c) + (openverse(c) + dailymotion(c) if c['type'] != 'chaîne' else [])
            if c.get('alias'):  # nom d'usage à l'écran : le titre doit aussi citer l'émission (règle du prénom seul)
                L += dailymotion({**c, 'nom': c['alias']})
        if c.get('page') and c['type'] == 'personnage' and norm(nu(c['titre'])) != norm(c['nom']):
            L = [{**x, 'sur': False} for x in L]  # page de l'émission : son logo n'est pas le personnage
        L = mesurees(L)
        vus, out = set(), []
        for x in sorted(L, key=lambda x: -note(x, c)):
            k = norm(x['titre']) if 'wik' in x['src'] or 'commons' in x['src'] else x['url']
            if k in vus or (x['w'] and min(x['w'], x['h']) < 120):
                continue
            vus.add(k)
            out.append({**x, 'note': round(note(x, c))})
        R[c['id']] = out[:12]
        if i % 25 == 0 or i == len(todo):
            save('candidats.json', R)
            print(f'   {i}/{len(todo)}  {c["nom"]} : {len(out)}', flush=True)
    faites = [c for c in cartes if c['id'] in R]
    sur = sum(any(x['sur'] for x in R[c['id']]) for c in faites)
    ph = sum(any(x['sur'] and not x.get('logo') for x in R[c['id']]) for c in faites)
    rien = [c['nom'] for c in faites if not R[c['id']]]
    print(f'{len(faites)} cartes : {sur} avec une image sûre (dont {ph} autre qu’un logo), {len(rien)} sans rien :', ', '.join(rien[:60]))


# ───────────────────────────── étape 3 : Excel, CSV, page de choix
def etoiles(cartes):
    """Proposition seulement (c'est Hugo qui décide) : etoiles.txt, sinon 2."""
    T, notes = {}, load('notes.json', {})  # notes.json : étoiles de Hugo (X = non, - = supprimée faute d'image), elles priment
    f = os.path.join(D, 'etoiles.txt')
    for l in open(f, encoding='utf8') if os.path.exists(f) else []:
        m = re.match(r'([1-6X=]) ([EP]): (.*)', l)
        for n in m.group(3).split(';') if m else []:
            k = (m.group(2), norm(n))
            if k in T:
                print('   etoiles.txt, en double :', n.strip())
            T[k] = m.group(1)
    vues = set()
    for c in cartes:
        g = 'E' if c['type'] == 'émission' else 'P'
        k = next((k for k in ((g, norm(c['nom'])), (g, norm(nu(c['nom'])))) if k in T), None)
        vues.add(k)
        e = T.get(k) or '2'
        c['etoiles'] = notes.get(c['id']) or (e if e in 'X=' else int(e))
    print('   etoiles.txt, absentes de la liste :', sorted(n for k, n in set(T) - vues))


def qualite(c, im):
    """0 = aucune image sûre, 1 = sûre mais petite ou simple logo, 2 = bonne"""
    if not any(x['sur'] for x in im):
        return 0
    return 2 if any(x['sur'] and min(x['w'], x['h']) >= 350 and (not x.get('logo') or c['type'] in ('émission', 'chaîne')) for x in im) else 1


def sortie(a):
    import openpyxl
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.formatting.rule import CellIsRule
    from openpyxl.worksheet.datavalidation import DataValidation
    cartes = load('liste.json') or sys.exit('lancer « liste » d’abord')
    R = load('candidats.json', {})
    votes = load('votes.json', {})
    jeu = collections.defaultdict(list)
    for l in open(a.catalogue, encoding='utf8') if a.catalogue else []:
        x = l.rstrip('\n').split('\t')
        if len(x) > 6:
            jeu[norm(x[5])].append(f'{x[5]} ({x[3]}, {x[6]})')
    etoiles(cartes)
    rang = lambda c: 7 - c['etoiles'] if isinstance(c['etoiles'], int) else 8
    cartes = [c for c in cartes if c['etoiles'] != '-']
    cartes.sort(key=lambda c: (c['type'] != 'émission', rang(c), -score(c)))
    H = ['Étoiles', 'Carte', 'Type', 'Émission', 'Remarque', 'Images', 'Chaîne', 'Présentation', 'Début', 'Fin', 'Vues par mois', 'ID', 'Page']
    rows, deja = [], []
    for c in cartes:
        im = R.get(c['id'])
        etat = 'pas cherchée' if im is None else 'aucune' if not im else f'{sum(x["sur"] for x in im)} sûres / {len(im)}'
        v = votes.get(nu(c['nom']), 0) if c['type'] == 'émission' else 0
        j = jeu.get(norm(c['nom']), [])
        rem = [f'sondage : {v} voix' if v else '', c.get('remarque', '')]
        if c['etoiles'] == '=':
            deja.append([c['nom'], c['type'], c.get('emission', ''), '; '.join(j[:2]) or 'prévu dans un lot des oublis (5 ou 7)', '; '.join(x for x in rem if x)])
            continue
        rem.append('image sans doute à coller à la main' if im is not None and c['source'] == 'noms.txt' and not any(x['sur'] for x in im) else '')
        rem.append('même nom en jeu, autre sujet : ' + '; '.join(j[:2]) if j else '')
        rows.append([c['etoiles'], c['nom'], c['type'], c.get('emission', ''), '; '.join(x for x in rem if x), etat, c.get('chaine', ''), c.get('presentateur', ''), c.get('debut', ''), c.get('fin', ''),
                     c['vues'], c['id'], 'https://fr.wikipedia.org/wiki/' + urllib.parse.quote(c['titre'].replace(' ', '_')) if c['titre'] else ''])
    # un texte qui commence par = + - @ ne doit pas devenir une formule
    rows = [["'" + v if isinstance(v, str) and v[:1] in ('=', '+', '-', '@') else v for v in r] for r in rows]
    with open(os.path.join(D, 'tele.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        csv.writer(f, delimiter=';').writerows([H] + rows)
    x, n = os.path.join(D, 'tele.xlsx'), len(rows) + 1
    if os.path.exists(x) and not a.ecraser:
        print('tele.xlsx existe déjà (peut-être noté par Hugo) : gardé. --ecraser pour le refaire.')
    else:
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = 'Télé'
        for r in [H] + rows:
            ws.append(r)
        for l, w in zip('ABCDEFGHIJKLM', (8, 34, 13, 26, 48, 15, 24, 32, 7, 7, 11, 28, 40)):
            ws.column_dimensions[l].width = w
        for (cell,) in ws.iter_rows(min_row=2, max_col=1):
            cell.font, cell.alignment = Font(bold=True), Alignment(horizontal='center')
        dv = DataValidation(type='list', formula1='"6,5,4,3,2,1,X"', allow_blank=True)
        ws.add_data_validation(dv)
        dv.add(f'A2:A{n + 80}')
        for k, v in {1: 'D9D9D9', 2: 'C6E0B4', 3: 'BDD7EE', 4: 'D9C3F0', 5: 'FFE699', 6: 'F8B4B4'}.items():
            ws.conditional_formatting.add(f'A2:A{n + 80}', CellIsRule(operator='equal', formula=[str(k)], fill=PatternFill('solid', bgColor=v)))
        ws.freeze_panes, ws.auto_filter.ref = 'C2', f'A1:M{n}'
        dj = wb.create_sheet('Déjà en jeu')
        for r in [['Carte', 'Type', 'Émission', 'Carte en jeu', 'Remarque']] + deja:
            dj.append(r)
        for l, w in zip('ABCDE', (28, 13, 26, 50, 50)):
            dj.column_dimensions[l].width = w
        k = wb.create_sheet('Compteur')
        k.append(['Étoiles', 'Émissions', 'Autres', 'Total'])
        for i, e in enumerate((6, 5, 4, 3, 2, 1, 'X'), 2):
            q = f'"{e}"' if e == 'X' else e
            k.append([e, f"=COUNTIFS('Télé'!A$2:A${n + 80},{q},'Télé'!C$2:C${n + 80},\"émission\")", f'=D{i}-B{i}', f"=COUNTIF('Télé'!A$2:A${n + 80},{q})"])
        for f in wb:
            for cell in f[1]:
                cell.font, cell.fill = Font(bold=True, color='FFFFFF'), PatternFill('solid', fgColor='44405A')
        wb.save(x)
    page = [{'i': c['id'], 'n': c['nom'], 't': c['type'], 'e': c.get('emission') or c.get('chaine', ''), 's': c['etoiles'], 'd': False, 'q': qualite(c, R[c['id']]),
             'c': [{k: y[k] for k in ('url', 'w', 'h', 'src', 'sur', 'titre')} for y in R[c['id']]]} for c in cartes if c['id'] in R and c['etoiles'] not in ('=', 'X')]
    modele = open(os.path.join(ICI, 'choisir.html'), encoding='utf8').read()
    open(os.path.join(D, 'CHOISIR.html'), 'w', encoding='utf8').write(modele.replace('/*DONNEES*/[]', json.dumps(page, ensure_ascii=False).replace('<', '\\u003c')))
    for g in (True, False):
        print('émissions' if g else 'autres', dict(sorted(collections.Counter(str(r[0]) for r in rows if (r[2] == 'émission') == g).items())))
    print(len(rows), 'lignes ;', len(deja), 'déjà en jeu ; page de choix :', len(page))


# ───────────────────────────── étape 4 : télécharger seulement ce qui est choisi
def telecharge(a):
    from PIL import Image
    R, choix = load('candidats.json', {}), load('choix.json', {})
    # sans choix de Hugo : la meilleure image sûre (choix-auto.json ; une ligne corrigée à la main y est gardée)
    auto, notes = load('choix-auto.json', {}), load('notes.json', {})
    for i, e in notes.items():
        if e not in ('X', '-') and i not in choix and i not in auto and R.get(i):
            auto[i] = next((x['url'] for x in R[i] if x['sur']), R[i][0]['url'])
    auto = {i: u for i, u in auto.items() if i not in choix and notes.get(i) not in ('X', '-', None)}
    save('choix-auto.json', auto)
    choix = {**auto, **choix}
    if not choix:
        sys.exit('pas de choix.json : ouvrir donnees/tele/CHOISIR.html, choisir, enregistrer')
    I = os.path.join(D, 'images')
    os.makedirs(I, exist_ok=True)
    ok, petites, rate = 0, [], []
    for i, u in choix.items():
        if u not in {x['url'] for x in R.get(i, [])}:  # « X », image collée, ou adresse que « images » n'a pas trouvée
            continue
        p, src = os.path.join(I, i + '.png'), os.path.join(I, i + '.source.txt')
        if not (os.path.exists(p) and os.path.exists(src) and open(src, encoding='utf8').read() == u):
            b = get(u, data=True)
            try:
                im = Image.open(io.BytesIO(b)).convert('RGBA')
            except Exception as ex:
                rate.append((i, str(ex)[:60]))
                continue
            im.save(p)
            open(src, 'w', encoding='utf8').write(u)
            if min(im.size) < 350:
                petites.append((i, im.size))
            print('  ', i, im.size, flush=True)
        ok += 1
    print(ok, 'images ; trop petites :', petites, '; ratées :', rate)


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('etape', choices=['liste', 'images', 'sortie', 'telecharge'])
    ap.add_argument('--min', type=int, default=500, help='liste : vues Wikipédia par mois minimum')
    ap.add_argument('--historique', action='store_true', help='liste : ajoute la moyenne depuis 2015 (une requête par carte, ≈ 10 par minute)')
    ap.add_argument('--max', type=int, default=400, help='liste : nombre max d’émissions, et autant de personnes')
    ap.add_argument('--n', type=int, default=0, help='images : nombre de cartes à traiter, 0 = toutes')
    ap.add_argument('--video', action='store_true', help='images : toujours ajouter les vignettes Dailymotion')
    ap.add_argument('--faibles', action='store_true', help='images : reprend les cartes sans vraie bonne image')
    ap.add_argument('--refaire', action='store_true', help='images : reprend les cartes déjà traitées')
    ap.add_argument('--catalogue', help='sortie : all.tsv de dump-tsv.mts, signale les cartes déjà en jeu')
    ap.add_argument('--ecraser', action='store_true', help='sortie : remplace tele.xlsx')
    a = ap.parse_args()
    globals()[a.etape](a)
