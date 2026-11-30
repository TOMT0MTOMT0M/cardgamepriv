import openpyxl, collections, shutil, os, re, unicodedata
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule
from cand5 import C, BAN


def f(s):
    s = s.replace('Ø', 'O').replace('ø', 'o').replace('Ł', 'L').replace('ł', 'l')
    s = unicodedata.normalize('NFKD', s.lower()).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


R = [l.rstrip('\n').split('\t') for l in open('all.tsv', encoding='utf8')]
STAR = {'common': 1, 'uncommon': 2, 'rare': 3, 'epic': 4, 'legendary': 5, 'mythic': 6, 'secret': 7}
PERS = ('acteurs', 'youtube-fr', 'youtube-monde', 'musique-fr', 'musique-monde')
ALB = ('albums', 'single')
people, other = {}, collections.defaultdict(list)
for r in R:
    k = f(r[5]).replace(' ', '')
    if r[2] in PERS:
        people[k] = r
    elif r[2] not in ALB:
        other[k].append(r)
rows, old, near, seen, ban = [], [], [], set(), {f(x) for x in BAN}
for (alb, genre), s in C.items():
    for it in s.split(';'):
        e, n = it.split(' ', 1)
        if f(n) in ban:
            continue
        k = f(n).replace(' ', '')
        assert k not in seen, n
        seen.add(k)
        hit = people.get(k)
        if hit:
            old.append([n, STAR[hit[6]], int(e), hit[3], hit[5]])
            continue
        rem = [f'même nom ailleurs : {r[5]} ({r[3]})' for r in other.get(k, [])[:2]]
        toks = f(n).split()
        cl = [r[5] + ' (' + r[3] + ')' for r in people.values() if len(toks) > 1 and toks[-1] in f(r[5]).split() and f(r[5])[0] == toks[0][0]]
        if cl:
            near.append((n, cl[:3]))
            rem.append('nom proche déjà en jeu : ' + ', '.join(cl[:2]))
        elif len(toks) == 1:
            cl = [r[5] + ' (' + r[3] + ')' for r in people.values() if toks[0] in f(r[5]).split()]
            if cl:
                near.append((n, cl[:3]))
                rem.append('nom proche déjà en jeu : ' + ', '.join(cl[:2]))
        rows.append([int(e), n, {'acteurs': 'Acteurs', 'youtube-fr': 'YouTube FR', 'youtube-monde': 'YouTube Monde'}[alb], genre, '; '.join(rem) or None])
order = [g for a, g in C]
rows.sort(key=lambda r: (order.index(r[3]), -r[0], r[1]))
wb = openpyxl.Workbook()
ws = wb.active
ws.title = 'Lot 5 Acteurs YouTube'
ws.append(['Étoiles', 'Carte', 'Album', 'Genre', 'Remarque'])
for r in rows:
    ws.append(r)
n = ws.max_row
d = wb.create_sheet('Déjà en jeu')
d.append(['Carte', 'Étoiles actuelles', 'Étoiles que Claude proposerait', 'Album'])
for o in sorted(old, key=lambda o: (o[1] - o[2], o[0])):
    d.append([o[4], o[1], o[2], o[3]])


def deco(s, widths):
    for c in s[1]:
        c.font = Font(bold=True, color='FFFFFF')
        c.fill = PatternFill('solid', fgColor='333333')
        c.alignment = Alignment(horizontal='center')
    for col, w in zip('ABCDE', widths):
        s.column_dimensions[col].width = w


deco(ws, [10, 32, 18, 26, 70])
deco(d, [32, 18, 32, 30])
for row in ws.iter_rows(min_row=2, max_col=1):
    row[0].fill = PatternFill('solid', fgColor='FFF9DB')
    row[0].alignment = Alignment(horizontal='center')
    row[0].font = Font(bold=True)
dv = DataValidation(type='list', formula1='"6,5,4,3,2,1,X"', allow_blank=True)
dv.error = '6 à 1, ou X pour ne pas faire la carte'
ws.add_data_validation(dv)
dv.add(f'A2:A{n + 80}')
for k, v in {1: 'D9D9D9', 2: 'C6E0B4', 3: 'BDD7EE', 4: 'D9C3F0', 5: 'FFE699', 6: 'F8B4B4'}.items():
    ws.conditional_formatting.add(f'A2:A{n + 80}', CellIsRule(operator='equal', formula=[str(k)], fill=PatternFill('solid', bgColor=v)))
ws.freeze_panes = 'C2'
ws.auto_filter.ref = f'A1:E{n}'
h = wb.create_sheet('Mode d’emploi')
for t in ['Colonne A : étoiles proposées par Claude, à corriger (6 à 1). X = on ne fait pas la carte.', 'Onglet « Déjà en jeu » : ces cartes ne seront pas recréées. Pour changer leurs étoiles, mets la note voulue en colonne C et dis-le à Claude.', 'Enregistre, ferme Excel, puis dis à Claude « lot 5 corrigé ».']:
    h.append([t])
h.column_dimensions['A'].width = 130
k = wb.create_sheet('Compteur')
k.append(['Étoiles', 'Cartes'])
for x in (6, 5, 4, 3, 2, 1):
    k.append([x, f"=COUNTIF('Lot 5 Acteurs YouTube'!A2:A600,{x})"])
k.append(['X', "=COUNTIF('Lot 5 Acteurs YouTube'!A2:A600,\"X\")"])
out = 'C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-5-acteurs-youtube.xlsx'
dl = os.path.expanduser('~/Downloads/oublie acteurs.xlsx')
assert not os.path.exists(out) and not os.path.exists(dl)
wb.save(out)
shutil.copy(out, dl)
print(len(rows), 'nouvelles ;', len(old), 'deja ;', dict(sorted(collections.Counter(r[0] for r in rows).items())), collections.Counter(r[2] for r in rows))
print('DEJA', [(o[4], o[1], o[2]) for o in old])
print('PROCHES', near)
