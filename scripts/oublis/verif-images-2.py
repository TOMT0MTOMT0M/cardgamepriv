import json, collections, os, re, unicodedata, openpyxl
from openpyxl.styles import Font, PatternFill

D = json.load(open('.claude-tmp/six.json', encoding='utf8'))


def nature(c):
    i, s, a, l = c['id'], c['sub'], c['album'], (c.get('label') or '')
    if i.startswith('pkm-') or s.startswith('pkm'):
        return 'Pokemon (dessin officiel detoure)'
    if i.startswith('cs-') or s.startswith('cs-') or a in ('Couteaux', 'Pistolets', 'Fusils', 'Gants', 'Snipers', 'Mitraillettes', 'Stickers'):
        return 'Skins et objets CS'
    if a in ('Singles', 'Albums'):
        return 'Jaquettes (carrees par nature)'
    if re.search(r'Clubs|Sélections|Compétitions|Tournois|Jeux olympiques|Équipes nationales|Trophées', a) or l in ('Club', 'Compétition', 'Équipe nationale', 'Club esport', 'Tournoi esport', 'Écurie', 'Édition JO'):
        return 'Clubs, competitions (logos)'
    return None


cats = {'1 sans image': 'Sans image', '2 logo ou détouré': 'Détourée ou logo', '3 horizontale ou carrée': 'Horizontale ou carrée', '4 portrait sur fond blanc': 'Sur fond blanc'}
rows, normal = [], collections.Counter()
for k, lab in cats.items():
    for c in D.get(k, []):
        n = nature(c) if k != '1 sans image' else None
        if n:
            normal[n] += 1
        else:
            rows.append((lab, c['theme'], c['album'], c['name'], c['id']))
for c in D.get('0 introuvable', []):
    print('introuvable:', c['id'], c['name'], c['file'])
print('normales:', dict(normal), sum(normal.values()))
print('a refaire:', len(rows), dict(collections.Counter(r[0] for r in rows)))
print(' par theme', dict(collections.Counter(r[1] for r in rows)))
print(' albums', collections.Counter(r[2] for r in rows).most_common(14))

cat = json.load(open('.cache/final.json', encoding='utf8'))
SUB = {s['id']: s for s in cat['subs']}
R = {'common': 1, 'uncommon': 2, 'rare': 3, 'epic': 4, 'legendary': 5, 'mythic': 6, 'secret': 7}


def sheet(ws, head, data, widths):
    ws.append(head)
    for r in data:
        ws.append(list(r))
    for c in ws[1]:
        c.font = Font(bold=True, color='FFFFFF')
        c.fill = PatternFill('solid', fgColor='333333')
    for col, w in zip('ABCDE', widths):
        ws.column_dimensions[col].width = w
    ws.freeze_panes = 'A2'
    ws.auto_filter.ref = f'A1:{"ABCDE"[len(head) - 1]}{ws.max_row}'


order = list(cats.values())
wb = openpyxl.Workbook()
ws = wb.active
ws.title = '6 étoiles à refaire'
sheet(ws, ['Problème', 'Thème', 'Album', 'Carte', 'ID'], sorted(rows, key=lambda r: (order.index(r[0]), r[1], r[2], r[3])), [24, 10, 34, 36, 48])
none = sorted((c for c in cat['cards'] if c['theme'] != 'bebous' and not c['file']), key=lambda c: (-R[c['rarity']], c['theme'], SUB[c['sub']]['label'], c['name']))
sheet(wb.create_sheet('Sans image (toutes)'), ['Étoiles', 'Thème', 'Album', 'Carte', 'ID'], [[R[c['rarity']], c['theme'], SUB[c['sub']]['label'], c['name'], c['id']] for c in none], [9, 10, 34, 36, 48])
sheet(wb.create_sheet('6 étoiles petites (info)'), ['Thème', 'Album', 'Carte', 'ID'], [[c['theme'], c['album'], c['name'], c['id']] for c in D.get('5 plein cadre mais petite (moins de 600 px de haut)', [])], [10, 34, 36, 48])
out = os.path.expanduser('~/Downloads/verif-images-30-11.xlsx')
if not os.path.exists(out):
    wb.save(out)
