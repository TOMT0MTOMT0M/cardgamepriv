import openpyxl, collections, shutil, os, re, unicodedata
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule

# (priorité, famille, album) : 'etoiles nom;...'
A, B = '1 - À faire', '2 - Intéressant'
C = {
(A, 'Animé', 'Kingdom'): "6 Shin (Xin);6 Ei Sei;5 Ou Ki;5 Hyou;5 Kyou Kai;4 Ka Ryou Ten;4 Ou Hon;4 Mou Ten;4 Duc Hyou;4 Ri Boku;3 Mou Bu;3 Yo Tan Wa;3 Heki;3 Kan Ki;3 Ou Sen;2 Biheki;2 Ryo Fui;2 Shou Bun Kun",
(A, 'Animé', 'Gundam'): "6 Amuro Ray;6 RX-78-2 Gundam;5 Char Aznable;4 Heero Yuy;4 Kira Yamato;4 Athrun Zala;4 Setsuna F. Seiei;3 Lelouch Mercury;4 Suletta Mercury;3 Miorine Rembran;4 Char's Zaku II;4 Unicorn Gundam;3 Banagher Links;3 Kamille Bidan;3 Sayla Mass;2 Bright Noa",
(A, 'Animé', 'Fate'): "6 Saber (Artoria Pendragon);5 Rin Tohsaka;5 Shirou Emiya;5 Archer (Emiya);5 Gilgamesh;4 Sakura Matou;4 Illyasviel von Einzbern;4 Lancer (Cú Chulainn);4 Rider (Medusa);4 Kirei Kotomine;4 Kiritsugu Emiya;4 Iskandar;3 Waver Velvet;3 Jeanne d'Arc (Fate);3 Mash Kyrielight;3 Berserker (Héraclès);3 Caster (Médée)",
(A, 'Animé', 'Puella Magi Madoka Magica'): "6 Madoka Kaname;5 Homura Akemi;4 Sayaka Miki;4 Mami Tomoe;4 Kyouko Sakura;4 Kyubey;2 Nagisa Momoe;1 Hitomi Shizuki",
(A, 'Animé', 'Initial D'): "5 Takumi Fujiwara;4 Ryosuke Takahashi;4 Keisuke Takahashi;3 Bunta Fujiwara;3 Itsuki Takeuchi;3 Takeshi Nakazato;3 Toyota AE86 Trueno;2 Natsuki Mogi;2 Koichiro Iketani;2 Kyoichi Sudo",
(A, 'Film', 'Moi, moche et méchant & Minions'): "6 Bob (Minion);6 Gru;5 Kevin (Minion);5 Stuart (Minion);4 Agnès Gru;3 Margo Gru;3 Edith Gru;3 Lucy Wilde;3 Vector;3 Dr. Néfario;2 Scarlet Overkill;2 El Macho;2 Balthazar Bratt;3 Otto (Minion)",
(A, 'Film', 'Bambi'): "5 Bambi;5 Panpan;3 Fleur;3 Féline;2 La mère de Bambi;2 Le Grand Prince de la forêt;1 Maître Hibou",
(A, 'Film', 'Les 101 Dalmatiens'): "6 Cruella d'Enfer;4 Pongo;4 Perdita;2 Roger Radcliffe;2 Anita Radcliffe;2 Horace;2 Jasper;2 Lucky;1 Nanny",
(A, 'Film', "Winnie l'ourson"): "6 Winnie l'ourson;5 Tigrou;4 Porcinet;4 Bourriquet;2 Jean-Christophe;2 Coco Lapin;2 Maître Hibou (Winnie);2 Grand Gourou;1 Petit Gourou",
(A, 'Film', "L'Étrange Noël de M. Jack"): "6 Jack Skellington;5 Sally;3 Zéro;3 Oogie Boogie;2 Le Maire d'Halloween;2 Docteur Finkelstein;1 Am, Stram et Gram",
(A, 'Film', 'KPop Demon Hunters'): "6 Rumi;5 Mira;5 Zoey;5 Jinu;3 Derpy;2 Sussie;3 Celine;2 Gwi-Ma;2 Bobby",
(A, 'Dessin animé', 'Winx Club'): "5 Bloom;4 Stella (Winx);4 Flora;4 Musa;4 Tecna;4 Aisha (Layla);3 Icy;2 Darcy;2 Stormy;2 Sky;2 Brandon;1 Riven;1 Kiko",
(A, 'Dessin animé', 'Le Monde incroyable de Gumball'): "5 Gumball Watterson;5 Darwin Watterson;3 Anaïs Watterson;3 Richard Watterson;3 Nicole Watterson;2 Penny Fitzgerald;2 Tina Rex;1 Banana Joe;1 Carrie Krueger",
(A, 'Dessin animé', 'Hazbin Hotel'): "5 Charlie Morningstar;5 Alastor;4 Angel Dust;4 Vaggie;3 Husk;3 Lucifer Morningstar;3 Vox;3 Niffty;2 Sir Pentious;2 Valentino;2 Velvette;2 Cherri Bomb;2 Adam (Hazbin Hotel)",
(B, 'Animé', 'K-On!'): "4 Yui Hirasawa;3 Mio Akiyama;3 Ritsu Tainaka;3 Tsumugi Kotobuki;3 Azusa Nakano",
(B, 'Animé', 'Claymore'): "4 Clare;4 Teresa;3 Priscilla;2 Raki;2 Miria",
(B, 'Animé', 'Kakegurui'): "5 Yumeko Jabami;3 Mary Saotome;3 Kirari Momobami;2 Ryota Suzui",
(B, 'Animé', 'Saiki Kusuo'): "5 Kusuo Saiki;3 Riki Nendou;3 Shun Kaidou;3 Kokomi Teruhashi",
(B, 'Animé', 'Reborn!'): "4 Tsunayoshi Sawada;4 Reborn;4 Kyoya Hibari;3 Hayato Gokudera;3 Takeshi Yamamoto;3 Mukuro Rokudo",
(B, 'Film', 'Coraline'): "5 Coraline Jones;4 L'Autre Mère;3 Le Chat (Coraline);2 Wybie Lovat;2 Monsieur Bobinsky",
(B, 'Film', 'Very Bad Trip'): "5 Alan Garner;4 Phil Wenneck;4 Stu Price;3 Leslie Chow;2 Doug Billings",
(B, 'Film', 'La Planète des singes'): "5 César (La Planète des singes);3 Koba;2 Maurice (La Planète des singes);3 George Taylor;2 Cornelius;2 Noa",
(B, 'Film', 'Mary Poppins'): "5 Mary Poppins;3 Bert;2 George Banks;1 Jane Banks;1 Michael Banks",
(B, 'Film', 'Le Grinch'): "5 Le Grinch;3 Max (Le Grinch);2 Cindy Lou",
(B, 'Dessin animé', 'Marsupilami'): "5 Le Marsupilami;2 La Marsupilamie;2 Bring M. Backalive",
(B, 'Dessin animé', 'Boule & Bill'): "4 Boule;4 Bill;2 Caroline (la tortue)",
(B, 'Dessin animé', 'Kid Paddle'): "4 Kid Paddle;2 Le Petit Barbare;2 Horace (Kid Paddle);2 Big Bang",
(B, 'Dessin animé', 'Yakari'): "4 Yakari;3 Petit Tonnerre;2 Arc-en-Ciel;2 Grand Aigle",
(B, 'Série', 'WandaVision'): "3 Agatha Harkness;2 Monica Rambeau",
(B, 'Série', 'The Punisher'): "4 The Punisher (Frank Castle);2 Billy Russo;2 Micro",
}
FIX = {'3 Lelouch Mercury'}


