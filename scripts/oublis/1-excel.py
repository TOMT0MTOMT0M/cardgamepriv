import re, sys, unicodedata, collections, json
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.utils import get_column_letter
S, OUT = sys.argv[1], sys.argv[2]
def f(s):
    s = s.replace('P!nk', 'Pink').replace('$', 's')
    s = unicodedata.normalize('NFKD', s.lower()).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()
FR = [
('Rap FR', "Aya Nakamura;GIMS;SDM;Tiakola;Werenoi;Hamza;Freeze Corleone;Alpha Wann;Josman;Luther;Luidji;Lorenzo;Columbine;Théodora;Yamê;Psy 4 de la Rime;Fonky Family;Ministère A.M.E.R.;Lunatic;Guizmo;1PLIKÉ140;Ziak;Favé;Landy;Zamdane;Timal;RK;La Rvfleuze;L2B;Triangle des Bermudes;Franglish;Guy2Bezbar;Rilès;RSKO;Ridsa;Jok'Air;Wejdene;Lartiste;Maska;Barack Adama;L.E.C.K;Alkpote;Vin's;Caballero & JeanJass;Roméo Elvis;Jeune Lion;Jolagreen23;Nono La Grinta;ISK;Zola;Koba LaD;Rohff;Tandem;La Rumeur;Assassin;Oxmo Puccino;Manau;Alliance Ethnik;Yannick;Tragédie;Ben-J;Nèg'Marrons;Sages Poètes de la Rue;Busta Flex;Booba;S.Pri Noir;Sneazzy;Georgio;Hugo TSR;Dooz Kawa;Scylla;Nazim;Mokobé;Dr. Bériz;Doums;Deen Burbigo;L'Entourage;1995;Lujipeka;Moha La Squale;Kofs;Naps;Elams;Bosh;Da Uzi;Leto;Ninho;4Keus;Gazo;Houdi;Winnterzuko;La Fève;So La Lune;Khali;BEN plg;Youssoupha"),
('Pop / variété FR', "Louane;Slimane;Vitaa;Amir;Christophe Maé;Calogero;Pascal Obispo;Roch Voisine;Tal;Zaho;Zaho de Sagazan;Pierre Garnier;Juliette Armanet;Eddy de Pretto;Pomme;Feu! Chatterton;Jain;Santa;Helena;Héléna;Marine;Pierre de Maere;Adé;Hoshi;Corneille;Faudel;Khaled;Rachid Taha;Keen'V;Colonel Reyel;Grand Corps Malade;Les Enfoirés;Magic System;Patrick Sébastien;Les Musclés;Bernard Minet;Larusso;Lââm;2Be3;Alliage;Worlds Apart;G-Squad;Helmut Fritz;Willy Denzey;Matt Houston;Singuila;K-Maro;Chimène Badi;Quentin Mosimann;Christophe Willem;Raphaël;Cœur de pirate;Natasha St-Pier;Isabelle Boulay;Garou;Lynda Lemay;Francis Lalanne;Patrick Juvet;C. Jérôme;Mike Brant;Claude Barzotti;Frédéric François;Sacha Distel;Demis Roussos;Richard Clayderman;Jean-Pierre François;Peter et Sloane;Début de soirée;Images;Gold;Emile et Images;Cookie Dingler;Licence IV;La Compagnie créole;Francky Vincent;Zouk Machine;Jocelyne Labylle;Il Était Une Fois;Les Poppys;Pierre Perret;Annie Cordy;Henri Dès;Anne Sylvestre;Georges Chelon;Michel Legrand;Vladimir Cosma;Francis Lai;Maurice Jarre;Nicole Rieu;Pauline Ester;Teri Moïse;Native;Ophélie Winter;Princess Erika;Les Frangines;Trois Cafés Gourmands;Boulevard des Airs;Kendji Girac;Vianney;Claudio Capéo;Arcadian;Madame Monsieur;Suzane;Aliocha Schneider;Oscar Anton;Emmanuel Moire;Grégoire;Joyce Jonathan;Claire Keim;Sofiane Pamart;Yael Naim;Camélia Jordana;Imany;Ben l'Oncle Soul;Hyphen Hyphen;Patrick Bruel"),
('Rock / chanson FR', "Trust;Mickey 3D;Les Ogres de Barback;Sinsemilia;Danakil;Tiken Jah Fakoly;Alpha Blondy;Pierpoljak;Nuttea;Raggasonic;Mano Negra;Les Wampas;Bérurier Noir;Parabellum;No One Is Innocent;Lofofora;Skip the Use;Merzhin;Matmatah;Luke;Kyo;Pony Pony Run Run;Cœur de Pirate;Les Fatals Picards;Les Cowboys Fringants;Debout sur le zinc;La Rue Kétanou;Saez;Damien Saez;Bertrand Belin;Alexis HK;Renan Luce;Bénabar;Aldebert;Oldelaf;Tue-Loup;Ange;Martin Circus;Les Chaussettes Noires;Les Chats Sauvages;Ronnie Bird;Jacques Brel;Bourvil;Fernandel;Boris Vian;Guy Béart;Charles Dumont;Ray Ventura;Luis Mariano;Tino Rossi"),
('Électro FR', "David Guetta;DJ Snake;Bob Sinclar;Jean-Michel Jarre;Kavinsky;Gesaffelstein;Étienne de Crécy;Laurent Garnier;Vitalic;Mr. Oizo;Breakbot;SebastiAn;Busy P;Madeon;Petit Biscuit;Kungs;Feder;Klingande;The Avener;Synapson;Polo & Pan;L'Impératrice;Worakls;Boris Brejcha;French 79;Fakear;Møme;Hugel;Joachim Garraud;Antoine Clamaran;Laurent Wolf;Yuksek;Para One;Danger;Carpenter Brut;Perturbator;Rone;Agoria;Salut c'est cool;Vladimir Cauchemar;Superpoze;Jabberwocky;Trinix;Michael Calfan"),
]
MO = [
('Pop', "Rihanna;Taylor Swift;Lady Gaga;Ariana Grande;Adele;Katy Perry;Selena Gomez;Dua Lipa;Billie Eilish;Olivia Rodrigo;Sabrina Carpenter;Chappell Roan;Tate McRae;Charli XCX;Benson Boone;Teddy Swims;Gracie Abrams;Addison Rae;Lana Del Rey;Demi Lovato;Meghan Trainor;Jason Derulo;Ellie Goulding;Rita Ora;Jessie J;P!nk;Mariah Carey;Whitney Houston;Jennifer Lopez;Janet Jackson;George Michael;Wham!;Spice Girls;Take That;Robbie Williams;Mika;Sugababes;Leona Lewis;Kelly Clarkson;Carrie Underwood;Jessica Simpson;Ashlee Simpson;Hilary Duff;Camila Cabello;Halsey;Bebe Rexha;Ava Max;Anne-Marie;Zedd;Lizzo;Doja Cat;Hozier;Tom Odell;George Ezra;James Arthur;Lewis Capaldi;Alex Warren;Myles Smith;Alec Benjamin;Conan Gray;Christina Perri;Sara Bareilles;Vanessa Carlton;Michelle Branch;Colbie Caillat;Jason Mraz;Jack Johnson;John Mayer;James Morrison;Mr. Big;Rod Stewart;Lionel Richie;Diana Ross;Tina Turner;Donna Summer;Gloria Gaynor;Cyndi Lauper;Bonnie Tyler;Sade;Seal;Simply Red;Lighthouse Family;Texas;Roxette;Ace of Base;Aqua;Vengaboys;Eiffel 65;Gigi D'Agostino;O-Zone;Alexandra Stan;Inna;Las Ketchup;Lou Bega;Dolly Parton;Carole King;Barry Manilow;Neil Diamond;Petula Clark;Dusty Springfield;Demis Roussos;Julio Iglesias;Gala;Haddaway;Corona;Culture Beat;Snap!;La Bouche;Real McCoy;Rednex;Scatman John;Crazy Frog;PinkPantheress;RAYE;Tones and I;Melanie Martinez;Måneskin;Kesha;Macklemore;Lykke Li;Robyn;Duffy;Gabrielle;Jamelia"),
('Rock / métal', "The Beatles;The Rolling Stones;Pink Floyd;The Who;Coldplay;Depeche Mode;Duran Duran;The Cure;The Clash;Radiohead;Oasis;Muse;Dire Straits;Sting;The Police;Genesis;Peter Gabriel;INXS;Scorpions;Blur;Gorillaz;Pulp;Supertramp;Yes;King Crimson;Jethro Tull;Electric Light Orchestra;Emerson, Lake & Palmer;Marillion;Simple Minds;Tears for Fears;Pet Shop Boys;Eurythmics;New Order;Joy Division;The Smiths;Sex Pistols;The Jam;The Specials;Madness;UB40;Alice Cooper;Poison;The Kinks;Small Faces;Cream;The Yardbirds;Bad Company;Free;Rainbow;Boston;Survivor;Europe;The Eagles;America;Santana;Frank Zappa;Lou Reed;Iggy Pop;Patti Smith;Jeff Buckley;Nick Drake;Tom Waits;The Verve;Travis;Keane;Kaiser Chiefs;Franz Ferdinand;The Libertines;Babyshambles;Placebo;Garbage;Skunk Anansie;Incubus;Hoobastank;Puddle of Mudd;Creed;Lifehouse;Daughtry;The Fray;Train;Simple Plan;Yellowcard;The All-American Rejects;Plain White T's;Sleeping with Sirens;Pierce the Veil;Sleep Token;Spiritbox;Bad Omens;Ghost;Volbeat;Powerwolf;Parkway Drive;Mötley Crüe;Manowar;Meat Loaf;Lenny Kravitz;Ben Harper;Tracy Chapman;Sheryl Crow;Alanis Morissette;The Lumineers;Mumford & Sons;Florence and the Machine;Arcade Fire;Tame Impala;Vampire Weekend;Foster the People;MGMT;The Kooks;Cage the Elephant;The 1975;Glass Animals;Wet Leg;Fontaines D.C.;Idles;Royal Blood;Greta Van Fleet;Mazzy Star;Cocteau Twins;Slowdive;Björk;Sigur Rós;Portishead;Massive Attack;Tricky;Morcheeba;Beck;Sublime;311;Stevie Ray Vaughan;Mike Oldfield;Vangelis;Mick Jagger;Keith Richards;Kurt Cobain;Dave Grohl;Axl Rose;Steven Tyler;Angus Young;Brian May;Chester Bennington;Jim Morrison;Roger Daltrey;Wings"),
('Rap US / UK', "Travis Scott;Post Malone;Nicki Minaj;Tyler, the Creator;21 Savage;Lil Baby;Young Thug;Lil Nas X;DaBaby;Roddy Ricch;Jack Harlow;Central Cee;Dave;Stormzy;Skepta;Ice Spice;GloRilla;Latto;Sexyy Red;Megan Thee Stallion;Playboi Carti;Lil Uzi Vert;Lil Yachty;Kodak Black;Trippie Redd;Lil Peep;Ken Carson;Yeat;Don Toliver;Baby Keem;Metro Boomin;DJ Khaled;Rick Ross;Big Sean;T.I.;T-Pain;Nelly;Ja Rule;Fat Joe;DMX;Mobb Deep;Ice Cube;Eazy-E;MC Ren;Public Enemy;Eric B. & Rakim;De La Soul;Gang Starr;Coolio;Vanilla Ice;MC Hammer;Fugees;House of Pain;Cypress Hill;The Game;Obie Trice;D12;Proof;Xzibit;Lupe Fiasco;NBA YoungBoy;Lil Durk;King Von;NLE Choppa;Lil Tecca;Coi Leray;Rapsody;MF DOOM;Danny Brown;Earl Sweatshirt;Denzel Curry;JID;Anderson .Paak;Offset;Takeoff;French Montana;Waka Flocka Flame;Gucci Mane;Jeezy;Soulja Boy;Desiigner;Iyaz;Flo Milli;Mike WiLL Made-It;DJ Premier"),
('R&B / soul / jazz / blues', "Prince;Marvin Gaye;Aretha Franklin;Ray Charles;Alicia Keys;Usher;Frank Ocean;SZA;Summer Walker;H.E.R.;Kehlani;Bryson Tiller;Khalid;Giveon;Brent Faiyaz;Steve Lacy;Daniel Caesar;Chris Brown;Trey Songz;Ashanti;Mario;Keri Hilson;Mary J. Blige;Aaliyah;Toni Braxton;Erykah Badu;D'Angelo;Maxwell;Jodeci;Lionel Hampton;Otis Redding;Sam Cooke;Wilson Pickett;Curtis Mayfield;Isaac Hayes;Al Green;Gladys Knight;Dionne Warwick;Etta James;Percy Sledge;The Platters;Amy Winehouse;Joss Stone;Jamiroquai;George Benson;Miles Davis;John Coltrane;Billie Holiday;Duke Ellington;Count Basie;Charlie Parker;Thelonious Monk;Dizzy Gillespie;Django Reinhardt;Stéphane Grappelli;Sidney Bechet;Glenn Miller;Benny Goodman;Herbie Hancock;Sarah Vaughan;B.B. King;Muddy Waters;Howlin' Wolf;John Lee Hooker;Robert Johnson;Tony Bennett"),
('Électro', "Avicii;Tiësto;Skrillex;Marshmello;Martin Garrix;Alan Walker;Kygo;deadmau5;Diplo;Swedish House Mafia;Axwell;Sebastian Ingrosso;Steve Aoki;Hardwell;Armin van Buuren;Afrojack;Nicky Romero;Don Diablo;Robin Schulz;Felix Jaehn;Lost Frequencies;Ofenbach;Disclosure;Flume;Odesza;Rüfüs Du Sol;Fisher;Peggy Gou;Charlotte de Witte;Amelie Lens;Nina Kraviz;Carl Cox;Solomun;Tale of Us;Anyma;Adam Beyer;Fatboy Slim;The Chemical Brothers;Moby;Aphex Twin;Boards of Canada;Burial;Orbital;Leftfield;Pendulum;Chase & Status;Sub Focus;Knife Party;Excision;Rezz;Illenium;Porter Robinson;Seven Lions;Angerfist;Headhunterz;ATB;Paul van Dyk;Paul Kalkbrenner;Darude;Alice Deejay;Benny Benassi;Eric Prydz;Cascada;Timmy Trumpet;Dimitri Vegas;Jonas Blue;Sigala;Duke Dumont;MK;Giorgio Moroder;Röyksopp;Bonobo;Nightcore;Caribou"),
('Latino / reggae / monde', "Rosalía;Ozuna;Peso Pluma;Feid;Tego Calderón;Maná;Juanes;Soda Stereo;Café Tacvba;Gente de Zona;Ana Torroja;Alejandro Sanz;Héroes del Silencio;Mecano;Bob Marley & The Wailers;UB40;Third World;Inner Circle;Toots and the Maytals;Koffee;Protoje;Chronixx;Tems;Tyla;Ayra Starr;Asake;CKay;Amaarae;Fally Ipupa;Koffi Olomidé;Papa Wemba;Youssou N'Dour;Salif Keita;Ali Farka Touré;Amadou & Mariam;Cesária Évora;Tinariwen;Cheb Mami;Oum Kalthoum;Fairuz;Soolking;Cheb Hasni;Saad Lamjarred;Nancy Ajram;Amr Diab;Bomba Estéreo;Karol G;Rauw Alejandro;Myke Towers;Aitana;Quevedo;Bizarrap"),
('K-pop / J-pop', "EXO;NewJeans;aespa;IVE;LE SSERAFIM;ENHYPEN;TXT;Stray Kids;ATEEZ;BABYMONSTER;KATSEYE;ILLIT;NMIXX;Kep1er;BIGBANG;Jimin;Jungkook;V (BTS);RM;Suga;j-hope;Jin (BTS);Jennie;Lisa (Blackpink);Rosé;Jisoo;IU;Taemin;Zico;Agust D;YOASOBI;Ado;Kenshi Yonezu;Official Hige Dandism;Radwimps;LiSA;One Ok Rock;X Japan;L'Arc-en-Ciel;Creepy Nuts;Fujii Kaze;Eve;Aimer;Asian Kung-Fu Generation;Hatsune Miku;Momoland;T-ara;Mamamoo;(G)I-dle;Everglow;STAYC;fromis_9;XG"),
('Classique / musiques de films', "Wolfgang Amadeus Mozart;Ludwig van Beethoven;Jean-Sébastien Bach;Frédéric Chopin;Antonio Vivaldi;Piotr Ilitch Tchaïkovski;Claude Debussy;Maurice Ravel;Erik Satie;Franz Liszt;Franz Schubert;Johannes Brahms;Richard Wagner;Giuseppe Verdi;Georges Bizet;Gioachino Rossini;Giacomo Puccini;Georg Friedrich Haendel;Joseph Haydn;Igor Stravinsky;Sergueï Rachmaninov;Dmitri Chostakovitch;Johann Strauss II;Niccolò Paganini;Camille Saint-Saëns;Hector Berlioz;Jacques Offenbach;Gabriel Fauré;Edvard Grieg;Antonín Dvořák;Gustav Mahler;Hans Zimmer;John Williams;Ennio Morricone;Danny Elfman;Howard Shore;Alan Menken;James Horner;John Barry;Nino Rota;Ludovico Einaudi;Yann Tiersen;Max Richter;Philip Glass;Ramin Djawadi;Alexandre Desplat;Koji Kondo;Nobuo Uematsu;Yoko Shimomura;Luciano Pavarotti;Maria Callas;Plácido Domingo;José Carreras;André Rieu;Lang Lang;Glenn Gould;Yo-Yo Ma;Itzhak Perlman;Gautier Capuçon;Khatia Buniatishvili;Hildur Guðnadóttir;Ludwig Göransson"),
]
R = [l.rstrip('\n').split('\t') for l in open(S + '/all.tsv', encoding='utf8')]
pop = collections.defaultdict(list)
ppl = {}
ALB = ('Albums', 'Singles')
for r in R:
    pop[f(r[5])].append(r)
    if r[3] in ('Musique FR', 'Musique Monde', 'Acteurs'): ppl[f(r[5])] = r
