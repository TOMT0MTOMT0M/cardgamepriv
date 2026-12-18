"""(24/11) BASE « ETOILES » DE HUGO → couche de catalogue src/core/sets/etoiles.ts (GÉNÉRÉ, ne pas éditer à la main).

La base maître de Hugo (donnees/base/Etoiles-8.xlsx, feuille « Cartes » : Nom | Étoiles | Thème | Sous-thème | Id) est
comparée au catalogue INSTALLÉ sans cette couche (scripts/dump-catalogue.mts --raw). Ce qui diffère devient la couche,
appliquée en dernier par installCatalog (themesCore.ts) — partout à la fois : jeu, serveur, tests, labo :
  - étoiles, noms, sous-thèmes (déplacements, fusions d'albums) des cartes existantes — ids inchangés ;
  - nouveaux sous-thèmes (Ghibli, Singles, Yu-Gi-Oh, foot par poste, voitures par origine, lieux, Dofus, Wakfu) ;
  - nouvelles cartes (ids de la base) et leur illustration (scripts/data/etoiles-images.json, récolte) ;
  - cartes absentes de la base = retirées (doublons / alias) ; celles qui ont un double gardé à une étoile égale ou
    inférieure sont TRANSFÉRÉES à ce double chez les joueurs (migrations:remapCards), les autres purgées.
Le thème « voitures » de la base reste le groupe Voitures du World Pack (pas de 6e booster).
Les Bébous / KCDQ (sets écrits à la main) ne sont pas pris ici.

  npx esbuild scripts/dump-catalogue.mts --bundle --platform=node --format=esm --outfile=.cache/dump-catalogue.mjs
  node .cache/dump-catalogue.mjs .cache/catalogue-brut.json --raw
  python scripts/make-etoiles.py .cache/catalogue-brut.json
"""
import json, os, re, sys, unicodedata, collections, openpyxl
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = os.path.join(ROOT, 'donnees', 'base', 'Etoiles-8.xlsx')
IMAGES = os.path.join(ROOT, 'scripts', 'data', 'etoiles-images.json')
OUT = os.path.join(ROOT, 'src', 'core', 'sets', 'etoiles.ts')
_ROMAJI_TS = os.path.join(ROOT, 'src', 'core', 'sets', 'renomRomaji.ts')
ROMAJI = set(re.findall(r'^  "([^"]+)":', open(_ROMAJI_TS, encoding='utf-8').read(), re.M)) if os.path.exists(_ROMAJI_TS) else set()


def romaji_fold(s):
    return re.sub(r'oo|ou', 'o', re.sub(r'uu', 'u', s.lower()))
