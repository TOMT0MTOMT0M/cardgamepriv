import openpyxl, collections, sys
P = 'C:/Users/soeti/Desktop/cardgamepriv/donnees/oublis/lot-1-musique.xlsx'
G = {
6: "Aya Nakamura;GIMS;SDM;Tiakola;Werenoi;Hamza;Freeze Corleone;Vitaa;Slimane;Christophe Maé;Calogero;Pascal Obispo;Louane;Grand Corps Malade;Magic System;Psy 4 de la Rime;David Guetta;DJ Snake;Bob Sinclar;Jean-Michel Jarre;Kavinsky;Les Enfoirés;Keen'V;Khaled;Rihanna;Taylor Swift;Lady Gaga;Ariana Grande;Adele;Katy Perry;Selena Gomez;Dua Lipa;Billie Eilish;Mariah Carey;Whitney Houston;Jennifer Lopez;George Michael;Spice Girls;Lana Del Rey;P!nk;Olivia Rodrigo;Sabrina Carpenter;The Beatles;The Rolling Stones;Pink Floyd;Coldplay;Depeche Mode;The Cure;Radiohead;Oasis;Muse;Dire Straits;Sting;The Police;Gorillaz;Scorpions;Travis Scott;Post Malone;Nicki Minaj;21 Savage;Ice Cube;Lil Nas X;DMX;Prince;Marvin Gaye;Aretha Franklin;Ray Charles;Alicia Keys;Usher;Frank Ocean;Amy Winehouse;Avicii;Skrillex;Tina Turner;Kurt Cobain;Wolfgang Amadeus Mozart;Ludwig van Beethoven;Hans Zimmer;Robbie Williams",
5: "Alpha Wann;Josman;Lorenzo;Théodora;Fonky Family;1PLIKÉ140;Ziak;La Rvfleuze;L2B;Triangle des Bermudes;Wejdene;Amir;Roch Voisine;Tal;Zaho;Zaho de Sagazan;Pierre Garnier;Juliette Armanet;Santa;Corneille;Larusso;Christophe Willem;Cœur de pirate;Mike Brant;La Compagnie créole;Trois Cafés Gourmands;Trust;Gesaffelstein;Favé;2Be3;K-Maro;Helmut Fritz;Chappell Roan;Tate McRae;Benson Boone;Demi Lovato;Jason Derulo;Meghan Trainor;Janet Jackson;Wham!;Mika;Kelly Clarkson;Hozier;Lionel Richie;Diana Ross;Donna Summer;Gloria Gaynor;Bonnie Tyler;Dolly Parton;The Who;Duran Duran;The Clash;Genesis;Peter Gabriel;INXS;Blur;Supertramp;Tears for Fears;Eurythmics;Joy Division;The Smiths;Sex Pistols;Santana;Lenny Kravitz;Tracy Chapman;Björk;Mick Jagger;Tyler, the Creator;Lil Baby;Young Thug;Central Cee;Playboi Carti;DJ Khaled;Nelly;Eazy-E;Coolio;Mobb Deep;SZA;Jamiroquai;Miles Davis;Billie Holiday;B.B. King;Tiësto;Marshmello;Martin Garrix;Alan Walker;Kygo;Fatboy Slim;Rosalía;Jungkook;Jimin;V (BTS);Jennie;Lisa (Blackpink);Rosé;Hatsune Miku;Johann;Jean-Sébastien Bach;Frédéric Chopin;Antonio Vivaldi;John Williams;Luciano Pavarotti;Maria Callas;Jessie J;Michel Legrand;Alice Cooper",
4: "Yamê;Helena;Hoshi;Licence IV;Claudio Capéo;Pierre Perret;Mickey 3D;Vladimir Cosma;Saez;Matmatah;Luis Mariano;Laurent Garnier;Mr. Oizo;Take That;Leona Lewis;Carrie Underwood;Bebe Rexha;Zedd;Lizzo;Jason Mraz;Rod Stewart;Sade;Sugababes;Yes;King Crimson;Electric Light Orchestra;Pet Shop Boys;New Order;Madness;Poison;The Kinks;Frank Zappa;Lou Reed;Jeff Buckley;Sheryl Crow;Massive Attack;Mike Oldfield;Rick Ross;Big Sean;Public Enemy;Lupe Fiasco;Otis Redding;The Platters;John Coltrane;Muddy Waters;The Chemical Brothers;Moby;Cascada;Oum Kalthoum;Youssou N'Dour;EXO;NewJeans;aespa;IVE;YOASOBI;Ado;Mano Negra;Sinsemilia;Fat Joe",
3: "Bérurier Noir;Luke;Martin Circus;Jessica Simpson;Christina Perri;Carole King;Jethro Tull;The Jam;Travis;Incubus;Stevie Ray Vaughan;Wings;Ashanti;Dionne Warwick;George Benson;Howlin' Wolf;Robert Johnson;Tony Bennett;Maná;Kenshi Yonezu;John Barry",
}
S = {}
for k, v in G.items():
    for n in v.split(';'):
        assert n not in S, n
        S[n] = k
wb = openpyxl.load_workbook(P); ws = wb['Lot 1 Musique']
assert not any(r[0].value for r in ws.iter_rows(min_row=2)), 'Hugo a deja note'
rows = [[c.value for c in r] for r in ws.iter_rows(min_row=2) if r[6].value == 1]
miss = [r[1] for r in rows if r[1] not in S]; extra = set(S) - {r[1] for r in rows}
print('sans note', miss, 'en trop', extra)
if miss: sys.exit(1)
ws.delete_rows(len(rows) + 2, ws.max_row)
ws.delete_cols(7)
for i, r in enumerate(sorted(rows, key=lambda r: (r[2] != 'Musique FR', -S[r[1]], r[1].lower())), 2):
    r[0] = S[r[1]]
    for j in range(6): ws.cell(i, j + 1).value = r[j]
ws.auto_filter.ref = f'A1:F{len(rows) + 1}'
h = wb['Mode d’emploi']; h.delete_rows(1, 20)
for t in ['Colonne A : étoiles proposées par Claude, à corriger (6 à 1). X = on ne fait pas la carte.', 'Tu peux trier, filtrer, ajouter une ligne en bas (Étoiles, Carte, Album, Genre).', 'Enregistre, ferme Excel, puis dis à Claude « lot 1 corrigé » : il cherche les images et intègre.']: h.append([t])
wb.save(P)
c = collections.Counter(S[r[1]] for r in rows); print(len(rows), dict(c))