ids = {r[4] for r in R}
count = collections.Counter()
for l in open('src/core/sets/popArtists.ts', encoding='utf8'):
    m = re.match(r'\s*"([^"]+)": "(.+)",?\s*$', l)
    if m and m.group(1) in ids: count[f(m.group(2))] += 1
BAN = {f(x) for x in ('Jeune Lion', 'Boris Brejcha', 'Nightcore', 'Agust D', 'Damien Saez', 'Addison Rae', 'Emile et Images', 'Patrick Bruel', 'Gérard Depardieu', 'Norman')}
# autres noms d'une meme carte (deja au catalogue sous un autre nom)
ALIAS = {'bob marley the wailers': 'bob marley', 'damien saez': 'saez', 'raphael': 'raphael haroche', 'wolfgang amadeus mozart': 'wolfgang amadeus mozart', 'santana': 'carlos santana', 'dimitri vegas': 'dimitri vegas like mike', 'the eagles': 'eagles', 'lisa': 'lisa', 'heli': 'x', 'g i dle': 'g i dle', 'mickey 3d': 'mickey 3d', 'florence and the machine': 'florence welch', 'nazim': 'nazim khaled', 'emile et images': 'images', 'helena': 'helena'}
rows, skipped, seen = [], [], set()
for alb, L in (('Musique FR', FR), ('Musique Monde', MO)):
    for cat, s in L:
        for nm in [x.strip() for x in s.split(';') if x.strip()]:
            k = f(nm)
            if k in seen or k in BAN: skipped.append((nm, 'liste / retire')); continue
            seen.add(k)
            hit = ppl.get(k) or ppl.get(re.sub(r'^the ', '', k)) or ppl.get('the ' + k) or ppl.get(ALIAS.get(k, '~')) or (ppl.get(k.replace(' ', '')))
            if hit is None:
                h = [v for q, v in ppl.items() if q.replace(' ', '') == k.replace(' ', '')]
                hit = h[0] if h else None
            if hit: skipped.append((nm, hit[5] + ' / ' + hit[3])); continue
            near = [v[5] for q, v in ppl.items() if len(k) > 3 and re.search(r'(^| )' + re.escape(k) + r'( |$)', q)][:2]
            other = [f"{r[5]} ({r[3]})" for r in pop.get(k, []) if r[3] not in ALB][:2]
            alb_s = [f"{r[3]}" for r in pop.get(k, []) if r[3] in ALB][:1]
            note = '; '.join((['proche : ' + ', '.join(near)] if near else []) + (['même nom ailleurs : ' + ', '.join(other)] if other else []) + (['titre du même nom : ' + alb_s[0]] if alb_s else []))
            rows.append([cat, alb, nm, count.get(k, 0), note])