R = ['', 'common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'secret']
THEME = {'voitures': 'monde'}
# (03/12, v3.0.21) curation par-dessus la base : cartes que la base range ailleurs mais qui RESTENT dans leur album actuel.
# James Joyce : passé en Acteurs à la main (v3.0.16), la base le remettait en Musique Monde à chaque régénération (v3.0.18).
KEEP_SUB = {'pop-james-joyce'}
# nouveaux sous-thèmes : libellé, code, groupe, libellé anglais
NEW_SUBS = {
    'ghibli': ('Studio Ghibli', 'GHI', 'films', 'Studio Ghibli'),
    'single': ('Singles', 'SGL', 'musique', 'Singles'),
    'yugioh': ('Yu-Gi-Oh', 'YGO', 'anime', 'Yu-Gi-Oh'),
    'football-attaquants': ('Football — Attaquants', 'FAT', 'foot', 'Football — Forwards'),
    'football-milieux': ('Football — Milieux', 'FMI', 'foot', 'Football — Midfielders'),
    'football-defenseurs': ('Football — Défenseurs', 'FDE', 'foot', 'Football — Defenders'),
    'football-gardiens': ('Football — Gardiens', 'FGA', 'foot', 'Football — Goalkeepers'),
    'football-entraineurs': ('Football — Entraîneurs', 'FEN', 'foot', 'Football — Managers'),
    'lieux': ('Pays, régions & départements', 'PAY', 'lieux', 'Countries & French regions'),
    'voitures-europeennes': ('Voitures européennes', 'VOE', 'voitures', 'European cars'),
    'voitures-americaines': ('Voitures américaines', 'VOA', 'voitures', 'American cars'),
    'voitures-asiatiques': ('Voitures asiatiques', 'VAS', 'voitures', 'Asian cars'),
    'jv-dofus': ('Dofus', 'DOF', 'jeux-video', 'Dofus'),
    'jv-wakfu': ('Wakfu', 'WAK', 'jeux-video', 'Wakfu'),
    'parasite-film': ('Parasite (film)', 'PAF', 'films', 'Parasite (film)'),
    # (lot 7) le groupe doit exister dans le thème : Fruits & légumes avec la nourriture, Transports avec les voitures
    # 'fruits-legumes' (Fruits & légumes) : réuni aux Fromages dans « Marché & terroir » le 15/12
    'transports': ('Transports', 'TRN', 'voitures', 'Transport'),
    # (v2.1.62) futures cartes : nouveaux albums
    'jv-bloodborne': ('Bloodborne', 'BDB', 'jeux-video', 'Bloodborne'),
    'very-bad-trip': ('Very Bad Trip', 'VBT', 'films', 'The Hangover'),
    'le-monde-incroyable-de-gumball': ('Le Monde incroyable de Gumball', 'GUM', 'dessins', 'The Amazing World of Gumball'),
    'mary-poppins': ('Mary Poppins', 'MPP', 'films', 'Mary Poppins'),
    'winx-club': ('Winx Club', 'WNX', 'dessins', 'Winx Club'),
    'yakari': ('Yakari', 'YKR', 'dessins', 'Yakari'),
    # (30/11) groupe « Télé » (themesCore.ts le crée), donnees/tele/
    'tele-koh-lanta': ('Koh-Lanta', 'KOH', 'tele', 'Koh-Lanta'),
    'tele-fort-boyard': ('Fort Boyard (jeu télé)', 'FBY', 'tele', 'Fort Boyard (game show)'),
    'tele-star-academy': ('Télé-crochets & Miss', 'TCR', 'tele', 'Talent shows & Miss France'),
    'tele-realite': ('Téléréalité', 'TRL', 'tele', 'Reality TV'),
    'tele-cuisine': ('Cuisine télé', 'CTV', 'tele', 'TV cooking'),
    'tele-jeux': ('Jeux télévisés', 'JTV', 'tele', 'Game shows'),
    'tele-jeunesse': ('Émissions jeunesse', 'JNS', 'tele', "Children's TV"),
    'tele-humour': ('Humour télé', 'HTV', 'tele', 'TV comedy'),
    'tele-emissions': ('Émissions & magazines', 'EMG', 'tele', 'TV shows & magazines'),
    'tele-journal': ('Info & journalistes', 'IN6', 'tele', 'News & journalists'),
    'tele-animateurs': ('Animateurs', 'ANM', 'tele', 'TV hosts'),
    'tele-chaines': ('Chaînes & télévision', 'CHN', 'tele', 'TV channels'),
    # (lot 6) albums absents
    'kingdom-manga': ('Kingdom', 'KGD', 'anime', 'Kingdom'),
    'gundam': ('Gundam', 'GDM', 'anime', 'Gundam'),
    'fate': ('Fate', 'FTE', 'anime', 'Fate'),
    'madoka-magica': ('Puella Magi Madoka Magica', 'MDK', 'anime', 'Puella Magi Madoka Magica'),
    'initial-d': ('Initial D', 'IN1', 'anime', 'Initial D'),
    'moi-moche-et-mechant': ('Moi, moche et méchant & Minions', 'MMM', 'films', 'Despicable Me & Minions'),
    'bambi': ('Bambi', 'BMB', 'films', 'Bambi'),
    'les-101-dalmatiens': ('Les 101 Dalmatiens', 'DLM', 'films', '101 Dalmatians'),
    'winnie-l-ourson': ("Winnie l'ourson", 'WNP', 'films', 'Winnie-the-Pooh'),
    'l-etrange-noel-de-m-jack': ("L'Étrange Noël de M. Jack", 'NBC', 'films', 'The Nightmare Before Christmas'),
    'kpop-demon-hunters': ('KPop Demon Hunters', 'KDH', 'films', 'KPop Demon Hunters'),
    'hazbin-hotel': ('Hazbin Hotel', 'HZB', 'dessins', 'Hazbin Hotel'),
    'k-on': ('K-On!', 'KO1', 'anime', 'K-On!'),
    'claymore': ('Claymore', 'CLY', 'anime', 'Claymore'),
    'kakegurui': ('Kakegurui', 'KKG', 'anime', 'Kakegurui'),
    'saiki-kusuo': ('Saiki Kusuo', 'SK1', 'anime', 'The Disastrous Life of Saiki K.'),
    'reborn': ('Reborn!', 'RBN', 'anime', 'Reborn!'),
    'coraline': ('Coraline', 'CRL', 'films', 'Coraline'),
    'la-planete-des-singes': ('La Planète des singes', 'PDS', 'films', 'Planet of the Apes'),
    'le-grinch': ('Le Grinch', 'GR1', 'films', 'The Grinch'),
    'marsupilami': ('Marsupilami', 'MSP', 'dessins', 'Marsupilami'),
    'wandavision': ('WandaVision', 'WDV', 'series', 'WandaVision'),
    'the-punisher': ('The Punisher', 'PNS', 'series', 'The Punisher'),
    # (15/12, Hugo) cartes à créer : licences nouvelles (les gros albums Jeux vidéo les reprennent, albumsJeux.ts)
    'jv-age-of-empires': ('Age of Empires', 'AOE', 'jeux-video', 'Age of Empires'),
    'jv-alone-in-the-dark': ('Alone in the Dark', 'AIT', 'jeux-video', 'Alone in the Dark'),
    'jv-among-us': ('Among Us', 'AMO', 'jeux-video', 'Among Us'),
    'jv-another-world': ('Another World', 'ANW', 'jeux-video', 'Another World'),
    'jv-balatro': ('Balatro', 'BLT', 'jeux-video', 'Balatro'),
    'jv-batman-arkham': ('Batman Arkham', 'BAA', 'jeux-video', 'Batman Arkham'),
    'jv-bubsy': ('Bubsy', 'BUB', 'jeux-video', 'Bubsy'),
    'jv-celeste': ('Celeste', 'CEL', 'jeux-video', 'Celeste'),
    'jv-chrono-trigger': ('Chrono Trigger', 'CHR', 'jeux-video', 'Chrono Trigger'),
    'jv-dead-by-daylight': ('Dead by Daylight', 'DAD', 'jeux-video', 'Dead by Daylight'),
    'jv-death-stranding': ('Death Stranding', 'DTH', 'jeux-video', 'Death Stranding'),
    'jv-detroit': ('Detroit: Become Human', 'DBH', 'jeux-video', 'Detroit: Become Human'),
    'jv-earthworm-jim': ('Earthworm Jim', 'EAR', 'jeux-video', 'Earthworm Jim'),
    'jv-fall-guys': ('Fall Guys', 'FAG', 'jeux-video', 'Fall Guys'),
    'jv-flashback': ('Flashback', 'FLA', 'jeux-video', 'Flashback'),
    'jv-goat-simulator': ('Goat Simulator', 'GOA', 'jeux-video', 'Goat Simulator'),
    'jv-heavy-rain': ('Heavy Rain', 'HVY', 'jeux-video', 'Heavy Rain'),
    'jv-honkai-star-rail': ('Honkai: Star Rail', 'HSR', 'jeux-video', 'Honkai: Star Rail'),
    'jv-hotline-miami': ('Hotline Miami', 'HNE', 'jeux-video', 'Hotline Miami'),
    'jv-infamous': ('inFamous', 'INI', 'jeux-video', 'inFamous'),
    'jv-infinity-nikki': ('Infinity Nikki', 'INN', 'jeux-video', 'Infinity Nikki'),
    'jv-katana-zero': ('Katana Zero', 'KAT', 'jeux-video', 'Katana Zero'),
    'jv-little-nightmares': ('Little Nightmares', 'LIN', 'jeux-video', 'Little Nightmares'),
    'jv-lords-of-the-fallen': ('Lords of the Fallen', 'LOR', 'jeux-video', 'Lords of the Fallen'),
    'jv-lucasarts': ('Classiques LucasArts', 'CLL', 'jeux-video', 'LucasArts Classics'),
    'jv-mafia': ('Mafia', 'MA1', 'jeux-video', 'Mafia'),
    'jv-marvel-rivals': ('Marvel Rivals', 'MEL', 'jeux-video', 'Marvel Rivals'),
    'jv-marvel-s-spider-man': ("Marvel's Spider-Man", 'MLS', 'jeux-video', "Marvel's Spider-Man"),
    'jv-marvel-snap': ('Marvel Snap', 'MSN', 'jeux-video', 'Marvel Snap'),
    'jv-medal-of-honor': ('Medal of Honor', 'MED', 'jeux-video', 'Medal of Honor'),
    'jv-megabonk': ('Megabonk', 'MNK', 'jeux-video', 'Megabonk'),
    'jv-mirror-s-edge': ("Mirror's Edge", 'MIE', 'jeux-video', "Mirror's Edge"),
    'jv-monkey-island': ('Monkey Island', 'MEY', 'jeux-video', 'Monkey Island'),
    'jv-ni-no-kuni': ('Ni no Kuni', 'NNK', 'jeux-video', 'Ni no Kuni'),
    'jv-oddworld': ('Oddworld', 'ODD', 'jeux-video', 'Oddworld'),
    'jv-okami': ('Okami', 'OKA', 'jeux-video', 'Okami'),
    'jv-omori': ('Omori', 'OMO', 'jeux-video', 'Omori'),
    'jv-ori': ('Ori', 'ORI', 'jeux-video', 'Ori'),
    'jv-peak': ('PEAK', 'PAK', 'jeux-video', 'PEAK'),
    'jv-pokemon-tcg-pocket': ('Pokémon TCG Pocket', 'PTP', 'jeux-video', 'Pokémon TCG Pocket'),
    'jv-poppy-playtime': ('Poppy Playtime', 'POP', 'jeux-video', 'Poppy Playtime'),
    'jv-psychonauts': ('Psychonauts', 'PTS', 'jeux-video', 'Psychonauts'),
    'jv-returnal': ('Returnal', 'RET', 'jeux-video', 'Returnal'),
    'jv-rockstar': ('Rockstar', 'RAR', 'jeux-video', 'Rockstar'),
    'jv-shadow-of-the-colossus': ('Shadow of the Colossus', 'SHC', 'jeux-video', 'Shadow of the Colossus'),
    'jv-shenmue': ('Shenmue', 'SHS', 'jeux-video', 'Shenmue'),
    'jv-shovel-knight': ('Shovel Knight', 'SEL', 'jeux-video', 'Shovel Knight'),
    'jv-skies-of-arcadia': ('Skies of Arcadia', 'SES', 'jeux-video', 'Skies of Arcadia'),
    'jv-slay-the-spire': ('Slay the Spire', 'STS', 'jeux-video', 'Slay the Spire'),
    'jv-sleeping-dogs': ('Sleeping Dogs', 'SLE', 'jeux-video', 'Sleeping Dogs'),
    'jv-soul-reaver': ('Soul Reaver', 'SOR', 'jeux-video', 'Soul Reaver'),
    'jv-stardew-valley': ('Stardew Valley', 'STV', 'jeux-video', 'Stardew Valley'),
    'jv-stellar-blade': ('Stellar Blade', 'STB', 'jeux-video', 'Stellar Blade'),
    'jv-super-meat-boy': ('Super Meat Boy', 'SMB', 'jeux-video', 'Super Meat Boy'),
    'jv-terraria': ('Terraria', 'TE1', 'jeux-video', 'Terraria'),
    'jv-ultrakill': ('Ultrakill', 'ULT', 'jeux-video', 'Ultrakill'),
    'jv-vampire-survivors': ('Vampire Survivors', 'VAM', 'jeux-video', 'Vampire Survivors'),
    'jv-wuthering-waves': ('Wuthering Waves', 'WUT', 'jeux-video', 'Wuthering Waves'),
    'jv-zenless-zone-zero': ('Zenless Zone Zero', 'ZZZ', 'jeux-video', 'Zenless Zone Zero'),
    'boule-et-bill': ('Boule & Bill', 'BOU', 'dessins', 'Billy & Buddy'),
    'kid-paddle': ('Kid Paddle', 'KI1', 'dessins', 'Kid Paddle'),
    # (18/12, Hugo) cartes « À créer » : licences rangées dans albumsPop.ts
    'la-panthere-rose': ('La Panthère rose', 'PNR', 'dessins', 'The Pink Panther'),
    'hello-kitty': ('Hello Kitty', 'HKT', 'dessins', 'Hello Kitty'),
    'le-muppet-show': ('Le Muppet Show', 'MPS', 'dessins', 'The Muppet Show'),
    'betty-boop': ('Betty Boop', 'BBP', 'dessins', 'Betty Boop'),
    'woody-woodpecker': ('Woody Woodpecker', 'WWP', 'dessins', 'Woody Woodpecker'),
    'calvin-et-hobbes': ('Calvin et Hobbes', 'CEH', 'dessins', 'Calvin and Hobbes'),
    'mafalda': ('Mafalda', 'MFD', 'dessins', 'Mafalda'),
    'petit-ours-brun': ('Petit Ours Brun', 'POB', 'dessins', 'Little Brown Bear'),
    'trotro': ('Trotro', 'TTR', 'dessins', 'Trotro'),
    'wallace-et-gromit': ('Wallace et Gromit', 'WEG', 'films', 'Wallace & Gromit'),
    'shaun-le-mouton': ('Shaun le mouton', 'SLM', 'films', 'Shaun the Sheep'),
    'darling-in-the-franxx': ('Darling in the Franxx', 'DFX', 'anime', 'Darling in the Franxx'),
    # (16/12, Hugo) refonte Pop : licences des cartes à créer (rangées dans albumsPop.ts)
    '20th-century-boys': ('20th Century Boys', '2CB', 'anime', '20th Century Boys'),
    'arcane': ('Arcane (série)', 'ARS', 'dessins', 'Arcane (TV series)'),
    'ashita-no-joe': ('Ashita no Joe', 'ANJ', 'anime', 'Ashita no Joe'),
    'bad-boys': ('Bad Boys', 'BAB', 'films', 'Bad Boys'),
    'bakugan': ('Bakugan', 'BAK', 'dessins', 'Bakugan'),
    'descendants': ('Descendants', 'DSC', 'series', 'Descendants'),
    'destination-finale': ('Destination finale', 'DFI', 'films', 'Final Destination'),
    'divergent': ('Divergent', 'DIV', 'films', 'Divergent'),
    'dragon-quest-dai': ('Fly', 'FLY', 'anime', 'Dragon Quest: The Adventure of Dai'),
    'gachiakuta': ('Gachiakuta', 'GAC', 'anime', 'Gachiakuta'),
    'gen-v': ('Gen V', 'GEV', 'series', 'Gen V'),
    'ginny-georgia': ('Ginny & Georgia', 'GIG', 'series', 'Ginny & Georgia'),
    'helluva-boss': ('Helluva Boss', 'HEB', 'dessins', 'Helluva Boss'),
    'high-school-musical': ('High School Musical', 'HSM', 'films', 'High School Musical'),
    'hotel-transylvanie': ('Hôtel Transylvanie', 'HOT', 'films', 'Hotel Transylvania'),
    'insidious': ('Insidious', 'INS', 'films', 'Insidious'),
    'jack-ryan': ('Jack Ryan', 'JAR', 'series', 'Jack Ryan'),
    'kagurabachi': ('Kagurabachi', 'KAG', 'anime', 'Kagurabachi'),
    'kimi-ni-todoke': ('Sawako', 'SAW', 'anime', 'Kimi ni Todoke'),
    'le-comte-de-monte-cristo': ('Le Comte de Monte-Cristo', 'LCD', 'films', 'The Count of Monte Cristo'),
    'le-diable-s-habille-en-prada': ('Le Diable s’habille en Prada', 'LDS', 'films', 'The Devil Wears Prada'),
    'le-geant-de-fer': ('Le Géant de fer', 'LGD', 'films', 'The Iron Giant'),
    'le-prince-d-egypte': ('Le Prince d’Égypte', 'LPD', 'films', 'The Prince of Egypt'),
    'les-croods': ('Les Croods', 'LEC', 'films', 'The Croods'),
    'les-mondes-de-ralph': ('Les Mondes de Ralph', 'LMD', 'films', 'Wreck-It Ralph'),
    'les-nouveaux-heros': ('Les Nouveaux Héros', 'LNH', 'films', 'Big Hero 6'),
    'les-trois-mousquetaires': ('Les Trois Mousquetaires', 'LTM', 'films', 'The Three Musketeers'),
    'magic-knight-rayearth': ('Magic Knight Rayearth', 'MKR', 'anime', 'Magic Knight Rayearth'),
    'manifest': ('Manifest', 'MAN', 'series', 'Manifest'),
    'mean-girls': ('Mean Girls', 'MEG', 'films', 'Mean Girls'),
    'medalist': ('Medalist', 'MDA', 'anime', 'Medalist'),
    'monster-high': ('Monster High', 'MOH', 'dessins', 'Monster High'),
    'my-little-pony': ('My Little Pony', 'MLP', 'dessins', 'My Little Pony'),
    'ninjago': ('Ninjago', 'NIN', 'dessins', 'Ninjago'),
    'ouran': ('Host Club : Le Lycée de la séduction', 'HCL', 'anime', 'Ouran High School Host Club'),
    'paddington': ('Paddington', 'PAD', 'films', 'Paddington'),
    'pitch-perfect': ('Pitch Perfect', 'PIP', 'films', 'Pitch Perfect'),
    'scary-movie': ('Scary Movie', 'SCM', 'films', 'Scary Movie'),
    'shadowhunters': ('Shadowhunters', 'SHA', 'series', 'Shadowhunters'),
    'terrifier': ('Terrifier', 'TER', 'films', 'Terrifier'),
    'the-amazing-digital-circus': ('The Amazing Digital Circus', 'TAD', 'dessins', 'The Amazing Digital Circus'),
    'the-gentlemen-serie': ('The Gentlemen (série)', 'TGS', 'series', 'The Gentlemen (TV series)'),
    'the-haunting-of-hill-house': ('The Haunting of Hill House', 'THO', 'series', 'The Haunting of Hill House'),
    'the-originals': ('The Originals', 'TOR', 'series', 'The Originals'),
    'the-penguin': ('The Penguin', 'THP', 'series', 'The Penguin'),
    'tous-en-scene': ('Tous en scène', 'TES', 'films', 'Sing'),
    'two-and-a-half-men': ('Mon oncle Charlie', 'MOC', 'series', 'Two and a Half Men'),
    'vagabond': ('Vagabond', 'VAG', 'anime', 'Vagabond'),
    'wicked': ('Wicked', 'WIC', 'films', 'Wicked'),
    # (15/12, Hugo) tri du thème Monde : albums réunis ou nouveaux (les albums à titre unique gardent leur id)
    # (15/12, Hugo) regroupés ensuite : Îles → Mers, îles & lacs ; villes hors Europe → Villes du monde ; boissons
    # énergisantes → Boissons ; Fromages + Fruits & légumes → Marché & terroir ; Chefs → Plats français & chefs
    'villes-du-monde': ('Villes du monde', 'VDM', 'lieux', 'World cities'),
    'chiens-chats': ('Chiens & chats', 'CHT', 'animaux', 'Dogs & cats'),
    'marche-terroir': ('Marché & terroir', 'MTR', 'nourriture', 'Market & local produce'),
    'espace': ('Espace', 'ESA', 'nature', 'Space'),
    'arbres-fleurs': ('Arbres & fleurs', 'ABF', 'nature', 'Trees & flowers'),
    # album existant : nouveau libellé seulement (même id, même titre unique)
    'mers-fleuves-lacs': ('Mers, îles & lacs', 'MFL', 'lieux', 'Seas, islands & lakes'),
    'plats-francais': ('Plats français & chefs', 'PFR', 'nourriture', 'French dishes & chefs'),
    # (15/12, Hugo) Sport : petits albums regroupés dans le plus gros (même id, nouveau libellé)
    'ski-de-fond': ('Ski nordique & biathlon', '', 'glisse', 'Nordic skiing & biathlon'),
    'snowboard': ('Freestyle & snowboard', '', 'glisse', 'Freestyle & snowboard'),
    'patinage-artistique': ('Sports de glace', '', 'glisse', 'Ice sports'),
    'skateboard': ('Glisse & sports extrêmes', '', 'glisse', 'Board & extreme sports'),
    'escalade': ('Montagne & escalade', '', 'glisse', 'Mountaineering & climbing'),
    'aviron': ('Sports nautiques', '', 'olympiques', 'Water sports'),
    'hippisme': ('Équitation & hippisme', '', 'olympiques', 'Equestrian & horse racing'),
    'triathlon': ('Autres disciplines olympiques', '', 'olympiques', 'Other Olympic sports'),
    'judo': ('Arts martiaux & escrime', '', 'combat', 'Martial arts & fencing'),
    'badminton': ('Autres sports de raquette', '', 'raquettes', 'Other racket sports'),
    'cricket': ('Autres sports collectifs', '', 'collectifs', 'Other team sports'),
    'auto-moto': ('Écuries, courses & circuits', '', 'meca', 'Teams, races & circuits'),
    'billard-snooker': ('Billard, fléchettes & boules', '', 'precision', 'Billiards, darts & bowls'),
    'force-fitness': ('Force & fitness', 'FOF', 'olympiques', 'Strength & fitness'),
    'esport-jeux-de-combat': ('Esport — Autres jeux', '', 'esport', 'Esports — Other games'),
    'esport-clubs': ('Esport — Clubs & tournois', '', 'esport', 'Esports — Clubs & tournaments'),
    'trophees': ('Compétitions & trophées', '', 'coulisses', 'Competitions & trophies'),
    'presidents-dirigeants': ('Entraîneurs & dirigeants', '', 'coulisses', 'Coaches & executives'),
    'commentateurs': ('Médias', '', 'coulisses', 'Media'),
}
# doublons sans nom commun (journal de Hugo, vérifiés à la main)
MANUAL_REMAP = {
    'spt-fc-barcelona': 'spt-fc-barcelone', 'pop-majin-boo': 'pop-boo', 'pop-shen-long': 'pop-shenron',
    'jv-genshin-impact-aether-lumine': 'jv-genshin-impact-voyageur-aether', 'jv-genshin-impact-childe-tartaglia': 'jv-genshin-impact-tartaglia',
    'jv-genshin-impact-wanderer-genshin': 'jv-genshin-impact-nomade-wanderer',
    # (15/12) tri Monde : même parc, mêmes étoiles
    'geo-portaventura': 'geo-portaventura-world',
    # (v2.1.49) audit de cohérence
    'spt-liverpool-f-c': 'spt-liverpool-football-club',
    'spt-chelsea-football-club': 'spt-chelsea-f-c',
    'spt-everton-football-club': 'spt-everton-f-c',
    'spt-aston-villa-football-club': 'spt-aston-villa-f-c',
    'spt-bayern-munich': 'spt-fc-bayern-munich',
    'spt-afc-ajax': 'spt-ajax-amsterdam',
    'spt-club-atletico-boca-juniors': 'spt-boca-juniors',
    'spt-feyenoord-rotterdam': 'spt-feyenoord',
    'spt-hamburger-sv': 'spt-hambourg-sv',
    'spt-galatasaray-sk': 'spt-galatasaray-s-k',
    'spt-fc-internazionale-milano': 'spt-inter-milan',
    'spt-atletico-madrid': 'spt-club-atletico-de-madrid',
    'spt-association-sportive-de-monaco-football-club': 'spt-as-monaco-fc',
    'spt-football-club-des-girondins-de-bordeaux': 'spt-fc-girondins-de-bordeaux',
    'spt-fc-nantes': 'spt-football-club-de-nantes',
    'spt-aj-auxerre': 'spt-association-de-la-jeunesse-auxerroise',
    'spt-fc-lorient': 'spt-football-club-de-lorient',
    'spt-athletic-club-ajaccien': 'spt-ac-ajaccio',
    'spt-amiens-sc': 'spt-amiens-sporting-club',
    'spt-lb-chateauroux': 'spt-la-berrichonne-de-chateauroux',
    'spt-football-club-de-metz': 'spt-fc-metz',
    'spt-england-national-football-team': 'spt-equipe-de-angleterre',
    'spt-germany-national-football-team': 'spt-equipe-de-allemagne',
    'spt-italy-national-football-team': 'spt-equipe-de-italie',
    'spt-equipe-d-argentine-de-football': 'spt-equipe-de-argentine',
    'spt-equipe-de-france-de-football': 'spt-equipe-de-france',
    'spt-equipe-de-cote-d-ivoire-de-football': 'spt-equipe-de-cote-d-ivoire',
    'spt-alexander-ovechkin': 'spt-aleksandr-ovetchkine',
    'spt-robert-orr': 'spt-bobby-orr',
    'spt-robert-hull': 'spt-bobby-hull',
    'spt-joe-sakic': 'spt-joseph-sakic',
    'spt-stephen-yzerman': 'spt-steve-yzerman',
    'spt-dani-pedrosa': 'spt-daniel-pedrosa',
    'spt-alexander-vinokourov': 'spt-alexandre-vinokourov',
    'spt-marvelous-marvin-hagler': 'spt-marvin-hagler',
    'spt-miguel-angel-cotto': 'spt-miguel-cotto',
    'spt-buster-douglas': 'spt-james-douglas',
    'spt-emmanuel-steward': 'spt-emanuel-steward',
    'spt-muriel-hurtis-houairi': 'spt-muriel-hurtis',
    'spt-yuliya-yefimova': 'spt-yuliya-efimova',
    'spt-louis-williams': 'spt-lou-williams',
    'spt-endene-miyem': 'spt-nwal-endene-miyem',
    'spt-timur-dibirov': 'spt-timour-dibirov',
    'spt-camille-ayglon-saurina': 'spt-camille-ayglon',
    'spt-bruno-rezende': 'spt-bruno-mossa-de-rezende',
    'spt-philip-dalhausser': 'spt-phil-dalhausser',
    'spt-uli-hoeness-athlete': 'spt-uli-hoeness',
    'geo-desert-du-sahara': 'geo-sahara',
    'geo-parc-national-de-yellowstone': 'geo-parc-de-yellowstone',
    'geo-big-ben-palais-de-westminster': 'geo-big-ben',
    'geo-ile-d-alcatraz': 'geo-alcatraz',
    'geo-golden-gate-bridge': 'geo-golden-gate',
    'geo-pompei-le-vesuve': 'geo-pompei',
    'geo-angkor-vat': 'geo-angkor-wat',
    'geo-hollywood-sign': 'geo-lettres-hollywood',
    'geo-washington-d-c': 'geo-washington',
    'geo-new-york-city': 'geo-new-york',
    'geo-marrakesh': 'geo-marrakech',
    'miam-spaghetti-alla-carbonara': 'miam-pates-carbonara',
    'miam-nems-croustillants': 'miam-nems',
    'miam-pho-vietnamien': 'miam-pho',
    'miam-rouleau-de-printemps': 'miam-rouleaux-de-printemps',
    'miam-la-vache-qui-rit': 'miam-vache-qui-rit',
    'miam-haribo-dragibus': 'miam-dragibus',
    'miam-haribo-fraise-tagada': 'miam-tagada',
    'pop-le-mandalorien': 'pop-din-djarin',
    'pop-invincible': 'pop-mark-grayson',
    'pop-jaime-reyes': 'pop-blue-beetle',
    'pop-oob': 'pop-oub',
    'pop-kyabe': 'pop-cabba',
    'pop-m-satan': 'pop-mister-satan',
    'pop-jinzouningen-16-gou': 'pop-c-16',
    'pop-daishinkan': 'pop-grand-pretre',
    'pop-carue': 'pop-karoo',
    'pop-the-skull-knight': 'pop-chevalier-squelette',
    'pop-farnese-de-vandimion': 'pop-farnese',
    'pop-tous-les-cris-les-sos': 'pop-tous-les-cris-les-s-o-s',
    'pop-sos-d-un-terrien-en-detresse': 'pop-s-o-s-d-un-terrien-en-detresse',
    'pop-a-w-a': 'pop-awa',
    # (01/12) audit de cohérence
    'pop-wankil-studio': 'pop-wankil',
}

# (01/12) déjà remboursée (REFUND_30_11, convex/purgedCards.ts) : reste retirée sans transfert, même si sa jumelle a baissé
NO_REMAP = {'spt-yuliya-yefimova', 'geo-valence', 'zoo-marguerite',  # (15/12) Valence du Venezuela ≠ Valence (Espagne), Marguerite (poisson) ≠ fleur
   
            # (15/12) tri Monde : même nom qu'une carte d'un autre thème (ville de Salé ≠ « Salé » de la Pop…) : remboursées
            'geo-sale', 'geo-samara', 'zoo-ablette', 'zoo-sanglier'}
# (v2.1.49) étoiles égales dans la base, seules les étoiles d'import (catalogue brut) diffèrent : transfert sans cadeau
SAME_STARS = {'spt-bayern-munich', 'pop-wankil-studio'}
# (01/12, Hugo : « n'y touche plus ») étoiles Warcraft FIGÉES : aucun audit ni import ne les change sans sa demande explicite
WARCRAFT_FIGEES = {
    'aile-de-mort': 6, 'tyrande-murmevent': 4, 'sylvanas': 5, 'thrall': 5, 'anduin-wrynn': 3, 'alexstrasza': 4,
    'kil-jaeden': 4, 'archimonde': 4, 'lames-de-guerre-d-azzinoth': 4, 'onyxia': 4, 'sargeras': 4, 'jaina': 4, 'c-thun': 2,
    'alleria-coursevent': 3, 'ner-zhul': 3, 'vol-jin': 1, 'yogg-saron': 3, 'ysera': 3, 'garrosh': 3, 'gul-dan': 2,
    'varian': 3, 'malygos': 2, 'marteau-du-destin': 3, 'xal-atath': 4,
    'peon': 1, 'kael-thas': 2,  # (14/12, Hugo)
}


def fold(s):
    return re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFKD', str(s).lower()).encode('ascii', 'ignore').decode()).strip()


base = lambda n: fold(re.sub(r'\s*\(.*?\)', '', n))


def main():
    raw = json.load(open(sys.argv[1], encoding='utf-8'))
    A = {c['id']: c for c in raw['cards'] if c['theme'] != 'bebous'}
    subs = {s['id']: s for s in raw['subs']}
    wb = openpyxl.load_workbook(BASE, read_only=True)
    B = {}
    for r in list(wb['Cartes'].iter_rows(values_only=True))[1:]:
        if not r[4] or r[2] == 'bebous':
            continue
        assert r[4] not in B, f'id en double dans la base : {r[4]}'
        B[r[4]] = (str(r[0]).strip(), int(r[1]), THEME.get(r[2], r[2]), r[3])
    for k, st in WARCRAFT_FIGEES.items():
        assert B['jv-warcraft-' + k][1] == st, f'étoile Warcraft figée par Hugo : jv-warcraft-{k} doit rester {st}★'
    log = [r for r in wb['Mise à jour'].iter_rows(values_only=True) if r[0] and 'SUPPRESSION' in str(r[0]).upper()]
    imgs = json.load(open(IMAGES, encoding='utf-8')) if os.path.exists(IMAGES) else {}
    # contrôles : sous-thèmes connus, thème cohérent
    for k, (n, st, th, sb) in B.items():
        assert sb in subs or sb in NEW_SUBS, f'sous-thème inconnu {sb} ({k})'
        want = subs[sb]['theme'] if sb in subs else None
        if want and k in A:
            assert want == th, f'{k} : thème {th} ≠ {want}'
    rerate, rename, resub, add = {}, {}, {}, []
    for k, (n, st, th, sb) in B.items():
        if k in A:
            a = A[k]
            # (v2.1.17, Hugo) les Merveilles ne sont plus secrètes : la base les note 6★, elles le deviennent
            if R[st] != a['rarity']:
                rerate[k] = R[st]
            # (06/12) noms japonais à l'européenne (renomRomaji.ts) : la base garde « Tanjirou », le catalogue dit « Tanjiro »
            # — même nom, pas un renommage (sinon la couche Etoiles remettrait l'écriture japonaise)
            if n != a['name'] and not (k in ROMAJI and romaji_fold(n) == romaji_fold(a['name'])):
                rename[k] = n
            if sb != a['sub'] and k not in KEEP_SUB:
                resub[k] = sb
        else:
            im = imgs.get(k) or {}
            add.append((sb, k, n, st, im.get('file', ''), im.get('art', '')))
    gone = [k for k in A if k not in B]
    # albums déplacés EN ENTIER (Chansons → Singles, Pays / Régions / Départements → lieux…) : une ligne par album au lieu
    # d'une par carte (catalogue plus léger : ~3 500 lignes de moins)
    by_sub = collections.defaultdict(set)
    for k in A:
        if k in B:
            by_sub[A[k]['sub']].add(B[k][3])
    submove = {o: next(iter(d)) for o, d in by_sub.items() if len(d) == 1 and next(iter(d)) != o}
    resub = {k: v for k, v in resub.items() if submove.get(A[k]['sub']) != v}
    # doublons gardés : journal (« doublon de X »), même nom (même album si le nom porte une précision), à la main
    byfull, bybase = collections.defaultdict(list), collections.defaultdict(list)
    for k, (n, *_rest) in B.items():
        byfull[fold(n)].append(k)
        bybase[base(n)].append(k)
    remap, purge = {}, []
    for k in gone:
        a = A[k]
        c = []
        if k in MANUAL_REMAP:
            c = [MANUAL_REMAP[k]]
        for r in log:
            if not c and r[3] == k:
                m = re.search(r'doublon de (.+?) \d★', str(r[1]))
                if m:
                    c = byfull.get(fold(m.group(1))) or bybase.get(base(m.group(1)), [])
                elif 'gard' in str(r[1]):
                    c = [x for x in bybase.get(base(a['name']), []) if B[x][3] == 'paralympiques']
        if not c:
            c = [x for x in bybase.get(base(a['name']), []) if x != k]
            if '(' in a['name']:
                c = [x for x in c if B[x][3] == a['sub']]
            if len(c) > 1:
                c = [x for x in c if B[x][2] == a['theme']] or c
        # transfert seulement vers une carte d'étoiles égales ou inférieures (jamais un cadeau d'étoiles)
        if k not in NO_REMAP and len(c) == 1 and (k in SAME_STARS or B[c[0]][1] <= R.index(a['rarity'])):
            remap[k] = c[0]
        purge.append(k)
    # nouveaux sous-thèmes : à la place du sous-thème qui leur donne le plus de cartes, sinon dans l'ordre alphabétique
    origin = collections.defaultdict(collections.Counter)
    for k, sb in resub.items():
        origin[sb][A[k]['sub']] += 1
    order = [s['id'] for s in raw['subs']]
    new_subs = []
    for sid, (label, code, group, en) in NEW_SUBS.items():
        if sid in subs:  # (15/12) album existant : nouveau libellé (appliqué par applyEtoiles, code inchangé)
            new_subs.append((subs[sid]['theme'], sid, label, subs[sid].get('code', code), group, '', en))
            continue
        th = next(B[k][2] for k in B if B[k][3] == sid)
        if origin[sid]:
            at = min((o for o in origin[sid]), key=order.index)
        else:
            same = [s for s in raw['subs'] if s['theme'] == th and s['group'] == group and fold(s['label']) > fold(label)]
            at = same[0]['id'] if same else ''
        new_subs.append((th, sid, label, code, group, at, en))
    # albums vidés par la base (fusions) : retirés de l'affichage
    left = collections.Counter(B[k][3] for k in B)
    emptied = sorted(s for s in {A[k]['sub'] for k in A} if not left.get(s))
    js = lambda v: json.dumps(v, ensure_ascii=False)
    o = ['/**',
         ' * COUCHE « ETOILES » (base maître de Hugo) — GÉNÉRÉ par scripts/make-etoiles.py depuis donnees/base/Etoiles-8.xlsx.',
         ' * Ne pas éditer à la main : modifier la base, relancer le script. Appliquée en dernier par installCatalog (themesCore.ts).',
         f' * {len(rerate)} étoiles · {len(rename)} noms · {len(submove)} albums déplacés · {len(resub)} cartes déplacées · {len(add)} nouvelles cartes · {len(purge)} retirées ({len(remap)} transférées à leur double)',
         ' */',
         "import type { CatalogRarity } from './themesCore';",
         '',
         "export type EtoilesTheme = 'gaming' | 'pop' | 'sport' | 'monde';",
         '/** [thème, id, libellé, code, groupe, inséré avant ce sous-thème (\'\' : à la fin), libellé anglais] */',
         'export const ETOILES_SUBS: ReadonlyArray<readonly [EtoilesTheme, string, string, string, string, string, string]> = [']
    o += [f'  {js(list(s))},' for s in new_subs]
    o += ['];', '/** albums vidés par les fusions : retirés de l\'affichage */', f'export const ETOILES_EMPTIED: readonly string[] = {js(emptied)};', '']
    o += ['export const ETOILES_RERATE: Readonly<Record<string, CatalogRarity>> = {']
    o += [f'  {js(k)}: {js(v)},' for k, v in sorted(rerate.items())]
    o += ['};', '', 'export const ETOILES_RENAME: Readonly<Record<string, string>> = {']
    o += [f'  {js(k)}: {js(v)},' for k, v in sorted(rename.items())]
    o += ['};', '', '/** albums déplacés en entier : toutes leurs cartes vont dans ce sous-thème */', 'export const ETOILES_SUBMOVE: Readonly<Record<string, string>> = {']
    o += [f'  {js(k)}: {js(v)},' for k, v in sorted(submove.items())]
    o += ['};', '', '/** cartes déplacées une à une (en plus des albums entiers) */', 'export const ETOILES_RESUB: Readonly<Record<string, string>> = {']
    o += [f'  {js(k)}: {js(v)},' for k, v in sorted(resub.items())]
    o += ['};', '', '/** cartes retirées (doublons / alias) : catalogue, et collections par migrations:purgeCards */',
          f'export const ETOILES_PURGE: readonly string[] = {js(sorted(purge))};', '',
          '/** doublons : la carte retirée → la carte gardée, transférée chez les joueurs AVANT la purge (migrations:remapCards) */',
          'export const ETOILES_REMAP: Readonly<Record<string, string>> = {']
    o += [f'  {js(k)}: {js(v)},' for k, v in sorted(remap.items())]
    o += ['};', '', "/** nouvelles cartes : [sous-thème, id, nom, étoiles 1-6, fichier ('' = design typographique), 'c' | 'i' | ''] */",
          "export const ETOILES_ADD: ReadonlyArray<readonly [string, string, string, number, string, '' | 'c' | 'i']> = ["]
    o += [f'  {js(list(r))},' for r in add]
    o += ['];', '']
    open(OUT, 'w', encoding='utf-8', newline='\n').write('\n'.join(o))
    print(f'{OUT} : {len(rerate)} étoiles, {len(rename)} noms, {len(submove)} albums déplacés en entier, {len(resub)} cartes déplacées une à une, {len(add)} ajouts '
          f'({sum(1 for r in add if r[4])} avec image), {len(purge)} retirées dont {len(remap)} transférées, '
          f'{len(new_subs)} nouveaux albums, {len(emptied)} albums vidés')


if __name__ == '__main__':
    main()