print('excel:', out, '| sans image:', len(none))

print('\n===== RANGEMENT =====')
base = {}
for r in openpyxl.load_workbook('donnees/base/Etoiles-8.xlsx', read_only=True)['Cartes'].iter_rows(min_row=2, values_only=True):
    if r[4]:
        base[r[4]] = r
C = {c['id']: c for c in cat['cards']}
bad = [(i, base[i][3], C[i]['sub']) for i in base if i in C and C[i]['theme'] != 'bebous' and base[i][3] != C[i]['sub']]
th = [(i, base[i][2], C[i]['theme']) for i in base if i in C and {'voitures': 'monde'}.get(base[i][2], base[i][2]) != C[i]['theme']]
print('base vs jeu : album different', len(bad), bad[:8], '| theme different', len(th), th[:5])
absent = [i for i in base if i not in C and base[i][2] != 'bebous']
print('cartes de la base absentes du jeu', len(absent), absent[:10])
print('cartes du jeu hors base', dict(collections.Counter(C[i]['theme'] for i in C if i not in base)))
print('album inconnu:', [c['id'] for c in cat['cards'] if c['sub'] not in SUB][:5])
print('theme carte != theme album:', sum(1 for c in cat['cards'] if c['sub'] in SUB and SUB[c['sub']]['theme'] != c['theme']))
grouped = {s['theme'] for s in cat['subs'] if s['group']}
print('albums sans groupe:', [(s['id'], s['theme']) for s in cat['subs'] if not s['group'] and s['theme'] in grouped and s['theme'] not in ('monde', 'bebous')])
labs = collections.Counter((s['theme'], s['label']) for s in cat['subs'])
print('libelles album en double:', [k for k, v in labs.items() if v > 1])
cnt = collections.Counter(c['sub'] for c in cat['cards'])
print('albums vides:', [s['id'] for s in cat['subs'] if not cnt[s['id']]][:10])
cat['cards'] = [c for c in cat['cards'] if c['sub'] in SUB]
nums = collections.Counter(((c['theme'] if SUB[c['sub']]['size'] else c['sub']), c['num']) for c in cat['cards'])
print('numeros en double:', sum(v > 1 for v in nums.values()), [k for k, v in nums.items() if v > 1][:6])


def f(s):
    return re.sub(r'[^a-z0-9]+', '', unicodedata.normalize('NFKD', s.lower()).encode('ascii', 'ignore').decode())


old = {c['id'] for c in json.load(open('.cache/v49.json', encoding='utf8'))['cards']}
new = [c for c in cat['cards'] if c['id'] not in old]
print('ajouts depuis v2.1.49:', len(new))
byk = collections.defaultdict(list)
for c in cat['cards']:
    byk[(c['sub'], f(c['name']))].append(c)
print('doublons meme nom MEME album (touchant un ajout):', sorted({(SUB[c['sub']]['label'], c['name']) for c in new if len(byk[(c['sub'], f(c['name']))]) > 1}))
bys = collections.defaultdict(list)
for c in cat['cards']:
    if c['theme'] == 'sport' or c['sub'] in ('acteurs', 'musique-fr', 'musique-monde', 'youtube-fr', 'youtube-monde', 'chefs'):
        bys[f(c['name'])].append(c)
print('meme personne reelle en 2 cartes (touchant un ajout):', sorted({(c['name'], tuple(sorted(SUB[x['sub']]['label'] for x in bys[f(c['name'])]))) for c in new if len(bys.get(f(c['name']), [])) > 1}))
print('ajouts restes dans un album provisoire:', [c['id'] for c in new if c['sub'] == 'football-autres-championnats'][:5])