print(len(rows), 'retenus', len(skipped), 'deja la'); print('DEJA:', '; '.join(f'{a} = {b}' for a, b in skipped))
print('NOTES:', [(r[2], r[4]) for r in rows if 'proche' in r[4] or 'ailleurs' in r[4]])
json.dump(rows, open(S + '/lot1.json', 'w', encoding='utf8'), ensure_ascii=False)
wb = openpyxl.Workbook(); ws = wb.active; ws.title = 'Lot 1 Musique'
H = ['Étoiles', 'Carte', 'Album', 'Genre', 'Titres déjà en jeu', 'Remarque', 'Priorité']
doc = [l for l in open('C:/Users/soeti/Desktop/cardgamepriv/docs/chantiers/coherence-themes.md', encoding='utf8') if l.startswith('- **Musique')]
doc = ' ' + f(' , '.join(l for l in doc)) + ' '
BIG = {f(x) for x in "Kurt Cobain;Mick Jagger;Jungkook;Jimin;V (BTS);Jennie;Rosé;Lisa (Blackpink);Wolfgang Amadeus Mozart;Ludwig van Beethoven;Jean-Sébastien Bach;Frédéric Chopin;Antonio Vivaldi;Luciano Pavarotti;Maria Callas;Frank Ocean;Tyler, the Creator;Lil Baby;Playboi Carti;Central Cee;Martin Garrix;Marshmello;Alan Walker;Kygo;Fatboy Slim;The Chemical Brothers;Moby;Massive Attack;Björk;Miles Davis;Billie Holiday;B.B. King;Lionel Richie;Diana Ross;Donna Summer;Tina Turner;Rod Stewart;Santana;Rosalía;Maná;Youssou N'Dour;Oum Kalthoum;EXO;IVE;YOASOBI;Ado;Hatsune Miku;Demi Lovato;Jason Derulo;Meghan Trainor;Chappell Roan;Tate McRae;Benson Boone;Hozier;Lenny Kravitz;Tracy Chapman;Eurythmics;Wham!;Pet Shop Boys;Blur;Supertramp;Sex Pistols;The Smiths;Joy Division;New Order;Janet Jackson;Robert Johnson;Coolio;Nelly;Public Enemy;Mobb Deep;Take That;Dolly Parton;Koba;Christophe Willem;Amir;Santa;Helena;Hoshi;Zaho;Trust;Sinsemilia;Mickey 3D;Pierre Perret;Michel Legrand;Vladimir Cosma;Luis Mariano;Triangle des Bermudes;L2B;La Rvfleuze;Favé;Ziak;1PLIKÉ140;Yamê;Saez;Matmatah;Bérurier Noir;2Be3;Larusso;Helmut Fritz;K-Maro;Mike Brant;La Compagnie créole;Licence IV;Claudio Capéo;Trois Cafés Gourmands;Cœur de pirate;Mr. Oizo;Laurent Garnier;Martin Circus;Jennifer Lopez;Pink Floyd".split(';')}
for r in rows: r.append('1' if r[3] >= 2 or f(r[2]) in BIG or (' ' + f(r[2]) + ' ') in doc else '2')
print('priorite 1 :', sum(r[5] == '1' for r in rows))
ws.append(H)
order = {}
for r in rows: order.setdefault(r[0], len(order))
rows.sort(key=lambda r: (r[5], order[r[0]]))
FILL = {1: 'D9D9D9', 2: 'C6E0B4', 3: 'BDD7EE', 4: 'D9C3F0', 5: 'FFE699', 6: 'F8B4B4'}
for r in rows: ws.append([None, r[2], r[1], r[0], r[3] or None, r[4] or None, int(r[5])])
n = ws.max_row
for c in ws[1]: c.font = Font(bold=True, color='FFFFFF'); c.fill = PatternFill('solid', fgColor='333333'); c.alignment = Alignment(horizontal='center')
for i, w in enumerate([10, 30, 16, 28, 18, 60, 10], 1): ws.column_dimensions[get_column_letter(i)].width = w
for row in ws.iter_rows(min_row=2, max_col=1):
    row[0].fill = PatternFill('solid', fgColor='FFF9DB'); row[0].alignment = Alignment(horizontal='center'); row[0].font = Font(bold=True)
