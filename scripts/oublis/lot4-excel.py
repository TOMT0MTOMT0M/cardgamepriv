import openpyxl, collections, shutil, os, re, unicodedata
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule
from cand4 import C, ALIAS


def f(s):
    s = s.replace('Ø', 'O').replace('ø', 'o').replace('Ł', 'L').replace('ł', 'l')
    s = unicodedata.normalize('NFKD', s.lower()).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


R = [l.rstrip('\n').split('\t') for l in open('all.tsv', encoding='utf8')]
STAR = {'common': 1, 'uncommon': 2, 'rare': 3, 'epic': 4, 'legendary': 5, 'mythic': 6, 'secret': 7}
lab = {r[2]: r[3] for r in R if r[0] == 'sport'}
have = {}
for r in R:
    k = f(r[5]).replace(' ', '')
    if k not in have or r[0] == 'sport':
        have[k] = r
rows, old, near, seen = [], [], [], set()
for alb, s in C.items():
    assert alb in lab, alb
    for it in s.split(';'):
        e, n = it.split(' ', 1)
        k = f(n).replace(' ', '')
        assert k not in seen, n
        seen.add(k)
        keys = [k] + [a.replace(' ', '') for a in ALIAS.get(n, [])]
        hit = next((have[x] for x in keys if x in have), None)
        if hit and hit[0] == 'sport':
            old.append([n, STAR[hit[6]], int(e), hit[3], hit[5]])
            continue
        rem = []
        if hit:
            rem.append(f'même nom hors Sport : {hit[5]} ({hit[3]})')
        last, first = f(n).split()[-1], f(n).split()[0]
        cl = [r[5] + ' (' + r[3] + ')' for r in R if r[0] == 'sport' and last in f(r[5]).split() and f(r[5])[0] == first[0]]
        if cl:
            near.append((n, cl[:3]))
            rem.append('nom proche déjà en jeu : ' + ', '.join(cl[:2]))
        rows.append([int(e), n, lab[alb], '; '.join(rem) or None])
order = [lab[a] for a in C]
rows.sort(key=lambda r: (order.index(r[2]), -r[0], r[1]))
wb = openpyxl.Workbook()
ws = wb.active
ws.title = 'Lot 4 Sport'
ws.append(['Étoiles', 'Carte', 'Album', 'Remarque'])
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
    for col, w in zip('ABCD', widths):
        s.column_dimensions[col].width = w


deco(ws, [10, 32, 28, 70])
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
ws.auto_filter.ref = f'A1:D{n}'
h = wb.create_sheet('Mode d’emploi')
for t in ['Colonne A : étoiles proposées par Claude, à corriger (6 à 1). X = on ne fait pas la carte.', 'Onglet « Déjà en jeu » : ces cartes ne seront pas recréées. Pour changer leurs étoiles, mets la note voulue en colonne C et dis-le à Claude.', 'Enregistre, ferme Excel, puis dis à Claude « lot 4 corrigé ».']:
    h.append([t])
h.column_dimensions['A'].width = 130
k = wb.create_sheet('Compteur')
k.append(['Étoiles', 'Cartes'])
for x in (6, 5, 4, 3, 2, 1):
    k.append([x, f"=COUNTIF('Lot 4 Sport'!A2:A600,{x})"])
k.append(['X', "=COUNTIF('Lot 4 Sport'!A2:A600,\"X\")"])
out = 'C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-4-sport.xlsx'
dl = os.path.expanduser('~/Downloads/oublie sport.xlsx')
assert not os.path.exists(out) and not os.path.exists(dl)
wb.save(out)
shutil.copy(out, dl)
print(len(rows), 'nouvelles ;', len(old), 'deja ;', dict(sorted(collections.Counter(r[0] for r in rows).items())), len({r[2] for r in rows}), 'albums')
print('DEJA', [(o[4], o[1], o[2]) for o in old])
print('PROCHES', near)
