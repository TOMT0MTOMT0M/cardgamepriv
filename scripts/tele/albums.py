"""Range les cartes Télé en albums (donnees/tele/albums.json {id: album}). Lancé avant installe.py ; aucune écriture ailleurs."""
import collections, json, os, re, sys, unicodedata

sys.stdout.reconfigure(encoding='utf8')
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = os.path.join(ROOT, 'donnees', 'tele')
L = {c['id']: c for c in json.load(open(os.path.join(D, 'liste.json'), encoding='utf8'))}
K = sorted(x[:-4] for x in os.listdir(os.path.join(D, 'cartes')))


def n(s):
    return re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFKD', (s or '').lower().replace('œ', 'oe')).encode('ascii', 'ignore').decode()).strip()


EM = {
    'tele-koh-lanta': "Koh-Lanta",
    'tele-fort-boyard': "Fort Boyard",
    'tele-star-academy': "Star Academy;Nouvelle Star;The Voice;The Voice : La Plus Belle Voix;The Voice Kids;Popstars;Danse avec les stars;La France a un incroyable talent;Mask Singer;X Factor;Graines de star;Prodiges;Miss France;Concours Miss France;Concours Eurovision de la chanson;Nouvelle École;Hit Machine;Taratata;NRJ Music Awards;Victoires de la musique;Les Victoires de la musique",
    'tele-realite': "Secret Story;Loft Story;Les Marseillais;Les Marseillais vs le Reste du monde;Les Anges;L'amour est dans le pré;Les Princes de l'amour;La Villa des cœurs brisés;La Ferme Célébrités;L'Île de la tentation;Les Ch'tis;Frenchie Shore;Les Cinquante;Mariés au premier regard;Super Nanny;Pascal, le grand frère;10 couples parfaits;Carré ViiiP;Bachelor, le gentleman célibataire;Mon incroyable fiancé;Opération séduction aux Caraïbes;Nice People;Drag Race France;The Circle France;The Island;Seul face à la nature;Les Traîtres;Loups-garous;La Bataille : La Malédiction de l'île;La Bataille des couples;Destination X : sauront-ils se repérer ?;Pékin Express;Quatre mariages pour une lune de miel;C'est du propre !;On a échangé nos mamans;Les Reines du shopping;Nouveau look pour une nouvelle vie;Maison à vendre;Recherche appartement ou maison;D&CO;Tellement vrai;Confessions intimes;Le Pensionnat de Chavagnes;Bienvenue chez nous;Bienvenue au camping;Les Reines de la route;Pawn Stars, les rois des enchères;L'Agence;Splash : Le Grand Plongeon;Le Jour où tout a basculé;Petits secrets entre voisins;Cousu main;Lego Masters;Qui veut être mon associé ?",
    'tele-cuisine': "Top Chef;Cauchemar en cuisine;Le Meilleur Pâtissier;MasterChef;Un dîner presque parfait;Voyage en cuisine;La Cuisine des mousquetaires;La Meilleure Boulangerie de France;Norbert, commis d'office;Les Carnets de Julie;Cauchemar à l'hôtel",
    'tele-jeunesse': "Club Dorothée;Les Minikeums;L'Île aux enfants;Récré A2;Tfou;TF!;KD2A;M6 Kid;Zouzous;Ludo;Disney Parade;Youpi ! L'école est finie;Bonne nuit les petits;Téléchat;Hugo Délire;C'est pas sorcier;Le Monde de Jamy;Ça cartoon;E=M6;L'École des fans;Les Jeux de 20 heures",
    'tele-humour': "Les Guignols de l'info;Groland;Le Bébête Show;LOL : qui rit, sort !;Les Nuls, l'émission;La Télé des Inconnus;Message à caractère informatif;Action discrète;SAV des émissions;Jamel Comedy Club;C'est Canteloup;On n'demande qu'à en rire;Nulle part ailleurs;Le Petit Rapporteur;Surprise sur prise !;Vidéo Gag;Le Théâtre de Bouvard;La Minute nécessaire de monsieur Cyclopède;Le Grand Journal;Le Petit Journal;Les Enfants de la télé;Le Zapping;Les Grosses Têtes;La Revue de presse;Samedi d'en rire",
    'tele-jeux': "Les Douze Coups de midi;Questions pour un champion;Qui veut gagner des millions ?;N'oubliez pas les paroles !;Intervilles;Jeux sans frontières;La Roue de la fortune;Le Juste Prix;Motus;Burger Quiz;Des chiffres et des lettres;Le Bigdil;Les Z'amours;Tournez manège !;Une famille en or;Le Maillon faible;Pyramide;Mot de passe;Affaire conclue;Tout le monde veut prendre sa place;Slam;In ze boîte;The Floor, à la conquête du sol;La Carte aux trésors;Money Drop;À prendre ou à laisser;Attention à la marche !;Ninja Warrior : Le Parcours des héros;Total Wipeout;Que le meilleur gagne;Le Grand Concours;Le Grand Concours des animateurs;100 % logique;Tout le monde a son mot à dire;Chacun son tour;N'oubliez pas votre brosse à dents;Tirage du Loto;Crésus;Guess My Age;Le Juste Prix;Combien ça coûte ?",
}
EMN = {n(x): a for a, s in EM.items() for x in s.split(';')}
NOMS = {
    'tele-jeunesse': "Jamy Gourmaud;Frédéric Courant;Sabine Quindou;Marcel;Casimir;Nounours;Nicolas et Pimprenelle;Groucha;Hugo;Ariane Carletti;François Corbier;Les Musclés;Patrick Puydebat;Jacky;Camion de C'est pas sorcier;Mac Lesggy",
    'tele-humour': "Jules-Édouard Moustic;Benoît Delépine;Gustave Kervern;Christophe Salengro;Nicolas Canteloup;Omar et Fred;Catherine et Liliane;Les Deschiens;PPD des Guignols;Super Menteur;Monsieur Sylvestre;Marionnette de Jacques Chirac;Yves Lecoq;Raphaël Mezrahi;Laurent Baffie;Vincent Dedienne;Pablo Mira;Monsieur Poulpe;Jean-Luc Lemoine;Elle est où la poulette ?;Thierry Le Luron;Chantal Lauby;Jonathan Lambert;Sophia Aram;Karl Zéro;Willy Rovelli;Issa Doumbia",
    'tele-star-academy': "Nikos Aliagas;Geneviève de Fontenay;Sylvie Tellier;Iris Mittenaere;Valérie Bègue;Élodie Gossuin;Malika Ménard;Camille Cerf;Marine Lorphelin;Sophie Thalmann;Linda Hardy;Nathalie Marquay;Rachel Legrain-Trapani;Karima Charni;Magalie Vaé;Fauve Hautot;Chris Marques;Jean-Marc Généreux;Éric Antoine;André Manoukian;Cindy Sander;Philippe Manœuvre;Georges-Alain Jones",
    'tele-realite': "Nabilla Benattia;Loana;Moundir;Stéphane Rotenberg;Karine Le Marchand;Stéphane Plaza;Valérie Damidot;Cristina Córdula;Pascal Soetens;Kalthoum Sarraï;Magali Berdah;Steevy Boulay;Adrien Laurent;Mickaël Vendetta;Afida Turner;Non mais allô quoi;Benjamin Castaldi;Anaïs Grangerac;Alexia Laroche-Joubert;Emmanuelle Rivassoux",
    'tele-cuisine': "Mercotte;Maïté;Julie Andrieu;Éloi Spinnler;Laurent Mariotte;Jean-Pierre Coffe;François-Régis Gaudry;Carinne Teyssandier;Danny Khezzar;Paul Pairet;Christian Constant",
    'tele-koh-lanta': "Denis Brogniart;Hubert Auriol;Teheiura;Moundir;Claude Dartois",
    'tele-fort-boyard': "Olivier Minne;Patrice Laffont;Cendrine Dominguez;Père Fouras;Passe-Partout;Willy Rovelli",
}
NN = {n(x): a for a, s in NOMS.items() for x in s.split(';')}
INFO = re.compile(r"journal (de|télé)|\b(info|enqu[êe]te|reportage|politique|d[ée]bat|matinale|magazine d'information)\b|JT\b", re.I)
out = {}
for i in K:
    c = L[i]
    nom, t = c['nom'], c['type']
    em = [n(x) for x in (c.get('emission') or '').split(',')]
    if t in ('chaîne', 'magazine') or nom in ('Mire de télévision', 'Télécommande', 'Téléviseur cathodique', 'ORTF'):
        a = 'tele-chaines'
    elif t == 'émission':
        g = (c.get('genre') or '') + ' ' + (c.get('desc') or '')
        a = EMN.get(n(nom)) or ('tele-jeux' if re.search(r'jeu t[ée]l|jeu t|\bjeu\b', g, re.I) else 'tele-realite' if re.search(r't[ée]l[ée][- ]?r[ée]alit', g, re.I) else 'tele-cuisine' if re.search(r'culin|cuisine', g, re.I)
                                else 'tele-jeunesse' if re.search(r'jeunesse|enfant', g, re.I) else 'tele-journal' if INFO.search(g + ' ' + nom) else 'tele-emissions')
    else:
        # l'album de SON émission d'abord pour un personnage, un objet, un candidat ; un animateur seulement s'il est cité
        a = NN.get(n(nom)) or (next((EMN[e] for e in em if e in EMN), None) if t != 'animateur' else None)
        if not a and re.search(r'Secret Story|Les Anges|Loft', c.get('emission') or ''):
            a = 'tele-realite'
        if not a:
            a = 'tele-journal' if re.search(r'journalis', c.get('desc') or '', re.I) and not re.search(r'animat|pr[ée]sentat', c.get('desc') or '', re.I) else 'tele-animateurs'
    out[i] = a
json.dump(out, open(os.path.join(D, 'albums.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0)
S = {i: json.load(open(os.path.join(D, 'notes.json')))[i] for i in K}
for a, k in collections.Counter(out.values()).most_common():
    m = [i for i in K if out[i] == a]
    print(a, k, '6★:', sum(S[i] == 6 for i in m), '|', ', '.join(L[i]['nom'] for i in m)[:700] if len(sys.argv) > 1 else '')