dv = DataValidation(type='list', formula1='"6,5,4,3,2,1,X"', allow_blank=True); dv.error = '6 à 1, ou X pour ne pas faire la carte'; ws.add_data_validation(dv); dv.add(f'A2:A{n}')
from openpyxl.formatting.rule import CellIsRule
for k, v in FILL.items(): ws.conditional_formatting.add(f'A2:A{n}', CellIsRule(operator='equal', formula=[str(k)], fill=PatternFill('solid', bgColor=v)))
ws.freeze_panes = 'C2'; ws.auto_filter.ref = f'A1:G{n}'
h = wb.create_sheet('Mode d’emploi')
for t in ['Colonne A : tape les étoiles, 6 à 1 (liste déroulante). X = on ne fait pas la carte. Vide = pas décidé, la carte attend.', '« Titres déjà en jeu » : nombre de chansons et d’albums de l’artiste déjà dans le jeu (au moins, si l’artiste est connu).', 'Priorité 1 = les plus gros oublis, en haut. Priorité 2 = en plus, si tu veux (tu peux t’arrêter avant).', 'Tu peux trier, filtrer, ajouter une ligne en bas (Étoiles, Carte, Album, Genre).', 'Enregistre, ferme Excel, puis dis à Claude « lot 1 rempli ».']: h.append([t])
h.column_dimensions['A'].width = 120
c = {}
h2 = wb.create_sheet('Compteur'); h2.append(['Étoiles', 'Cartes'])
for k in (6, 5, 4, 3, 2, 1): h2.append([k, f"=COUNTIF('Lot 1 Musique'!A2:A2000,{k})"])
h2.append(['X', "=COUNTIF('Lot 1 Musique'!A2:A2000,\"X\")"])
wb.save(OUT)
