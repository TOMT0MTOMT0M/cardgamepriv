import openpyxl, collections, shutil, os, re, unicodedata
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule

# album : 'etoiles nom;...'  (id d'album existant, ou 'NEW:Libellé')
C = {
'chefs': "5 Cédric Grolet;4 Pierre Hermé;4 Christophe Michalak;4 Mory Sacko;4 Jean Imbert;4 Salt Bae;4 Anthony Bourdain;3 Paul Pairet;5 Joël Robuchon;4 Jamie Oliver;4 Cyril Lignac;4 Hélène Darroze;3 Anne-Sophie Pic;3 Alain Ducasse;3 Yannick Alléno;3 Pierre Gagnaire;3 Guy Savoy;3 Thierry Marx;3 Michel Sarran;3 Glenn Viel;3 Juan Arbelaez;3 Norbert Tarayre;3 Marc Veyrat;3 Massimo Bottura",
'parcs-d-attractions': "6 Disneyland Paris;5 Parc Astérix;5 Futuroscope;5 Puy du Fou;4 Europa-Park;4 PortAventura World;4 Tokyo Disneyland;4 Disneyland (Californie);3 Marineland;3 ZooParc de Beauval;3 Walibi Rhône-Alpes;3 Le Pal;3 Vulcania;3 Phantasialand;3 Gardaland;2 La Mer de Sable;2 Fraispertuis City;2 OK Corral;3 Aqualand;3 Six Flags;3 Legoland;3 Toverland;2 Plopsaland;2 Cedar Point",
'villes-d-europe': "5 Lyon;5 Marseille;5 Nice;5 Bordeaux;5 Toulouse;4 Lille;4 Nantes;4 Strasbourg;4 Montpellier;4 Rennes;4 Grenoble;3 Reims;3 Dijon;3 Annecy;3 Avignon;3 Cannes;3 Saint-Tropez;3 La Rochelle;3 Biarritz;3 Brest;3 Le Havre;3 Saint-Étienne;2 Clermont-Ferrand;2 Metz;2 Nancy;2 Rouen;2 Caen;2 Tours;2 Orléans;2 Limoges;2 Perpignan;2 Besançon;2 Amiens;2 Toulon;2 Angers;2 Nîmes;3 Carcassonne;2 Ajaccio;4 Manchester;4 Liverpool;3 Bruges;4 Mykonos;3 Santorin;3 Ibiza",
'villes-d-amerique-du-sud': "4 Cuzco",
'villes-d-asie-d-oceanie': "4 Bali;4 Tahiti;4 Bora-Bora",
'ardeche': "3 Aubenas;3 Annonay;3 Vallon-Pont-d'Arc;3 Balazuc;3 Vogüé;3 Antraïgues-sur-Volane;2 Tournon-sur-Rhône;2 Les Vans;2 Largentière;2 Joyeuse;2 Ruoms;2 Labeaume;2 Saint-Montan;2 Thueyts;2 Jaujac;2 Vals-les-Bains;2 Le Teil;2 Bourg-Saint-Andéol;2 Viviers;2 Lamastre;2 Le Cheylard;2 Mont Gerbier-de-Jonc;2 Mont Mézenc;2 Lac d'Issarlès;2 Bois de Païolive",
'snacks-marques-fast-food': "6 Big Mac;5 Whopper;4 Guimauve;5 Chicken McNuggets;4 McFlurry;4 Happy Meal;4 Kinder Surprise;4 Kinder Bueno;4 Haribo;4 Pringles;4 Oreo;3 Carambar;3 Twix;3 Snickers;3 KitKat;3 Mars;3 Chupa Chups;3 Prince de LU;3 Pépito;3 Curly;3 Doritos;3 Apéricube",
'boissons': "4 Dr Pepper;4 7Up;4 Vin rouge;3 Vin blanc;3 Vin rosé;3 Martini;3 Baileys;3 Jägermeister;3 Absinthe;4 Coca-Cola;4 Pepsi;4 Fanta;4 Sprite;4 Orangina;4 Oasis;3 Ice Tea;3 Schweppes;3 Perrier;3 Evian;3 Ricard;4 Mojito;3 Diabolo menthe;3 Sirop de grenadine;3 Chocolat chaud;3 Jus d'orange;3 Limonade",
'NEW:Fruits & légumes': "5 Fraise;5 Banane;4 Pomme;4 Orange;4 Ananas;4 Pastèque;4 Mangue;4 Avocat;4 Tomate;4 Pomme de terre;3 Cerise;3 Pêche;3 Poire;3 Raisin;3 Kiwi;3 Citron;3 Framboise;3 Melon;3 Abricot;3 Noix de coco;3 Fruit de la passion;3 Litchi;3 Carotte;3 Oignon;3 Ail;3 Concombre;3 Aubergine;3 Courgette;3 Brocoli;3 Citrouille;3 Poivron;2 Salade;2 Chou-fleur;2 Épinard;2 Poireau;2 Radis;2 Châtaigne;2 Myrtille;2 Prune;2 Figue;2 Grenade;2 Papaye;2 Fruit du dragon;2 Durian;2 Asperge;2 Artichaut;2 Betterave;2 Navet;1 Chou de Bruxelles;1 Endive",
'NEW:Transports': "6 Titanic;6 Concorde;5 TGV;5 Rafale;5 Boeing 747;4 Airbus A380;4 Harley-Davidson;4 Vespa;4 Navette spatiale;4 Fusée Ariane;4 Saturn V;4 Montgolfière;3 Zeppelin Hindenburg;3 Orient-Express;3 Shinkansen;3 Eurostar;3 Spirit of St. Louis;3 F-16;3 Spitfire;3 Charles de Gaulle (porte-avions);3 Queen Mary 2;3 Métro de Paris;3 Bus à impériale;3 Tuk-tuk;3 Hélicoptère Apache;2 Solex;2 Trottinette électrique;2 Téléphérique;2 Sous-marin Nautilus",
}
NEWLAB = {k: k[4:] + ' (nouvel album)' for k in C if k.startswith('NEW:')}


