# Cherche la page Wikipedia de chaque artiste (verifie : musique) et son image Commons
import requests, json, sys, time, re, openpyxl
S = sys.argv[1]
H = {'User-Agent': 'image-lookup/1.0 (generic client)'}
rows = [(r[1], int(r[0]), r[2], r[3]) for r in openpyxl.load_workbook('C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-1-musique-notes-hugo.xlsx', data_only=True).worksheets[0].iter_rows(min_row=2, values_only=True) if r[1]]
FR = {'GIMS': 'Gims', 'SDM': 'SDM (rappeur)', 'Hamza': 'Hamza (rappeur)', 'Josman': 'Josman', 'Lorenzo': 'Lorenzo (rappeur)', 'Théodora': 'Theodora (chanteuse)', 'Favé': 'Favé (rappeur)', 'L2B': 'L2B (groupe)', 'Triangle des Bermudes': 'Triangle des Bermudes (groupe)', 'Amir': 'Amir (chanteur)', 'Tal': 'Tal (chanteuse)', 'Zaho': 'Zaho', 'Pierre Garnier': 'Pierre Garnier (chanteur)', 'Santa': 'Santa (chanteuse)', 'Helena': 'Helena (chanteuse)', 'Hoshi': 'Hoshi (chanteuse)', 'Corneille': 'Corneille (chanteur)', 'Khaled': 'Khaled (chanteur)', 'Les Enfoirés': 'Les Enfoirés', 'Saez': 'Damien Saez', 'Trust': 'Trust (groupe)', 'Luke': 'Luke (groupe)', 'Ziak': 'Ziak', '1PLIKÉ140': '1pliké140', 'La Rvfleuze': 'La Rvfleuze', 'Martin Circus': 'Martin Circus', 'Mano Negra': 'Mano Negra', 'Wejdene': 'Wejdene', 'Yamê': 'Yamê (chanteur)', 'Laurent Garnier': 'Laurent Garnier', 'Slimane': 'Slimane (chanteur)', 'Vitaa': 'Vitaa', 'Louane': 'Louane', 'Licence IV': 'Licence IV', 'K-Maro': 'K-Maro', '2Be3': '2Be3', 'Mickey 3D': 'Mickey 3D', 'Sinsemilia': 'Sinsemilia (groupe)'}
EN = {'Sting': 'Sting (musician)', 'Prince': 'Prince (musician)', 'P!nk': 'Pink (singer)', 'Usher': 'Usher (musician)', 'Adele': 'Adele', 'Muse': 'Muse (band)', 'Oasis': 'Oasis (band)', 'Scorpions': 'Scorpions (band)', 'Avicii': 'Avicii', 'Mika': 'Mika (singer)', 'Hozier': 'Hozier', 'Nelly': 'Nelly', 'Coolio': 'Coolio', 'Blur': 'Blur (band)', 'Genesis': 'Genesis (band)', 'Poison': 'Poison (band)', 'Madness': 'Madness (band)', 'Yes': 'Yes (band)', 'Travis': 'Travis (band)', 'Incubus': 'Incubus (band)', 'Wings': 'Paul McCartney and Wings', 'Santana': 'Santana (band)', 'Sade': 'Sade (band)', 'Cascada': 'Cascada', 'Ashanti': 'Ashanti (singer)', 'Lizzo': 'Lizzo', 'Ado': 'Ado (singer)', 'aespa': 'Aespa', 'IVE': 'Ive (group)', 'EXO': 'Exo (group)', 'Jimin': 'Jimin', 'Jungkook': 'Jungkook', 'V (BTS)': 'V (singer)', 'Jennie': 'Jennie (singer)', 'Lisa (Blackpink)': 'Lisa (rapper)', 'Rosé': 'Rosé (singer)', 'Maná': 'Maná', 'Moby': 'Moby', 'Kygo': 'Kygo', 'Zedd': 'Zedd', 'Marshmello': 'Marshmello', 'Alan Walker': 'Alan Walker (music producer)', 'The Who': 'The Who', 'The Police': 'The Police', 'The Cure': 'The Cure', 'The Jam': 'The Jam', 'John Williams': 'John Williams', 'John Barry': 'John Barry (composer)', 'Robert Johnson': 'Robert Johnson', 'George Benson': 'George Benson', 'Frank Ocean': 'Frank Ocean', 'Wham!': 'Wham!', 'The Platters': 'The Platters', 'Jean-Sébastien Bach': 'Johann Sebastian Bach', 'Frédéric Chopin': 'Frédéric Chopin', 'Oum Kalthoum': 'Umm Kulthum', 'DMX': 'DMX', 'Eurythmics': 'Eurythmics', 'Tate McRae': 'Tate McRae', 'Dave': 'Dave (rapper)', 'SZA': 'SZA', 'Jamiroquai': 'Jamiroquai', 'Madness ': '', 'NewJeans': 'NewJeans', 'YOASOBI': 'Yoasobi', 'Hatsune Miku': 'Hatsune Miku', 'Take That': 'Take That', 'Lionel Richie': 'Lionel Richie', 'Fat Joe': 'Fat Joe', 'Mobb Deep': 'Mobb Deep', 'Bonnie Tyler': 'Bonnie Tyler', 'Duran Duran': 'Duran Duran', 'Tiësto': 'Tiësto', 'Björk': 'Björk', 'Rosalía': 'Rosalía', 'Central Cee': 'Central Cee', 'Ice Cube': 'Ice Cube', 'Alice Cooper': 'Alice Cooper', 'Mike Oldfield': 'Mike Oldfield', 'Christina Perri': 'Christina Perri', 'Jessie J': 'Jessie J', 'Tyler, the Creator': 'Tyler, the Creator', 'Young Thug': 'Young Thug', 'Cream': 'Cream (band)', 'Ludwig van Beethoven': 'Ludwig van Beethoven', 'Antonio Vivaldi': 'Antonio Vivaldi', 'Gorillaz': 'Gorillaz', 'New Order': 'New Order (band)', 'Public Enemy': 'Public Enemy (group)', 'INXS': 'INXS'}
def api(lang, titles):
    out = {}
    for i in range(0, len(titles), 40):
        b = titles[i:i + 40]
        for k in range(4):
            r = requests.post(f'https://{lang}.wikipedia.org/w/api.php', headers=H, data={'action': 'query', 'titles': '|'.join(b), 'redirects': 1, 'prop': 'pageimages|description|pageprops', 'piprop': 'original|name', 'pilicense': 'any', 'pilimit': 50, 'format': 'json', 'formatversion': 2}, timeout=40)
            if r.status_code == 200: break
            time.sleep(5 * (k + 1))
        q = r.json()['query']; al = {}
        for x in q.get('normalized', []) + q.get('redirects', []): al[x['from']] = x['to']
        P = {p['title']: p for p in q['pages']}
        for t in b:
            u = t
            for _ in range(4): u = al.get(u, u)
            out[t] = P.get(u, {})
        time.sleep(1)
    return out