def f(s):
    s = s.replace('œ', 'oe')
    s = unicodedata.normalize('NFKD', s.lower()).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


R = [l.rstrip('\n').split('\t') for l in open('all.tsv', encoding='utf8')]
people = collections.defaultdict(list)
for r in R:
    if r[2] not in ('albums', 'single'):
        people[f(r[5]).replace(' ', '')].append(r)
albums = {f(r[3]) for r in R}
rows = []
for (prio, fam, alb), s in C.items():
    assert f(alb) not in albums, alb
    seen = set()
    for it in s.split(';'):
        if it in FIX:
            continue
        e, n = it.split(' ', 1)
        k = f(n).replace(' ', '')
        assert k not in seen, n
        seen.add(k)
        k2 = f(re.sub(r' \([^)]*\)$', '', n)).replace(' ', '')
        hits = (people.get(k) or people.get(k2) or [])[:3]
        rem = ('même nom ailleurs : ' + ', '.join(f'{r[5]} ({r[3]})' for r in hits)) if hits else None
        rows.append([int(e), n, alb, fam, prio, rem])
order = [a for _, _, a in C]
rows.sort(key=lambda r: (order.index(r[2]), -r[0]))
wb = openpyxl.Workbook()
ws = wb.active
ws.title = 'Lot 6 Albums'
ws.append(['Étoiles', 'Carte', 'Album (nouveau)', 'Famille', 'Priorité', 'Remarque'])
for r in rows:
    ws.append(r)
n = ws.max_row
for c in ws[1]:
    c.font = Font(bold=True, color='FFFFFF')
    c.fill = PatternFill('solid', fgColor='333333')
    c.alignment = Alignment(horizontal='center')
for col, w in zip('ABCDEF', [10, 34, 36, 16, 18, 66]):
    ws.column_dimensions[col].width = w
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
ws.auto_filter.ref = f'A1:F{n}'
h = wb.create_sheet('Mode d’emploi')
for t in ['Colonne A : étoiles proposées par Claude, à corriger (6 à 1). X = on ne fait pas la carte. Pour sauter un album entier, filtre-le et mets X partout.', 'Priorité « À faire » en premier ; « Intéressant » ensuite.', 'Les noms de personnages viennent de la mémoire de Claude : corrige ceux qui sont faux.', 'Enregistre, ferme Excel, puis dis à Claude « lot 6 corrigé ».']:
    h.append([t])
h.column_dimensions['A'].width = 130
k = wb.create_sheet('Compteur')
k.append(['Étoiles', 'Cartes'])
for x in (6, 5, 4, 3, 2, 1):
    k.append([x, f"=COUNTIF('Lot 6 Albums'!A2:A600,{x})"])
k.append(['X', "=COUNTIF('Lot 6 Albums'!A2:A600,\"X\")"])
out = 'C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-6-albums.xlsx'
dl = os.path.expanduser('~/Downloads/oublie albums.xlsx')
assert not os.path.exists(out) and not os.path.exists(dl)
wb.save(out)
shutil.copy(out, dl)
for p in (A, B):
    L = [r for r in rows if r[4] == p]
    print(p, len(L), 'cartes', len({r[2] for r in L}), 'albums', dict(sorted(collections.Counter(r[0] for r in L).items())))
print(len(rows), 'KINGDOM', [(r[0], r[1]) for r in rows if r[2] == 'Kingdom' and r[0] >= 5])