def f(s):
    s = s.replace('œ', 'oe')
    s = unicodedata.normalize('NFKD', s.lower()).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


R = [l.rstrip('\n').split('\t') for l in open('all.tsv', encoding='utf8')]
STAR = {'common': 1, 'uncommon': 2, 'rare': 3, 'epic': 4, 'legendary': 5, 'mythic': 6, 'secret': 7}
lab = {r[2]: r[3] for r in R if r[0] == 'monde'}
monde, ailleurs = {}, collections.defaultdict(list)
for r in R:
    k = f(r[5]).replace(' ', '')
    if r[0] == 'monde':
        monde.setdefault(k, r)
    elif r[2] not in ('albums', 'single'):
        ailleurs[k].append(r)
rows, old, near, seen = [], [], [], set()
DOUBLONS = {'Aubenas', 'Annonay', 'Vals-les-Bains', 'Coca-Cola', 'Orangina', 'Oasis', 'Ricard', 'Pringles', 'Doritos'}
for alb, s in C.items():
    assert alb in lab or alb in NEWLAB, alb
    for it in s.split(';'):
        e, n = it.split(' ', 1)
        k = f(n).replace(' ', '')
        assert k not in seen, n
        seen.add(k)
        if n in DOUBLONS:
            continue
        hit = monde.get(k) or monde.get(k + 's') or monde.get(k.rstrip('s'))
        if hit:
            old.append([n, STAR[hit[6]], int(e), hit[3], hit[5]])
            continue
        rem = [f'même nom hors Monde : {r[5]} ({r[3]})' for r in ailleurs.get(k, [])[:2]]
        cl = [r[5] + ' (' + r[3] + ')' for r in R if r[0] == 'monde' and len(k) > 3 and re.search(r'(^| )' + re.escape(f(n)) + r'( |$)', f(r[5]))][:3]
        if cl:
            near.append((n, cl))
            rem.append('nom proche déjà en jeu : ' + ', '.join(cl[:2]))
        rows.append([int(e), n, NEWLAB.get(alb) or lab[alb], '; '.join(rem) or None])
order = [NEWLAB.get(a) or lab[a] for a in C]
rows.sort(key=lambda r: (order.index(r[2]), -r[0], r[1]))
wb = openpyxl.Workbook()
ws = wb.active
ws.title = 'Lot 7 Monde'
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


deco(ws, [10, 34, 36, 80])
deco(d, [34, 18, 32, 34])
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
for t in ['Colonne A : étoiles proposées par Claude, à corriger (6 à 1). X = on ne fait pas la carte. Pour sauter un nouvel album entier, mets X sur toutes ses lignes.', 'Onglet « Déjà en jeu » : ces cartes ne seront pas recréées. Pour changer leurs étoiles, mets la note voulue en colonne C et dis-le à Claude.', 'Enregistre, ferme Excel, puis dis à Claude « lot 7 corrigé ».']:
    h.append([t])
h.column_dimensions['A'].width = 130
k = wb.create_sheet('Compteur')
k.append(['Étoiles', 'Cartes'])
for x in (6, 5, 4, 3, 2, 1):
    k.append([x, f"=COUNTIF('Lot 7 Monde'!A2:A600,{x})"])
k.append(['X', "=COUNTIF('Lot 7 Monde'!A2:A600,\"X\")"])
out = 'C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-7-monde.xlsx'
dl = os.path.expanduser('~/Downloads/oublie monde.xlsx')
assert not os.path.exists(out) and not os.path.exists(dl)
wb.save(out)
shutil.copy(out, dl)
print(len(rows), 'nouvelles ;', len(old), 'deja ;', dict(sorted(collections.Counter(r[0] for r in rows).items())))
print(collections.Counter(r[2] for r in rows))
print('DEJA', [(o[4], o[1], o[2]) for o in old])
print('PROCHES', near)