KW = re.compile(r'music|singer|band|rapper|DJ|producer|composer|song|duo|group|pianist|soprano|tenor|trumpet|guitar|vocaloid|saxoph|orchestr|chant|rapp|groupe|compos|auteur|artiste|disc|troupe|concert|voice|synth|bass|record', re.I)
res = {}
need = {n: ('fr' if alb == 'Musique FR' else 'en', (FR if alb == 'Musique FR' else EN).get(n, n)) for n, s, alb, g in rows}
for lang in ('fr', 'en'):
    T = [t for l, t in need.values() if l == lang]; P = api(lang, T)
    for n, (l, t) in need.items():
        if l == lang:
            p = P[t]; res[n] = dict(lang=l, title=p.get('title'), missing=bool(p.get('missing')) or not p, disamb='disambiguation' in (p.get('pageprops') or {}), desc=p.get('description', ''), qid=(p.get('pageprops') or {}).get('wikibase_item'), img=(p.get('original') or {}).get('source', ''), w=(p.get('original') or {}).get('width', 0), h=(p.get('original') or {}).get('height', 0))
# repli : image de la page dans l'autre langue
bad = [n for n, r in res.items() if r['missing'] or r['disamb'] or not KW.search(r['desc'] or '')]
noimg = [n for n, r in res.items() if n not in bad and not r['img']]
json.dump(res, open(S + '/wiki.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0)
print('a revoir', [(n, res[n]['title'], res[n]['desc'], 'ABS' if res[n]['missing'] else 'HOM' if res[n]['disamb'] else '') for n in bad])
print('sans image', noimg)
print(len(rows), sum(bool(r['img']) for n, r in res.items() if n not in bad), 'ok ; paysage', sum(1 for r in res.values() if r['w'] > r['h']))
