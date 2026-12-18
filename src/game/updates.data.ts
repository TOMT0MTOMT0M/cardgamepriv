/**
 * MISES À JOUR (onglet #/maj, retours 06/11) — le journal des nouveautés, mois par mois, le plus récent en haut.
 * Pour ajouter une mise à jour : une entrée en tête du mois en cours (ou un nouveau mois en tête de la liste).
 * `tag` : nouveau · amélioré · corrigé.
 */

export interface UpdateEntry {
  date: string;
  title: string;
  tag: 'nouveau' | 'amélioré' | 'corrigé';
  /** (v2.0.1) grosse mise à jour : mise en avant, toujours dépliée, avec un chapeau */
  featured?: boolean;
  lead?: string;
  /** (16/12, Hugo) écran « Nouveautés » : une rangée de cartes en tête de la note (id de carte + légende), lue au moment de l'affichage */
  showcase?: { id: string; label: string }[];
  points: string[];
  /** (18/12, Hugo) note cachée jusqu'à cet instant (surprise mise en ligne d'avance) : journal et pastille l'ignorent avant */
  showFrom?: number;
}
export interface UpdateMonth {
  month: string;
  intro?: string;
  entries: UpdateEntry[];
}
/** Notes visibles à `now` (sans les entrées `showFrom` à venir, ni les mois devenus vides). */
export const visibleUpdates = (list: UpdateMonth[], now = Date.now()): UpdateMonth[] =>
  list.map((m) => ({ ...m, entries: m.entries.filter((e) => !e.showFrom || now >= e.showFrom) })).filter((m) => m.entries.length);
/** (18/12) Nouvel An : la note se montre le 31/12 à 8 h (Paris) */
export const NEW_YEAR_NOTE_AT = Date.UTC(2026, 11, 31, 7);

/**
 * `{CARTES}` dans un point = le nombre total de cartes à collectionner, lu dans le catalogue AU MOMENT DE L'AFFICHAGE
 * (src/game/views/infos.ts) : il suit les ajouts et les retraits. (12/11) Avant, il était lu au chargement de ce fichier,
 * avant l'arrivée des 4 gros thèmes : la page affichait 5 247 cartes au lieu du vrai total.
 */
export const CARDS_TOKEN = '{CARTES}';

/**
 * (retours live 6, C11) pour l'instant UN SEUL post : la V1, datée du 8 novembre 2026 — le nombre de cartes, les grosses
 * fonctionnalités, et le rythme : une grosse mise à jour par mois. Pas de fil détaillé.
 */
/**
 * Annonce du moment : à la PROCHAINE visite (une seule fois par appareil), le jeu ouvre la page des mises à jour
 * (src/game/announce.ts). Changer cet identifiant à chaque nouvelle annonce qui mérite d'être montrée d'office.
 */
// (30/11) sortie de la V3 : l'annonce « Version 3 » s'ouvre une fois chez chacun après l'écran de sortie (22 h)
// (16/12) gros patch des 4 thèmes refaits : la note « La grande refonte » s'ouvre une fois chez chacun
// (17/12) la Battle remplace Pack Battle et Battle Royale : la note s'ouvre une fois chez chacun
export const ANNOUNCE_ID = 'battle-2026-12';

export const UPDATES: UpdateMonth[] = [
  {
    month: 'Décembre 2026',
    entries: [
      {
        date: '31 déc.', title: '🎆 Nouvel An : recharge ×2 et un god pack pour 2027', tag: 'nouveau', showFrom: NEW_YEAR_NOTE_AT,
        points: [
          '⚡ Du 31 décembre à 12 h au 1er janvier à 12 h : recharge ×2 pour tout le monde, un booster toutes les 2 min 30.',
          '✨ Ton tout premier booster ouvert en 2027 est un god pack (une seule fois).',
        ],
      },
      {
        date: '18 déc.', title: '🆕 20 nouvelles cartes Pop', tag: 'nouveau',
        showcase: [
          { id: 'pop-la-panthere-rose-la-panthere-rose', label: 'La Panthère rose' },
          { id: 'pop-darling-in-the-franxx-zero-two', label: 'Zero Two' },
        ],
        points: [
          '🖍️ Cartoons classiques & dessins animés des petits : La Panthère rose (6★) et l’Inspecteur, Hello Kitty, le Muppet Show (Kermit, Miss Piggy, Fozzie), Betty Boop, Woody Woodpecker, Calvin et Hobbes, Mafalda, Petit Ours Brun, Trotro.',
          '🐑 Animation : Wallace et Gromit, Shaun le mouton.',
          '💗 Anime : action & dark fantasy : Darling in the Franxx — Zero Two (6★), Hiro, Ichigo.',
          '🎤 Musique FR : Christine and the Queens.',
          '♪ Nouvelles musiques de 6★ : le thème de Mancini pour la Panthère rose, « Kiss of Death » pour Zero Two, le jingle de Roland-Garros pour les 6★ du tennis, l’Ouverture de Dragon Quest.',
        ],
      },
      {
        date: '18 déc.', title: '🍀 Chance, courbe des prix, taille du texte', tag: 'nouveau',
        points: [
          '🍀 Succès › Chance : du plus chanceux au plus malchanceux. Tes 6★ tirées comparées à celles que les vrais taux de tes boosters promettaient, comptées à partir d’aujourd’hui (classé après 50 boosters).',
          '📈 Fiche d’une carte : la courbe de ses 20 dernières ventes au marché, avec le plus bas, le plus haut et la tendance.',
          '🔠 Profil › Paramètres › Affichage : taille du texte Normal, Grand ou Très grand, au téléphone (tout le jeu grossit).',
          '📲 Profil › Paramètres : « Installer l’app » met le jeu sur ton écran d’accueil (sur iPhone, le geste est expliqué).',
          '🖤 Au téléphone, le jeu installé s’ouvre sur le logo BÉBOU au lieu de l’ancien sachet gris.',
        ],
      },
      {
        date: '18 déc.', title: '🎯 Le compteur pity ne se dévoile plus en avance', tag: 'corrigé',
        points: ['🎯 En ×5, ×10, en booster d’événement ou en changeant de booster, le compteur pity de l’en-tête bougeait dès le clic sur « Ouvrir » : il attend de nouveau la fin de l’ouverture.'],
      },
      {
        date: '18 déc.', title: '⚙️ L’animation d’ouverture se choisit dans les Paramètres', tag: 'amélioré',
        points: ['⚙️ Le style d’ouverture des boosters (déchirure et celles gagnées avec les succès) se règle maintenant dans Profil › Paramètres, et plus dans la fiche d’un booster.'],
      },
      {
        date: '18 déc.', title: '⭐ 49 cartes changent d’étoiles', tag: 'amélioré',
        points: [
          '⭐ Légendes remontées : Senna, Fangio, Lauda, Graf, Sampras, Agassi, Coppi, Indurain et Di Stéfano passent 6★ ; Stewart, Clark, Häkkinen, Piquet et Fignon 5★ ; Kerber et Goolagong 4★.',
          '🎮 Dragon Quest : le Gluant passe 6★, Dragonlord et Zoma 5★, Erdrick 4★. Les 5 skins Hextech à 1★ rejoignent le reste de la gamme à 5★. Hawkeye, Black Widow et Star-Lord (Marvel Rivals) passent 4★.',
          '📺 Merry rejoint Pippin à 6★. Koh-Lanta : moins de 6★ (Dartois, Castel, Boucher et l’épreuve des poteaux à 5★). Friends : les seconds rôles remontent (Gunther et Janice 4★).',
          '🔁 Les cartes que tu possèdes prennent leur nouvelle étoile toutes seules.',
        ],
      },
      {
        date: '18 déc.', title: '📚 Albums : les cartes renotées sont à leur place', tag: 'corrigé',
        points: ['📚 Une carte qui avait changé d’étoiles restait rangée avec son ancien palier (une ex-2★ devenue 6★ au milieu des 2★), et les cartes ajoutées tombaient en fin d’album : chaque album est de nouveau rangé des 6★ aux 1★. Pokémon (ordre du Pokédex), Valorant, LoL et CS ne changent pas.'],
      },
      {
        date: '17 déc.', title: '🏅 Succès d’albums : chaque titre a son insigne', tag: 'amélioré',
        points: ['🏅 Les 108 titres uniques des thèmes refaits avaient un « ? » à la place de leur insigne : chacun a maintenant le sien (la Triforce, le palmier de Vice City, le sabre laser, la tour Eiffel…).'],
      },
      {
        date: '16 déc.', title: '⚔️ Battle : on voit enfin les cartes', tag: 'amélioré',
        points: [
          '🃏 Les rubans de la rediffusion font défiler les vraies cartes tirées, avec leur design, et s’arrêtent sur la meilleure de chaque booster.',
          '📦 Sous chaque joueur, le booster de la manche s’affiche carte par carte (le dernier en tête), plus seulement sa rareté.',
          '🖥️ Sur ordinateur, l’arène est plus large et les cartes plus grandes.',
        ],
      },
      {
        date: '16 déc.', title: '⚔️ Nouveau : la Battle remplace Pack Battle et Battle Royale', tag: 'nouveau', featured: true,
        lead: 'Un seul jeu pour s’affronter à l’ouverture : tout le monde ouvre la même suite de boosters, et le plus gros total d’étoiles rafle toutes les cartes. Plus besoin d’être connectés en même temps.',
        points: [
          '🎮 Jeux › Battle : en 1v1, en équipe (2v2, 3v3, 4v4) ou en chacun pour soi jusqu’à 8 joueurs.',
          '🪙 On mise des pièces (le prix des boosters en boutique) et plus ses boosters en réserve. Ta mise est bloquée dès que tu crées ou rejoins.',
          '📦 Le créateur choisit la suite (1 à 10 boosters, celui de l’événement pendant l’événement) et l’heure de départ au plus tard (1 à 24 h). Pleine avant : elle part tout de suite. À l’heure : elle part avec les joueurs présents (2 minimum, sinon tout le monde est remboursé).',
          '📺 Tu n’as pas besoin d’être là : « Ta battle est prête » t’attend dans le jeu, avec la rediffusion manche par manche et le résultat caché jusqu’à ce que tu la regardes.',
          '🤝 En équipe, le butin est partagé à parts égales. Le meilleur score de l’équipe choisit les 6★ à garder, les autres vont aux coéquipiers.',
          '🏆 Tes 6★ gagnées passent dans les Gros tirages avec la marque BATTLE, et un classement des battles (victoires, plus gros gain) est dans le lobby.',
          '🔒 Publique ou amis seulement, bouton « Revanche » à la fin, et « Défier » un ami ouvre une battle entre amis. Les Pack Battle et Battle Royale encore en attente sont annulés (rien n’avait été débité) ; tes anciennes parties restent dans Mes parties.',
        ],
      },
      {
        date: '16 déc.', title: '🎉 La grande refonte : Jeux vidéo, Monde, Sport et Pop culture', tag: 'nouveau', featured: true,
        lead: 'Les quatre thèmes ont été refaits : des centaines de nouvelles cartes, des albums regroupés par univers, de nouveaux titres uniques et une musique pour presque toutes les 6★. Tu gardes toutes tes cartes.',
        showcase: [
          { id: 'jv-final-fantasy-sephiroth', label: 'Jeux vidéo' },
          { id: 'geo-tour-eiffel', label: 'Monde' },
          { id: 'spt-zinedine-zidane', label: 'Sport' },
          { id: 'pop-sangoku', label: 'Pop culture' },
        ],
        points: [
          '🎮 Jeux vidéo : 857 nouvelles cartes et 40 gros albums par univers.',
          '🌍 Monde : 242 nouvelles cartes, albums mieux rangés et une 6★ dans chaque album.',
          '🏅 Sport : 71 nouvelles cartes de sports moins connus et 57 albums au lieu de 113.',
          '🎬 Pop culture : 240 nouvelles cartes et 34 gros albums par univers.',
          '♪ Musique des 6★ : presque toutes ont maintenant leur musique quand elles tombent — hymne de la Ligue des champions pour le foot, « Parade » des JO de Paris pour les olympiques, le thème du film culte de chaque acteur, l’OST perso des héros de jeux et d’animés, des clins d’œil pour les lieux et les voitures…',
          '📖 Le détail de chaque thème est juste en dessous.',
        ],
      },
      {
        date: '16 déc.', title: '🪶 Mode léger pour les vieux téléphones', tag: 'nouveau',
        points: [
          '📱 Nouveau réglage dans Profil › Paramètres › Affichage : le jeu va jusqu’à deux fois plus vite sur un téléphone ancien. La 3D est un peu moins fine, plus de flou derrière les menus, les décors du profil sont figés.',
          '✨ Les cartes, les raretés, les animations des 6★ et les sons ne changent pas. Coupé par défaut ; si ton téléphone rame, le jeu te le propose une fois.',
        ],
      },
      {
        date: '16 déc.', title: '🎬 Pop culture : 240 nouvelles cartes et 34 gros albums', tag: 'nouveau',
        points: [
          '📚 Les petits albums Pop culture sont regroupés en 34 gros albums par univers (« Fantasy & sagas », « Animation : Disney, DreamWorks & cie », « Horreur & frissons », « Anime classiques »…). Le nom du film ou de la série reste imprimé sur chaque carte. Tu gardes toutes tes cartes.',
          '🆕 240 nouvelles cartes et 49 nouveaux univers : Divergent, Wicked, Arcane, Le Comte de Monte-Cristo, Les Nouveaux Héros, Mean Girls, High School Musical, Hill House, Shadowhunters, The Penguin, Monster High, My Little Pony, Ninjago, Vagabond, Ashita no Joe… et 21 acteurs (Zoë Kravitz, Colin Farrell, Zac Efron, Lindsay Lohan…).',
          '✅ Un petit album que tu avais déjà fini compte toujours dans tes albums terminés.',
          '🏆 40 nouveaux titres uniques : le premier joueur à finir un gros album à 100 % gagne son titre pour toujours.',
        ],
      },
      {
        date: '15 déc.', title: '🏅 Sport : 71 nouvelles cartes et des albums regroupés', tag: 'nouveau',
        points: [
          '📚 Les petits albums Sport sont regroupés : 113 albums deviennent 57 (« Ski nordique & biathlon », « Sports de glace », « Sports nautiques », « Arts martiaux & escrime », « Compétitions & trophées »…). Tu gardes toutes tes cartes.',
          '🆕 71 nouvelles cartes de sports moins connus : les grands yokozuna du sumo, la lutte, le kick-boxing, le jiu-jitsu brésilien, la NASCAR et l’endurance, le Dakar, le padel, le trail, l’apnée, la planche à voile, le bowling, le polo, la crosse…',
          '💪 Nouvel album « Force & fitness » : culturisme, strongman et CrossFit, avec Ronnie Coleman en 6★.',
          '🏆 21 nouveaux titres uniques : un par grand album (« Special One », « Sensei », « Loup de Mer »…), un par groupe (« Ballon d’Or », « Olympien », « Invaincu »…) et « Légende du Sport » pour tout le thème.',
        ],
      },
      {
        date: '15 déc.', title: '🌍 Monde : 242 nouvelles cartes et des albums mieux rangés', tag: 'nouveau',
        points: [
          '🆕 242 nouvelles cartes : deux albums Espace et Arbres & fleurs (nouveau groupe « Nature & espace »), un album Chiens & chats, et des îles, villes, transports et parcs en plus.',
          '📚 Albums regroupés : les îles dans « Mers, îles & lacs », les villes hors d’Europe dans « Villes du monde », Monster et Red Bull dans Boissons, Fromages et Fruits & légumes dans « Marché & terroir », les chefs dans « Plats français & chefs ». Tu gardes toutes tes cartes.',
          '🧹 2 163 cartes bouche-trou retirées (petites villes, quartiers, espèces inconnues) : chaque carte retirée t’est remboursée au prix de la Forge.',
          '⭐ Étoiles revues pour les Mammifères et la Vie marine, et une 6★ dans chaque album du Monde.',
          '🏆 12 nouveaux titres uniques : un par grand album (« Citoyen d’Europe », « Grand Voyageur »…), un par groupe (« Arche de Noé », « Tour du Monde »…), « Maître du Monde » pour tout le thème Monde et « Légende du Gaming » pour tout le thème Jeux vidéo.',
        ],
      },
      {
        date: '15 déc.', title: '🎮 Jeux vidéo : 857 nouvelles cartes et 40 gros albums', tag: 'nouveau', featured: true,
        lead: 'Les jeux vidéo passent de 182 petits albums à 40 gros albums, avec 857 nouvelles cartes et un titre unique par album.',
        points: [
          '🆕 857 nouvelles cartes, toutes en plein écran : Honkai: Star Rail, Zenless Zone Zero, Wuthering Waves, Marvel Rivals, GTA VI, Detroit, Hollow Knight, Stardew Valley, Balatro… et des personnages en plus pour Zelda, Final Fantasy, Elden Ring, Minecraft ou Monster Hunter. Côté Pop Culture : Winx, Blanche-Neige, Vice-Versa, Boule & Bill, Kid Paddle…',
          '📚 Les 182 petits albums de jeux vidéo deviennent 40 gros albums par univers (« GTA, Red Dead & Mafia », « Dark Souls & Elden Ring »…). Tu gardes toutes tes cartes. Le nom du jeu reste écrit en grand sur chaque carte.',
          '✅ Un petit album que tu avais déjà fini compte toujours dans tes albums complétés. Tes envies et tes recherches sur un ancien album marchent toujours.',
          '🏆 35 nouveaux titres uniques : le premier joueur à finir un gros album à 100 % gagne son titre pour toujours (« Porteur de la Triforce », « Roi de Vice City », « Pionnier de l’Astral »…).',
          '🖼️ Si tu avais choisi la couverture d’un ancien petit album, choisis-la de nouveau sur le gros album.',
        ],
      },
      {
        date: '16 déc.', title: '♥ Albums voulus : le compteur dit juste', tag: 'corrigé',
        points: [
          '♥ Les albums voulus avant la refonte qui ont été regroupés comptaient encore dans tes 10 albums voulus, sans apparaître dans la liste. Le compteur ne compte plus que les albums que tu vois.',
          '🧹 Coche ou décoche n’importe quel album : ces anciennes envies invisibles sont retirées et tu récupères tes places.',
        ],
      },
      {
        date: '14 déc.', title: '🖼️ Images des cartes corrigées plus vite', tag: 'amélioré',
        points: ['🖼️ Une image floue ou ratée que nous remplaçons arrive maintenant tout de suite dans le jeu, sans attendre une mise à jour. Continue à les signaler avec 🖼.'],
      },
      {
        date: '14 déc.', title: '🤝 Les échanges, refaits de zéro', tag: 'amélioré',
        points: [
          '🤝 Les propositions reçues montrent les cartes face à face : ce que tu reçois, ce que tu donnes, et qui y gagne.',
          '♥ Les envies passent en premier, des deux côtés : d’abord tes envies chez l’autre et les siennes chez toi (cartes et albums ♥), puis les doublons, puis le reste.',
          '📦 Échange groupé : quand un joueur a plusieurs de tes envies, un seul bouton propose toutes les cartes d’un coup.',
          '📱 Sur téléphone, un échange se fait en 3 étapes plein écran : avec qui, ce que tu veux, ce que tu donnes.',
          '🖥️ Sur ordinateur, ses cartes et les tiennes sont côte à côte : glisse une carte jusqu’à la proposition.',
          '💬 « Échanger » est aussi dans tes conversations privées et sur tes cartes.',
          '⏳ Une proposition sans réponse se ferme au bout de 7 jours et libère tes cartes. Celles qui attendent depuis plus longtemps se ferment dès maintenant.',
        ],
      },
      {
        date: '14 déc.', title: '📱 Le menu passe en bas, sous le pouce', tag: 'amélioré',
        points: [
          '📱 Sur téléphone : Boutique, Collection, Marché, Jeux et Chat sont toujours en bas de l’écran. « Plus » ouvre Événement, Classement et Succès. Le bouton du chat ne cache plus rien.',
          '✅ Accueil : ce qui t’attend est réuni en haut de la page (échanges reçus, cadeau du jour, calendrier, succès, missions, demandes d’ami). Un toucher t’y emmène.',
          '⏭️ Un bouton « Passer » pendant l’animation d’une carte 6★ que tu regardes dans ta collection.',
          '🏆 Succès : « Encaisser » est tout en haut, et un seul menu remplace les trois rangées de boutons.',
          '🧹 Sur téléphone : titres plus petits, onglets plus coupés, détail par étoile replié dans la collection, et les messages s’affichent en bas au lieu de couvrir les onglets.',
          '💻 Tablette et téléphone couché : le menu disparaissait, il est maintenant en bas aussi. Sur ordinateur, les 7 onglets sont tous visibles ; Abonnement, Mises à jour, Tutoriel et Suggestions sont rangés dans « ⋯ » si la place manque.',
          '🔥 Forge : la barre « Brûler » ne se mélange plus avec les cartes.',
          '🔢 La pastille des échanges reçus s’affichait sur Événement au lieu de Marché : c’est corrigé.',
        ],
      },
      {
        date: '14 déc.', title: '🖼️ 48 nouvelles images, en pleine carte', tag: 'amélioré',
        points: [
          '🖼️ Dark Vador, Kratos, Batman, Lara Croft, Pain, Yuta Okkotsu, Lucy, Homer Simpson, Freddie Mercury, Shakira, Mike Tyson, David Beckham, Carlos Alcaraz, Dante, Chun-Li, Sub-Zero, Kinder Bueno et 31 autres ont une nouvelle image plein écran.',
          '⚔️ Warcraft : Peon redevient 1★ et Kael’thas 2★. Ta collection suit toute seule.',
        ],
      },
      {
        date: '14 déc.', title: '📌 Tableau d’offres : choisir ses cartes', tag: 'corrigé',
        points: [
          '📌 « Choisir dans ma collection » s’ouvre tout de suite, même avec des milliers de cartes, et toute ta collection se parcourt en faisant défiler.',
          '🛟 Ton offre ne se ferme plus toute seule quand le téléphone rame, et les cartes choisies sont marquées dans la grille.',
        ],
      },
      {
        date: '14 déc.', title: '🏁 Le bandeau « Album terminé » ne tourne plus en boucle', tag: 'corrigé',
        points: [
          '🏁 Sur téléphone, le jeu annonçait un par un tous les albums déjà finis à chaque ouverture. Maintenant, seul un album que tu viens de finir est fêté, une fois, avec un seul bandeau.',
        ],
      },
      {
        date: '6 déc.', title: '✨ Profil : cadres, fonds, bannières et vitrines redessinés', tag: 'amélioré',
        points: [
          '✨ Tous les cadres de photo sont redessinés avec du volume, de la lumière et de la matière : jonc poli, perles, oreilles de chat, flammes qui montent, ailes en plumes, cœurs vernis, laurier, tube néon, sucre d’orge… Même idée, bien plus beau.',
          '🌌 Les fonds du profil, les bannières et les fonds de vitrine ont la même finition. Rien à refaire : ce que tu as choisi reste choisi.',
        ],
      },
      {
        date: '6 déc.', title: '🖼️ Les nouvelles 6★ en plein écran', tag: 'corrigé',
        points: [
          '🖼️ 27 cartes 6★ illustrées ces derniers jours passent en plein écran, centrées sur le personnage : Tanjiro, Rengoku, Mihawk, Bakugo, WALL-E, Chandler, Navarro, Tengen Uzui, Oliver Kahn…',
        ],
      },
      {
        date: '6 déc.', title: '🎵 Musiques des 6★, noms d’animés à l’européenne, nouvelles images', tag: 'amélioré',
        points: [
          '🈴 Plus de 1 100 personnages d’animés prennent le nom qu’ils ont en France et en Europe : Tanjiro Kamado au lieu de Tanjirou Kamado, Kyojuro Rengoku, Satoru Gojo, Shoto Todoroki, Jotaro Kujo… Tes cartes ne changent pas, seul leur nom s’écrit autrement.',
          '🎵 95 cartes 6★ ont leur propre musique : Homura pour Rengoku, Il vento d’oro pour Giorno, Blizzard pour Broly, The Rumbling pour Eren, Binks’ Sake pour Brook, To Zanarkand, Welcome to Los Santos, Mario, Zelda, Kirikou, Dallas, The Office…',
          '🖼️ 25 nouvelles images, dont Tanjiro, Rengoku, Mihawk, Yoh Asakura, Navarro et Chandler.',
        ],
      },
      {
        date: '6 déc.', title: '🛒 Achat groupé du marché bien plus rapide', tag: 'corrigé',
        points: [
          '🛒 Marché : « Tout acheter » achète tout le panier d’un coup au lieu d’une carte après l’autre.',
          '📦 Ouverture : la dernière carte, même une 1★, 2★ ou 3★, ne se ferme plus au rythme des touchers des cartes d’avant : elle se révèle en entier et reste un instant avant qu’un toucher mène au récap.',
        ],
      },
      {
        date: '6 déc.', title: '♥ Échanges : trier par envies, et la Forge qui propose de vendre ou d’échanger', tag: 'amélioré',
        points: [
          '♥ Nouvel échange : case « ♥ mes envies » côté « Je demande » (tes cartes et albums voulus seulement) et « ♥ ses envies » côté « Je donne ». Sans la case, les envies passent quand même en tête de la liste.',
          '🔨 Forge, avec « Garder ce que les joueurs veulent » : toucher une carte 🤝 propose de la vendre au marché, de l’échanger avec un joueur qui la cherche, ou de la forger quand même.',
          '♥ « Échanger avec… » : à côté de chaque joueur, combien de tes envies il a en double (♥ 3) ; ceux qui en ont passent en tête.',
          '🤝 Récap d’ouverture : « ♥ N de tes envies » et « 🤝 N qu’un joueur cherche ». Tu viens de tirer en double une carte qu’un joueur cherche ? « Proposer » directement depuis le récap.',
          '📦 Ouverture (×1, ×5, ×10) : la dernière carte reste en grand jusqu’à ce que tu touches l’écran, puis le récap.',
          '🐛 Changer de joueur pendant un échange n’affiche plus les cartes (et les matchs parfaits) du joueur d’avant pendant le chargement.',
        ],
      },
      {
        date: '5 déc.', title: '🤝 Échanges, marché et albums plus simples, connexion récompensée chaque jour', tag: 'amélioré',
        points: [
          '🎁 Série de connexion : un cadeau chaque jour (50 à 200 pièces du 1er au 6e jour), puis 10 boosters au 7e. Les boosters du 7e jour restent à toi tant que tu ne les as pas réclamés.',
          '📦 Ouvrir ×10 deux fois de suite ouvre bien 10 boosters la deuxième fois (il en restait un en réserve).',
          '🔨 Forge : les cartes que d’autres joueurs veulent peuvent partir en échange (« Proposer en échange ») et plus seulement en vente. Nouvelle option « Garder ce que les joueurs veulent » : les sélections rapides les laissent de côté, et le choix reste activé.',
          '🪙 Prix conseillés du marché relevés (1★ 10, 2★ 30, 3★ 80, 4★ 200, 5★ 600, 6★ 2 000).',
          '🛒 Marché : les cartes avec le plus d’étoiles en haut par défaut, et une pastille verte « Déjà à toi » sur les cartes que tu as. Filtre « Mes manquantes » en un toucher, « Acheter plusieurs » puis « Tout acheter », et tu peux changer le prix de ta vente sans la retirer.',
          '🏷️ Collection : « Vendre » met plusieurs doublons en vente d’un coup au prix conseillé (aussi depuis un album). Un appui long (ou clic droit) sur une carte la protège. Filtre « Nouvelles » pour les cartes arrivées depuis ta dernière visite. Le classeur signale les cartes qui ne sont plus à toi.',
          '📈 Fiche d’une carte : ses 5 dernières ventes au marché (prix, étoiles, date).',
          '🤝 « Pour toi » : les échanges parfaits (chacun veut la carte de l’autre) passent en tête. Sur un échange reçu, « Modifier et renvoyer », même avec un joueur qui n’est pas ton ami. Échange refusé : « Proposer autre chose ». Messages rapides sous un échange (« Ok pour 2 contre 1 ? », « Tu as autre chose ? »), envoyés en privé.',
          '👀 Profil d’un joueur : filtre « Échangeables » sur sa collection (ses doublons qui te manquent) et ses envies, avec « Proposer ». Amis en ligne en haut de la liste, et « Invite un ami » sur ton profil.',
          '⏳ Annonce d’échange : à moins de 6 h de la fin, un rappel et « Prolonger de 48 h ».',
          '📗 Album : « Encore N cartes pour finir l’album », avec un lien vers le marché, « Qui les a en double ? » et « 📌 Je cherche cet album » (affiché sur ton profil). Tri « Presque finis ». Un album fini, c’est une petite fête et une ligne dans le fil.',
          '🏆 Classement plus coloré, avec des flèches ▲▼ depuis hier, un classement « Par thème » (Gaming, Pop, Sport, Monde) et « Les trouver au marché » sous tes cartes manquantes. Les étoiles prennent la couleur de leur rareté partout.',
          '📅 Un récap de saison à chaque fin de saison (plus seulement la saison 0).',
          '📦 Récap ×10 : les nouvelles cartes d’abord, puis les doublons.',
          '🔔 Notifications : « Marché » (enchères, ventes, envies en vente) se règle à part des « Échanges ».',
          '📶 Paramètres : « Économie de données », rien ne se télécharge d’avance (utile en 4G).',
          '☝️ Toucher l’onglet où tu es remonte en haut. Petites vibrations sur les actions réussies (Android).',
          '⚡ Un profil déjà vu s’affiche tout de suite.',
          '🖼️ 7 nouvelles images : Ecaflip, Marshall Law, Kokomi, Golden Buzzer, Étoile mystérieuse, Télécommande et Jason Grandry.',
        ],
      },
      {
        date: '3 déc.', title: '🏆 Classement redessiné, roulette des abonnés', tag: 'amélioré',
        points: [
          '🎡 Abonnés : la mise gratuite du jour offre le numéro ET sa couleur. Ton numéro sort ? Les pièces du pot sont doublées.',
          '🖼️ 17 nouvelles images : Ryu, Monika, Bonnie (FNAF), Fade, Akame, Shouyou Hinata, Killua Zoldyck, Joseph Joestar, Shiro, Megatron, Elliot Alderson, Chris Evans, Tom Holland, George Taylor, Nagui, Jean-Pierre Pernaut et Questions pour un champion.',
          '🪙 Boosters à la boutique : 300 pièces (au lieu de 250), boosters d’événement 3 000 (au lieu de 2 500). Succès, calendrier et Forge ne changent pas.',
          '🏆 Le classement prend le style du reste du jeu : podium plus net, tableau des joueurs lisible, fini les dégradés or et les barres de couleur.',
        ],
      },
      {
        date: '3 déc.', title: '🌟 Plus de 5★, God pack plus rare', tag: 'amélioré',
        points: [
          '🌟 Une 5★ ou mieux dans 1 booster sur 9 environ (au lieu de 1 sur 11). Les 6★ et la pity ne changent pas.',
          '✦ Le God pack redevient un vrai événement : 1 booster sur 2 000 (au lieu de 1 sur 1 000). Son contenu ne change pas.',
        ],
      },
      {
        date: '2 déc.', title: '🖼️ 14 nouvelles images', tag: 'amélioré',
        points: [
          '🖼️ Nouvelles images pour Lord Farquaad, Andrew Neiman, Riza Hawkeye, Cooper, Dark Horse, Xilonen, Lust, Tengen Uzui, Christina Aguilera, Carlito, Oliver Kahn, Christophe Lemaitre, Pays : Italie et la Crème de marrons Clément Faugier.',
        ],
      },
      {
        date: '1er déc.', title: '🦊 Cartes invisibles sur Firefox', tag: 'corrigé',
        points: [
          '🦊 Sur Firefox, la face de certaines cartes ne s’affichait pas : c’est corrigé.',
          '🖼️ Nouvelle image pour Yoruichi Shihouin, en plein écran.',
        ],
      },
      {
        date: '1er déc.', title: '🎵 Le bon tube pour les artistes 6★', tag: 'amélioré',
        points: [
          '🎵 68 artistes 6★ jouent maintenant un plus gros titre : The Weeknd (Blinding Lights), Eminem (The Real Slim Shady), Michael Jackson (Billie Jean), Francis Cabrel (La corrida), Vianney (Je m’en vais)… Sinatra, Tupac, Johnny Cash, Niska et trois autres avaient une carte muette : ils ont leur musique.',
          '🎵 Singles 6★ : la version originale remplace les reprises (Still D.R.E., Snow, Waka Waka, Sweet Dreams, Can You Feel My Heart, Titanium, Crazy in Love, Je te donne) ; « Je serai (ta meilleure amie) » a son extrait.',
          '📚 James Joyce, écrivain, quitte Musique Monde pour Acteurs.',
        ],
      },
      {
        date: '1er déc.', title: '👥 Amis et parrainage dans ton profil', tag: 'amélioré',
        points: [
          '👥 La page Amis est maintenant l’onglet « Amis » de ton profil : lien de parrainage, ajout d’un ami, demandes reçues et liste, tout au même endroit. Les demandes reçues s’affichent sur l’onglet.',
          '🧹 Profil : l’onglet « Classement » (déjà dans le menu) et la ligne « Mon profil » sont retirés.',
        ],
      },
      {
        date: '1er déc.', title: '🖼️ 9 cartes ré-illustrées', tag: 'amélioré',
        points: [
          '🖼️ Nouvelle image pour Kirikou, Lucy Heartfilia, Lynyrd Skynyrd, Snoop Dogg, Patrick Sébastien, Bobby Fischer, Lamborghini Gallardo, Heinz Ketchup et Capybara.',
          '🖼️ Toutes sont maintenant en plein écran.',
        ],
      },
      {
        date: '1er déc.', title: '🌈 Plus de 6★ dans les boosters', tag: 'amélioré',
        points: [
          '🌈 Une 6★ dans 1 booster sur 45 environ, pity comprise (au lieu de 1 sur 61). La pity reste à 100 et ton compteur est gardé. Les autres étoiles ne changent presque pas.',
          '⚔️ Warcraft : Jaina passe à 4★, Anduin et Garrosh à 3★, Gul’dan et C’Thun à 2★. Ta collection suit toute seule.',
        ],
      },
      {
        date: '1er déc.', title: '🎯 Pity à 100, roulette plus simple', tag: 'amélioré',
        points: [
          '🎯 Pity 6★ : 100 boosters au lieu de 200. Ton compteur est gardé.',
          '⚖️ En échange, une 6★ tombe un peu moins souvent avant la pity : en moyenne, toujours environ 1 booster sur 60.',
          '🎰 Roulette : la couleur de ta case double les pièces du pot si ton numéro sort, rien d’autre. Si personne n’a le numéro, le pot est reporté.',
          '🔒 Connexion mieux protégée, et bandeau de l’onglet Événement réparé.',
        ],
      },
      {
        date: '1er déc.', title: '🃏 Cartes en grand plus lisibles, échanges plus clairs', tag: 'amélioré',
        points: [
          '🃏 Une carte ouverte en grand ne montre plus que son nom, ses étoiles et quelques gros boutons. Album, date, protection, classeur, couverture : tout est dans « Plus ».',
          '🔁 Échanges : chercher une carte ne montre plus celles que tu as déjà quand « qui me manquent » est coché.',
          '✅ « Tu l’as déjà » s’affiche dans les échanges reçus et proposés, dans le composeur et sur la fiche d’une annonce du marché.',
          '❤️ Une envie que tu as obtenue ne porte plus le ♥ au marché : elle porte le ✓.',
        ],
      },
      {
        date: '1er déc.', title: '🎰 Cartes réclamées, roulette, musiques et classements', tag: 'nouveau',
        points: [
          '🃏 46 cartes réclamées : Kokushibo, Yoriichi, Dôma, Hawks, Thor et Venom en 6★, mais aussi Perry, EVE, Averell, Grosminet… 6 mauvaises images remplacées (Pogačar, Boromir, Donatello…).',
          '🏆 Classement : albums à 100 %, Roi des jeux (victoires et pots de roulette) et Fortune (pièces gagnées).',
          '🎯 Succès : 2 paliers de plus en 5★ (1 250 et 2 000) et en 6★ (500 et 1 000), pièces et boosters à la clé. Les contrats n’y paraissent plus.',
          '🎰 Roulette : la seule couleur à activer est celle de ta case, en payant le double (vert : seulement sur le 36). Si ton numéro sort avec sa couleur, les pièces du pot sont doublées.',
          '☀️ Les cartes ouvertes en grand sont nettement plus claires.',
          '✨ L’animation d’une 6★ ne se passe plus d’un double toucher, et sa musique démarre avec elle, avant la carte.',
          '🎵 De nouvelles musiques pour les 6★ d’animés, de films, de séries et de dessins animés. Les 14 Merveilles jouent l’hymne de leur pays.',
          '🎟️ La réserve du booster d’événement prend la couleur de l’événement.',
          '⚡ Gros tirages : le fil défile plus vite, sans saccades, et repart dès que tu refermes une carte.',
          '🔎 Marché : les cartes à acheter sont un peu plus petites, donc nettes.',
        ],
      },
      {
        date: '1er déc.', title: '⭐ Grand ménage des étoiles', tag: 'amélioré',
        points: [
          '⭐ Près de 2 800 cartes ont changé d’étoiles dans les 4 thèmes : Verstappen, Kaidou, Dr Emmett Brown ou Coca-Cola montent, des cartes peu connues descendent. Ta collection suit toute seule.',
          '🧹 Doublons réunis (Londres, Rubius, Kevin Owens…) et 4 cartes de nourriture sans sens retirées : remboursées au prix de la Forge.',
          '✏️ Noms corrigés, dont tous les « ? » de la nourriture.',
          '🎲 Boosters : les grosses étoiles redeviennent plus rares. Une 6★ dans 1 booster sur 63 environ (au lieu de 40), une 5★ ou mieux dans 1 sur 11 (au lieu de 8). Le booster Télé, la pity et le God pack ne changent pas.',
        ],
      },
    ],
  },
  {
    month: 'Novembre 2026',
    entries: [
      {
        date: '30 nov.', title: '🔫 2 stickers Katowice 2014 en 6★', tag: 'nouveau',
        points: ['🔫 iBUYPOWER (Holo) et Titan (Holo), Katowice 2014, rejoignent les stickers Counter-Strike en 6★.'],
      },
      {
        date: '30 nov.', title: '📺 Télé : images et album corrigés', tag: 'corrigé',
        points: ['🖼️ La France a un incroyable talent, Touche pas à mon poste ! et Cauchemar en cuisine : le titre n’est plus coupé.', '📺 Touche pas à mon poste ! passe dans l’album « Émissions & magazines ».'],
      },
      {
        date: '30 nov.', title: '🎨 Profil : pseudo en couleur, photo et bannière à cadrer', tag: 'nouveau',
        points: [
          '🎨 Personnaliser › Couleur : choisis aussi la couleur de ton pseudo. La couleur du profil entoure maintenant les boutons et la vitrine.',
          '🖼️ Crayon de la photo ou de la bannière › Cadrer : déplace et agrandis ton image ou ton GIF.',
          '🏁 Le récap de la saison 0 est dans Classement › Saison.',
          '✨ Les gros tirages défilent lentement tout seuls.',
        ],
      },
      {
        date: '30 nov.', title: '🔧 Abonnement : « J’ai payé »', tag: 'corrigé',
        points: ['🔧 Le bouton « J’ai payé » n’est plus grisé : l’équipe est prévenue dès que tu le touches.'],
      },
      {
        date: '30 nov.', title: '🤝 Échanges : tu choisis la carte', tag: 'amélioré',
        points: [
          '🤝 « Proposer » un doublon à un joueur qui le cherche : tu choisis la carte que tu reçois parmi ses doublons, tes envies en premier. « Composer moi-même » pour une autre carte, une autre étoile ou plusieurs cartes.',
          '💬 Même choix dans le chat (« Proposer un échange ») et dans Pour toi (« Donner une autre carte » montre tous tes doublons).',
          '🎵 Les 6★ Télé ont leur musique : générique de l’émission quand il existe, sinon une musique d’ambiance.',
          '📰 Mises à jour rangées par type, les grosses en tête.',
        ],
      },
      {
        date: '30 nov.', title: '📱 En-tête du téléphone', tag: 'corrigé',
        points: ['📱 Pendant un événement, la photo de profil reste sur la même ligne que les réserves.'],
      },
      {
        date: '30 nov.', title: '📺 Booster du moment dans l’en-tête', tag: 'amélioré',
        points: ['📺 La réserve du booster du moment et le temps restant sont en haut, à gauche de tes boosters : le bandeau de la boutique disparaît. Touche la pastille pour ouvrir sa fiche.', '🏁 Classement : le podium d’une saison passée affiche le vrai rang, ex æquo compris.'],
      },
      {
        date: '30 nov.', title: '📺 717 cartes Télé', tag: 'nouveau',
        points: [
          '📺 Un nouveau groupe « Télé » dans la Pop Culture : 717 cartes, 12 albums (Koh-Lanta, Fort Boyard, téléréalité, jeux télévisés, télé-crochets, animateurs, chaînes…), dont 74 × 6★.',
          '🗳️ Vos réponses au sondage télé ont servi à choisir les cartes.',
        ],
      },
      {
        // (30/11, v3.0.4, demande de Hugo) filtres des succès d'albums
        date: '30 nov.', title: '♛ Succès d’albums : deux filtres', tag: 'amélioré',
        points: ['♛ Dans Succès → Succès d’albums : « En tête » montre les titres que tu as déjà ou dont tu mènes la course, « ♥ Je veux » ceux de tes albums voulus.'],
      },
      {
        // (30/11, demande de Tom) récap de la saison 0 (« Wrapped ») ; (v3.0.4, Hugo) saison figée à 22 h, la 1 à minuit
        date: '30 nov.', title: '🏁 Ton récap de la saison 0', tag: 'nouveau',
        points: [
          '🏁 La saison 0 est terminée : classement figé le 30 novembre à 22 h, récompenses données. La saison 1 commence à minuit : tout le monde repart à zéro au classement de la saison (entre 22 h et minuit, rien ne compte).',
          '🎞️ Ton récap de la saison 0 s’ouvre une fois tout seul : ton classement, tes boosters ouverts, tes jours de jeu, tes 6★, ta plus belle carte et le reste, en quelques écrans.',
          '👤 Tu peux le revoir quand tu veux depuis ton profil (« Récap saison 0 »).',
        ],
      },
      {
        // (30/11, sortie de la V3 à 22 h) annonce mise en avant, ouverte une fois chez chacun (ANNOUNCE_ID)
        date: '30 nov.', title: '🎄 Version 3 : la mise à jour de Noël', tag: 'nouveau', featured: true,
        lead: 'La V3 est là, juste à temps pour Noël. Ta collection est gardée : cartes, pièces, boosters, succès, rien ne s’est perdu.',
        points: [
          '📺 Pack Télé : le booster du moment, pendant une semaine (jusqu’au 7 décembre 22 h). 1 offert tout de suite puis 1 par heure (3 en réserve, 5 pour les abonnés), 2 500 pièces l’unité, sans toucher à tes boosters normaux.',
          '🍀 Pack Télé : bien meilleurs taux — 2 % de 6★, 4 % de 5★ et 10 % de 4★ par carte. Une 6★ dans 1 booster sur 10 environ, contre 1 sur 40 d’habitude.',
          '🎨 Nouveaux boosters : des sachets entièrement redessinés, un par thème, et le booster du moment aux couleurs de l’événement. Le dos des cartes suit : un seul dos, le même pour toutes. De nouvelles ouvertures à gagner : Retroussé, Fenêtre…',
          '🎖️ Nouveaux succès : récompenses revues à la hausse (jusqu’à 12 500 pièces + 20 boosters), 27 paliers très longs et des ouvertures de booster à débloquer.',
          '♛ Succès d’albums : sois le premier à compléter une collection pour gagner son titre unique et son badge, à toi seul pour toujours (Marvel MCU → « Avenger »). 83 titres à prendre, dans Succès → Succès d’albums. Chaque titre montre son badge, ton % de cartes et le joueur en tête de la course.',
          '👤 Profil refait : onglets Amis et Paramètres (langue, son, vibrations, notifications, hors connexion, compte), en-tête et vitrine alignés, ton fond débloqué sur les côtés. Les Amis passent dans le profil. Les succès prennent le style des succès d’albums.',
          '♥ Abonnement : un bouton « Payer avec Wero » qui ouvre Wero directement (QR code sur ordinateur).',
          '🛒 Et aussi : marché refait, enchères, nouvelles notifications (détail juste en dessous).',
          '🎄 Demain 1er décembre : le calendrier de l’Avent s’ouvre dans l’onglet Événement.',
        ],
      },
      {
        date: '30 nov.', title: '🛠️ Échanges, marché, Warcraft et musiques', tag: 'amélioré',
        points: [
          '🤝 Échanges : « Demander » te laisse choisir la carte que tu donnes parmi tes doublons ; celles que l’autre joueur veut sont en premier.',
          '🛒 Marché : 30 cartes en vente par joueur (au lieu de 10), 50 pour les abonnés.',
          '⚡ Ouverture ×5 / ×10 avec « Direct 4★ » : le démarrage est bien plus rapide.',
          '⭐ Warcraft : Aile de mort passe 6★ ; Sylvanas et Thrall 5★ ; Jaina, Alexstrasza, Kil’jaeden, Onyxia, Sargeras, les Lames d’Azzinoth, Xal’atath et Tyrande 4★ ; Garrosh, Varian, Marteau-du-Destin, Anduin, Alleria, Ner’zhul, Yogg-Saron et Ysera 3★ ; Gul’dan, Malygos et C’Thun 2★ ; Vol’jin 1★.',
          '⭐ Tarou Sakamoto passe 6★. « Hélène Coursevent » devient Vereesa Coursevent.',
          '🎵 De nouvelles musiques sur les 6★ de jeux vidéo (Pac-Man, Tekken, Resident Evil, Persona, Undertale…).',
          '🏆 Saison de novembre : Hugo et Bébou Magizz finissent 1ers ex æquo, avec les mêmes récompenses ; les suivants sont 2e et 3e.',
        ],
      },
      {
        // (V3, lots des agents du 27/11 : marche, encheres, boosters, succes, social, notifs, convex)
        date: '28 nov.', title: 'V3 : marché refait, enchères, booster de l’événement, succès', tag: 'nouveau',
        points: [
          '🛒 Marché refait : Acheter · Vendre · Échanges · Mon activité. La carte est l’annonce : prix, écart au prix conseillé, vendeur. Vendre = ta collection en grille, doublons d’abord.',
          '🔨 Enchères : mets une carte aux enchères (24, 48 ou 72 h, clôture à 21 h). Tes pièces sont bloquées tant que tu es en tête et rendues tout de suite si quelqu’un surenchérit. Une offre dans les 5 dernières minutes prolonge l’enchère de 5 min.',
          '♥ Une carte que tu veux mise en vente ou aux enchères te prévient (notification + pastille). Dans le chat, une carte jointe dit si elle te manque, avec « Proposer un échange ».',
          '⏳ Booster de l’événement : sa propre réserve, 1 offert par heure (3 au plus, 5 pour les abonnés), et il s’achète 2 500 pièces. Il ne prend plus un booster normal.',
          '🍀 Booster de l’événement : bien meilleurs taux — 2 % de 6★, 4 % de 5★ et 10 % de 4★ par carte (une 6★ dans 1 booster sur 10 environ). Un événement par mois, pendant une semaine.',
          '🎖️ Succès : récompenses revues (en boosters, jusqu’à 12 500 pièces + 20 boosters), 27 nouveaux paliers très longs, et l’aperçu des ouvertures de booster à gagner.',
          '👤 Profils plus nets : en-tête aligné, bannière plus grande, l’animation de profil se voit sur une bannière GIF. Bouton « Défier » sur un profil et sur la ligne d’un ami.',
          '👥 Ajouter un ami : les joueurs s’affichent dès 2 lettres. Pack Battle et Battle Royale : règles en 3 étapes.',
          '🔔 Nouvelles notifications : « ta série s’arrête à minuit » (20 h), missions terminées ou cadeau du jour pas encore pris (1 par jour au plus), résultat de la roulette quand tu as misé.',
          '⚡ Profils de tes amis : leur collection reste sur ton téléphone, elle s’ouvre tout de suite les fois suivantes. Liste du club : « actif récemment » au lieu de « en ligne ».',
        ],
      },
      {
        date: '20 nov.', title: 'V3 : onglet Événement, titres uniques, roulette en couleurs', tag: 'nouveau',
        points: [
          '♥ Abonnement à 5 € par mois pour soutenir le jeu (serveurs et développement) : +5 boosters de réserve, ta carte Bebou à ton idée, et le vote du mois. Paiement par Wero, un mois à la fois. Aucun avantage sur les tirages.',
          '🎄 Nouvel onglet Événement : le calendrier de l’Avent en forme de sapin, avec sa petite musique, du 1er au 24 décembre. Une case par jour (pièces ou boosters), les jours manqués se rattrapent jusqu’au 31, et la case 24 cache un God Pack.',
          '❄️ Cosmétiques de Noël à gagner en ouvrant les cases : un badge, deux titres et un cadre.',
          '♛ Titres uniques : le premier joueur qui complète Valorant, Naruto, Pokémon ou League of Legends remporte un titre que personne d’autre n’aura (Radiant, Hokage, Maître Pokémon, Challenger). Il s’affiche à côté de son pseudo, et tous les titres sont dans Succès → Succès d’albums.',
          '🎡 Roulette : la roue et le tapis sont en rouge, noir et une case verte. En payant le double, pose une couleur sur ton numéro : si personne n’a le numéro sorti, sa couleur rafle le pot.',
        ],
      },
      {
        date: '14 nov.', title: '🚀 Version 2 : la plus grosse mise à jour du jeu', tag: 'nouveau', featured: true,
        lead: 'Ta collection est gardée : cartes, pièces, boosters, succès, classeurs, rien ne s’est perdu. Et pour fêter ça : 🎁 50 boosters offerts à tout le monde.',
        points: [
          '💬 Chat : le salon de tout le monde et les messages privés. Tape @ et la première lettre d’un pseudo pour le citer : il reçoit une notification.',
          '🛒 Marché : vends une carte à prix fixe en pièces ou propose-la à l’échange, directement dans « Pour toi ». Achète celles des autres : le premier qui achète l’a.',
          '🤝 Échanges : sous chaque carte, qui l’a, qui la vend, qui la veut et son prix moyen. « Pour toi » prépare des échanges tout faits avec tes envies, en un toucher.',
          '🏆 Saisons : chaque mois, le classement des nouvelles cartes gagnées et des boosters pour tout le monde à la fin. La première se termine le 30 novembre.',
          '⏳ Booster du moment : une édition limitée, avec son compte à rebours en tête de la boutique.',
          '🪙 Boosters en pièces : achète-en autant que tu veux, toujours 250 pièces l’unité.',
          '🃏 Nouvelles cartes : plus de 3 000 cartes en plus, {CARTES} à collectionner.',
          '✨ Les 6★ : chacune a sa mise en scène, les 6★ Musique et d’animés jouent leur extrait, et presque toutes sont en pleine illustration.',
          '🎲 Jeux : Pack Battle, Battle Royale et la Roulette, avec sa roue, la rediffusion du tirage et un rappel 10 min avant.',
          '🎖️ Succès : en pastilles, « 2/7 » et ta progression ; un toucher montre ce qu’il te manque.',
          '📊 Classement : ta place, et ce qu’il te manque pour passer devant le joueur juste au-dessus.',
          '🔊 Son et ouverture : un son tout neuf, plus doux, et une déchirure du booster plus vraie.',
          '🔔 Notifications : réserve pleine, échanges, amis, chat. Sur iPhone, ajoute d’abord le jeu à l’écran d’accueil.',
          '🌍 English : le jeu passe en anglais tout seul si ton téléphone ou ton PC n’est pas en français (bouton FR | EN à côté du son).',
        ],
      },
      {
        date: '30 nov.', title: '🔒 Fichiers envoyés mieux protégés', tag: 'corrigé',
        points: [
          '🛡️ L’envoi de l’image d’un drop ne peut plus toucher qu’au fichier que le jeu vient d’envoyer.',
        ],
      },
      {
        date: '30 nov.', title: '🖼️ 106 cartes changent d’image', tag: 'corrigé',
        points: [
          '🆕 48 cartes qui n’avaient que leur nom ont enfin leur illustration : Jack Skellington, Shin, Rumi, Winnie l’ourson, le Gundam…',
          '✨ 58 autres ont une plus belle image, en pleine carte : Gray Fullbuster, Nathan Drake, Léon S. Kennedy, Pluto, Romário, Jennifer Aniston…',
        ],
      },
      {
        date: '30 nov.', title: '🎮 84 héros réclamés arrivent', tag: 'nouveau',
        points: [
          '🕹️ Jeux vidéo : Warhammer, Final Fantasy, Elden Ring, Bloodborne (nouvel album), Cyberpunk, Hades, Red Dead…',
          '🎬 Pop Culture : Anna, Pippin et Merry, KPop Demon Hunters, Very Bad Trip, Gumball, les Télétubbies, Totally Spies…',
          '✨ Toutes de la 4★ à la 6★, avec 3 nouvelles 6★.',
        ],
      },
      {
        date: '30 nov.', title: '🎄 Ce soir 22 h : sortie de la MAJ de Noël', tag: 'nouveau',
        points: [
          '⏸️ Le jeu fait une pause de 20 h à 22 h pour installer la V3. Ta collection est gardée : cartes, pièces, boosters, succès.',
          '📺 Pendant la pause, l’écran de sortie présente tout : le Pack Télé (booster du moment pendant une semaine, ses règles et ses taux), les nouveaux boosters, les nouveaux succès et les titres uniques d’albums.',
        ],
      },
      {
        date: '30 nov.', title: '🖼️ Les images de tes 6★ mieux suivies', tag: 'amélioré',
        points: [
          '🖼️ Chaque 6★ tirée passe sous les yeux de l’équipe : si son image n’est pas à la hauteur, une meilleure arrive au patch suivant.',
        ],
      },
      {
        date: '30 nov.', title: '📚 23 nouveaux albums Pop Culture', tag: 'nouveau',
        points: [
          '⚔️ Animés : Kingdom, Gundam, Fate, Madoka Magica, Initial D, K-On!, Claymore, Kakegurui, Saiki, Reborn!',
          '🎬 Films, séries et dessins animés : Moi, moche et méchant, Bambi, Les 101 Dalmatiens, Winnie l’ourson, Coraline, La Planète des singes, Hazbin Hotel, Le Punisher…',
          '✨ 168 cartes, dont 19 en 6★. Certaines illustrations arrivent bientôt.',
        ],
      },
      {
        date: '30 nov.', title: '🖼️ Les images signalées se réparent toutes seules', tag: 'amélioré',
        points: [
          '🔎 Touche 🖼 sous une carte dont l’image ne va pas : quelques minutes plus tard, elle est vérifiée et, si besoin, remplacée par une meilleure image, pour tout le monde.',
          '🔁 Si la nouvelle ne va pas non plus, tu peux la signaler à son tour.',
        ],
      },
      {
        date: '30 nov.', title: '🐍 L’AK-47 | Fire Serpent passe en 3D', tag: 'amélioré',
        points: [
          '🐍 Comme le Dragon Lore et le Howl, la 6★ AK-47 | Fire Serpent sort de sa carte en 3D : le serpent sur l’arme, le bois de la crosse et du garde-main.',
        ],
      },
      {
        date: '30 nov.', title: '🌍 177 nouvelles cartes Monde et 2 albums', tag: 'nouveau',
        points: [
          '🍓 Nouvel album Fruits & légumes (avec la Nourriture) et nouvel album Transports : Titanic, Concorde, TGV, Rafale…',
          '🏙️ Des villes (Annecy, Lille, Nantes, Manchester, Bali…), des villages d’Ardèche, des parcs d’attractions, des chefs, le Big Mac et des boissons.',
          '⬆️ Lyon, Marseille, Nice, Bordeaux et Toulouse passent en 5★.',
          '✨ 7 sont des 6★.',
        ],
      },
      {
        date: '30 nov.', title: '🎬 155 acteurs, réalisateurs et créateurs arrivent', tag: 'nouveau',
        points: [
          '🌟 Tom Cruise, Robert Downey Jr., Scarlett Johansson, Zendaya, Sean Connery, Vin Diesel, Pedro Pascal, Meryl Streep…',
          '🎥 Derrière la caméra : Spielberg, Nolan, Kubrick, Cameron, Tim Burton, Luc Besson, George Lucas.',
          '😂 En France : Gad Elmaleh, Alexandre Astier, Pierre Niney, Éric Judor, Ramzy Bedia, Florence Foresti…',
          '📺 YouTube : Rémi Gaillard, Anyme, Le Rire Jaune, AmineMaTue, Ultia, Sidemen.',
          '✨ 36 sont des 6★.',
        ],
      },
      {
        date: '30 nov.', title: '🎄 Calendrier de l’Avent plus lisible', tag: 'amélioré',
        points: [
          '🎄 Le sapin est posé à plat : il ne s’incline plus sous le doigt.',
          '🎁 Plus de liste des cadeaux sous le sapin : la surprise reste entière jusqu’à l’ouverture de chaque case.',
          '🔤 Le cadeau d’une case ouverte reste en entier dans sa case, sur téléphone comme sur PC.',
        ],
      },
      {
        date: '30 nov.', title: '🏆 206 nouvelles cartes Sport', tag: 'nouveau',
        points: [
          '🎾 Tennis et sports mécaniques : Alcaraz, Sinner, Borg, Leclerc, Norris, George Russell, Rovanperä…',
          '🏀 Sports collectifs : Anthony Edwards, Embiid, McDavid, Mahomes, et les 32 équipes de la NFL.',
          '🥊 Combat, olympiques et plus : Ngannou, Ciryl Gane, Léon Marchand, Noah Lyles, Vingegaard, Firouzja…',
          '✨ 11 sont des 6★ et 31 des 5★.',
        ],
      },
      {
        date: '30 nov.', title: '🦸 35 héros retrouvent leur album', tag: 'nouveau',
        points: [
          '🌟 8 en 6★ : Aladdin, Scar, Olaf, l’Âne, Tom, Picsou, Lucy (Elfen Lied) et Hannibal Lecter.',
          '🎬 Aussi : Jafar, le Chat Potté, le Capitaine Crochet, la Fée Clochette, Pluto, Bob le bricoleur, Samouraï Jack, Raphael, la Team Rocket, Tyson et Kai…',
        ],
      },
      {
        date: '30 nov.', title: '⚽ 95 footballeurs rejoignent le Sport', tag: 'nouveau',
        points: [
          '🌟 Yamal, Haaland, Bellingham, Vinícius Júnior, Pedri, Rodri, Hakimi, Donnarumma, Olise, Musiala, Barcola, Zaïre-Emery, Saliba, Maignan…',
          '🕰️ Des anciens aussi : Romário, Sócrates, George Weah, Higuita, Valderrama, Francescoli, Jairzinho, Rivelino, Tostão.',
          '✨ 24 sont des 6★ et 33 des 5★. Ils sont rangés par poste : attaquants, milieux, défenseurs, gardiens.',
          '⬆️ 8 cartes gagnent des étoiles : Kvaratskhelia passe en 6★ ; Putellas, Bernardo Silva, Kimmich et João Neves en 5★ ; Chevalier, Safonov et Pacho en 4★.',
        ],
      },
      {
        date: '30 nov.', title: '🎤 264 artistes rejoignent la Musique', tag: 'nouveau',
        points: [
          '🇫🇷 75 artistes français : GIMS, Aya Nakamura, SDM, Tiakola, Werenoi, David Guetta, DJ Snake, Magic System, Louane, Freeze Corleone, Théodora, Ziak…',
          '🌍 189 artistes du monde : The Beatles, Rihanna, Taylor Swift, Coldplay, Lady Gaga, The Rolling Stones, Pink Floyd, Billie Eilish, Travis Scott, Amy Winehouse, Mozart…',
          '✨ 94 sont des 6★, chacune avec son extrait ; 95 sont des 5★.',
        ],
      },
      {
        date: '30 nov.', title: '🗂️ Les cartes mieux rangées', tag: 'corrigé',
        points: [
          '🐾 Monde : oiseaux, poissons, insectes et reptiles quittent « Mammifères » ; villes et monuments quittent « Sites naturels » ; les plats étrangers, snacks, boissons et desserts quittent « Plats français ».',
          '🎬 Pop Culture : les personnages de Magi rangés dans « Kingdom » rejoignent Magi, le film Parasite a son album, Lum retrouve Lamu, acteurs et musiciens sont remis à leur place.',
          '⚽ Sport : les sélections quittent les clubs, le beach-volley et les compétitions rejoignent leur album.',
          '♻️ 79 cartes en double sont fusionnées. À étoiles égales, tes exemplaires passent sur la carte gardée ; les versions moins étoilées sont remboursées en pièces au prix de la Forge.',
          '👋 13 cartes de personnes qui ne sont pas des sportifs (Christine Lagarde, Haruki Murakami…) quittent le jeu, remboursées de la même façon.',
        ],
      },
      {
        date: '30 nov.', title: '🎮 309 nouvelles cartes Gaming', tag: 'nouveau',
        points: [
          '🆕 Six nouvelles familles : Brawl Stars, Clair Obscur, Cuphead, Dota 2, NieR et Doki Doki Literature Club.',
          '⚔️ Familles étoffées : Warcraft (Deuillegivre 6★, Ragnaros, Aile de mort), Final Fantasy (Djidane, Rinoa, Terra, Auron, Yuna…), Zelda, Elden Ring (Radahn 6★), Baldur’s Gate, Kingdom Hearts, Persona, Dragon Quest, Digimon, Clash, Roblox, Fortnite et d’autres.',
          '🗡️ Sekiro: Shadows Die Twice arrive en 6★.',
        ],
      },
      {
        date: '30 nov.', title: '🖼️ 129 cartes ont une nouvelle image', tag: 'amélioré',
        points: [
          '🎮 Joueurs esport : les mauvaises images (voiture, mangues, genou, peinture…) laissent place à la bonne photo, dont donk, Mata et Chronicle en 6★.',
          '✨ Les 6★ qui n’étaient pas en pleine carte le sont : Gojira, Asuna, Hu Tao, les Nissan GT-R, le Loch Ness, les Dofus…',
          '🔁 De plus belles images pour de nombreuses cartes : Sangoku, Zoro, Tracer, Mercy, Ronaldo, Pogba, John Cena, la tour Eiffel…',
          'Tes cartes restent les mêmes : seule l’illustration change.',
        ],
      },
      {
        date: '30 nov.', title: '🎮 Les étoiles du Gaming revues', tag: 'amélioré',
        points: [
          '✨ 29 cartes passent 6★ : Pikachu, Giratina, Groudon, Kyogre, Reshiram, Latios, Koraidon, Miraidon, Samus, Léon S. Kennedy, Cyberpunk 2077, Arthas, Nathan Drake, Dante, Jin, Kazuya, Joker, Doom Slayer, John Marston, GTA: Vice City, Tommy Vercetti, Sans, Creeper, GLaDOS, Gordon Freeman, Phoenix Wright, Yasuo, Thresh et l’AK-47 | Fire Serpent.',
          '⭐ 24 cartes montent à 5★ : Léviator, Alakazam, Pyroli, Sage, les Vandal Pilleur, Primordial, Oni et Ion, AK Vulcan, AWP Asiimov, Malenia, Silksong, Clair Obscur, Ken, Illidan, Dota 2, Celeste…',
          '🪂 Fortnite : Midas, Peely et Jonesy en 5★, dix tenues cultes en 4★.',
          '🔪 22 couteaux CS aux finitions ternes passent de 5★ à 4★ ; les classes de Wakfu perdent une étoile (celles de Dofus ne bougent pas).',
          '🖼️ Léon, Jin, Kazuya, Tommy Vercetti, Gordon Freeman et Phoenix Wright sont recadrés en pleine carte ; Joker et John Marston sont seuls sur la leur.',
          'Si tu as déjà ces cartes, elles suivent leur nouvelle rareté.',
        ],
      },
      {
        date: '29 nov.', title: '♥ Filtre « Je veux », Baldur’s Gate 3 en 6★', tag: 'amélioré',
        points: [
          '♥ Collection → Albums : le bouton « ♥ Je veux » n’affiche que les albums et familles que tu as mis dans tes envies, tous thèmes confondus.',
          '✨ Baldur’s Gate 3 passe de 5★ à 6★.',
          '🎾 Gaël Monfils passe de 4★ à 5★.',
          'Si tu as déjà ces cartes, elles suivent leur nouvelle rareté.',
        ],
      },
      {
        // (v2.1.43) défauts trouvés par les vérifs du 27/11 (notifications de nuit, feuille de vente, texte des doublons)
        date: '28 nov.', title: '🔧 Notifications la nuit, vente au téléphone', tag: 'corrigé',
        points: [
          '🌙 Plus aucune notification en pleine nuit : entre 23 h et 8 h, elles attendent 8 h, comme promis dans les réglages. Le rappel de la roulette affiche aussi la bonne heure du tirage.',
          '📱 Au téléphone, la feuille « Vendre ou échanger une carte » s’ouvre bien à l’écran (elle s’ouvrait en bas de la page).',
          '🔨 À partir du 1er décembre, tes doublons sont « à forger ou à échanger » dans la Collection, avec un lien direct vers la Forge.',
        ],
      },
      {
        // (v2.1.42) dernière carte sans illustration (image fournie par Hugo)
        date: '28 nov.', title: '🖼️ Jubelle a son illustration', tag: 'corrigé',
        points: [
          '🖼️ Jubelle (Summoners War) était la seule carte encore sans image : elle a maintenant son illustration, dans la collection comme en grand.',
        ],
      },
      {
        // (v2.1.41) « Forge → vente » (idée de Hugo)
        date: '28 nov.', title: '🔥 Forge → vente : tes doublons voulus partent au marché en un toucher', tag: 'nouveau',
        points: [
          '🔥 Quand tu forges, si d’autres joueurs veulent certaines de tes cartes (envie de la carte, de son album ou de sa famille), la Forge te propose de les mettre en vente. Un toucher : elles partent au marché, le reste est forgé.',
          '🪙 Prix conseillé = 1,5× la valeur de Forge : 1★ 8 · 2★ 23 · 3★ 60 · 4★ 150 · 5★ 450 · 6★ 1 500 pièces. L’écran « Vendre » du marché part aussi de ce prix.',
          '🔔 Ceux qui veulent la carte reçoivent une notification : « … vend une carte que tu veux ». Une seule pour tout le lot.',
          '🛒 10 ventes ouvertes au plus : les cartes les plus chères passent d’abord. Une carte pas vendue reste en vente, tu peux la retirer quand tu veux.',
          'Pourquoi : forger se faisait en un toucher, vendre demandait plusieurs gestes. Maintenant, vendre à quelqu’un qui la veut est aussi simple.',
        ],
      },
      {
        // (v2.1.40) retrait des contrats, même date que la nouvelle économie
        date: '28 nov.', title: '📜 Fin des contrats le 1er décembre', tag: 'nouveau',
        points: [
          '📜 Le 1er décembre à minuit (heure de Paris), les contrats s’arrêtent. D’ici là, tu peux encore en signer.',
          '🔥 Ensuite, un doublon se forge contre des pièces, ou se vend et s’échange au marché.',
          '🎯 Missions : plus de mission « contrat ». Si ta mission de la semaine en demande, elle compte comme faite le 1er décembre : il ne te reste qu’à la récupérer.',
          '🎖️ Succès : les succès « contrat » déjà gagnés restent, avec leurs récompenses. Les autres disparaissent de la liste.',
          'Pourquoi : les contrats rapportaient plus que vendre ou échanger, alors plus personne ne vendait ni n’échangeait.',
        ],
      },
      {
        date: '28 nov.', title: '🪙 Nouvelle économie au 1er décembre', tag: 'nouveau',
        points: [
          '📅 Connexion quotidienne bien plus généreuse : jour 1 = 250 pièces (le prix d’un booster), +20 chaque jour, ×2 aux jours 7, 14 et 21, et le jour 30 = 2 000 pièces + 51 boosters. Un mois parfait rapporte 18 900 pièces au lieu de 7 050.',
          '🔥 Forge : chaque jour, les doublons forgés et les pièces d’ouverture des boosters rapportent 100 % jusqu’à 3 000 pièces, puis 50 % jusqu’à 10 000, puis 25 %. Tout repart à 100 % à minuit. L’écran Forge te dit ce qu’il te reste à plein rendement.',
          '🎲 Roulette, dès maintenant : une mise en cartes = 3 cartes 5★ (ou toujours 1 carte 6★, ou 1 500 pièces).',
          'Pourquoi : les plus gros ouvreurs gagnaient plus de 10 fois plus de pièces par jour que les autres. Se connecter chaque jour compte maintenant vraiment.',
        ],
      },
      {
        date: '27 nov.', title: 'Échanges en un toucher : ses envies d’abord', tag: 'amélioré',
        points: [
          '♥ « Demander » une carte à un joueur lui propose en priorité une carte qu’il cherche : celles de sa liste d’envies, et maintenant aussi celles des albums et familles qu’il veut en entier. Le message te le dit.',
          '🤝 Pareil dans « Pour toi », et quand on te demande une carte, « Choisir autre chose » te montre d’abord celles de tes albums voulus.',
        ],
      },
      {
        date: '27 nov.', title: 'Au téléphone, les boutons restent à leur place', tag: 'corrigé',
        points: [
          '👤 Profil d’un joueur : « Voir sa collection », « Proposer un échange », « Message » et « Ajouter en ami » se rangent sous son pseudo au lieu de déborder sur sa bannière (et sur ordinateur, son pseudo n’est plus coupé).',
          '📦 Récap d’ouverture : les boutons tiennent dans le panneau (« Forger ces doublons » sur toute la largeur) et la bulle du chat ne passe plus dessus.',
          '🔤 Avec une grande taille de texte sur le téléphone, les onglets des Échanges restent sur une ligne et le récap ne passe plus sous la barre du haut.',
        ],
      },
      {
        date: '27 nov.', title: 'Des badges en médaillons', tag: 'amélioré',
        points: [
          '🏅 Les badges du profil deviennent des médaillons dessinés (booster, coupe, livre, étoile, cadenas, flamme…), chacun avec sa teinte.',
        ],
      },
      {
        date: '27 nov.', title: 'Plus pratique partout : collection, marché, forge, amis', tag: 'amélioré',
        points: [
          '📚 Collection : une rangée « Presque finis » en tête des albums, avec ceux où il ne te manque que 1 à 3 cartes (« −2 » sur la pochette).',
          '📚 Dans un album, le fil thème › famille › album se touche pour remonter d’un coup. Au téléphone, les filtres se rangent derrière un bouton « Filtres ».',
          '🛒 Marché : chaque annonce te dit si tu as déjà la carte ou si elle est dans tes envies, et un filtre « Mes manquantes / Mes envies » les trie.',
          '👤 Touche un pseudo (vendeur au marché, chat, « chez les joueurs » sous une carte) pour ouvrir son profil. Un bouton « Message » sur les profils et tes amis ouvre la conversation privée.',
          '🏆 Classement : touche « tu es Xe » pour aller à ta ligne, et le filtre « Amis » ne garde que tes amis, avec leurs vrais rangs.',
          '🔥 Forge : « Forger ces doublons » depuis le récap d’ouverture (rien n’est brûlé sans ton OK), et une puce « Toutes les 4★ et moins ».',
          '📦 Réserve vide : le récap te montre comment regagner un booster tout de suite (missions, série, calendrier, achat en pièces).',
          '🎰 Roulette : « Même mise que la dernière fois » remet ton numéro et ton paiement en un toucher.',
          '🎁 Parrainage : « Partager » ouvre la feuille de partage de ton téléphone.',
          '🎄 Les ouvertures « Déchirure glacée » et « Étoile de Noël » du calendrier seront bien jouées une fois choisies.',
        ],
      },
      {
        date: '26 nov.', title: 'Collection chargée plus vite', tag: 'amélioré',
        points: [
          '⚡ Ta collection gardée sur cet appareil reste valable bien plus longtemps, même après une reconnexion : le jeu la recharge moins souvent en entier au démarrage.',
        ],
      },
      {
        date: '26 nov.', title: 'Collection et missions plus pratiques', tag: 'amélioré',
        points: [
          '🔎 Collection → Albums : la recherche fouille les 5 thèmes et les noms de cartes (« Goku » montre ses albums et ses cartes), rangés par thème.',
          '📖 « Voir l’album » sous une carte ouverte, et dans la vue Cartes le nom d’un album ouvre cet album.',
          '★ Épingle tes albums préférés (étoile sur la pochette) : ils restent en haut de la vue Albums, avec les 5 derniers ouverts. Gardé sur cet appareil.',
          '🎯 Missions : « Tout récupérer » réclame d’un coup les missions du jour, le bonus et celles de la semaine.',
          '› Au téléphone, la flèche de la barre d’onglets porte une pastille quand un onglet caché à droite en a une.',
        ],
      },
      {
        date: '26 nov.', title: 'Images de cartes et 6★ tout juste tirées', tag: 'corrigé',
        points: [
          '🖼️ Leo (Summoners War), Tinky Winky et la Coiffe Kitsou (Dofus) ont enfin leur image.',
          '✨ Une 6★ tout juste tirée pouvait rester affichée avec l’image d’attente dans la collection : elle montre maintenant sa vraie image. Les cartes déjà touchées se réparent toutes seules.',
        ],
      },
      {
        date: '26 nov.', title: 'God pack dans un ×5 ou un ×10', tag: 'corrigé',
        points: [
          '✦ Un God pack ouvert en ×5 ou en ×10 joue sa séquence « GOD PACK » juste avant ses cartes, à la fin du gros booster : elle pouvait se jouer plus tôt, sur des cartes ordinaires. Les cartes obtenues étaient déjà les bonnes.',
        ],
      },
      {
        date: '26 nov.', title: '🎄 L’onglet Événement ouvre le 1er décembre', tag: 'amélioré',
        points: [
          '🎁 L’onglet Événement, grisé jusque-là, s’ouvre tout seul le 1er décembre à minuit (heure de Paris), même si le jeu est déjà ouvert : la première case du calendrier de l’Avent t’attend.',
        ],
      },
      {
        date: '26 nov.', title: 'Lancement plus rapide après une mise à jour', tag: 'amélioré',
        points: [
          '⚡ Après une mise à jour, ta collection n’est plus rechargée en entier au lancement : le jeu repart de la copie gardée sur ton appareil.',
          '📊 Classement : ta ligne est recalculée dès que tu l’ouvres, celles des autres toutes les 10 minutes.',
        ],
      },
      {
        date: '26 nov.', title: 'Texte du Portefeuille corrigé', tag: 'corrigé',
        points: [
          '🪙 Le Portefeuille ne dit plus que les pièces ne s’échangent jamais contre des cartes : depuis le marché, c’est possible entre joueurs.',
        ],
      },
      {
        date: '26 nov.', title: 'Photos de profil visibles partout', tag: 'corrigé',
        points: [
          '🖼️ Une photo de profil importée ne s’affichait que sur la page profil. Elle apparaît maintenant aussi dans le classement, le chat, les amis, le marché et les jeux.',
        ],
      },
      {
        date: '26 nov.', title: 'Les 14 Merveilles du monde deviennent des 6★', tag: 'corrigé',
        points: [
          '🏛️ Les 14 Merveilles ne sont plus des cartes secrètes : ce sont des 6★ comme les autres, qui tombent du pack Monde et du Bebou Pack. Leur décor en 3D ne change pas.',
          '📚 Si tu en avais déjà une, elle est gardée et passe en 6★.',
        ],
      },
      {
        date: '26 nov.', title: 'Encore des 6★ en plein écran', tag: 'amélioré',
        points: [
          '🖼️ 26 cartes 6★ de plus passent en plein écran, centrées sur le visage (Ninho, « Libérée, délivrée »…).',
        ],
      },
      {
        date: '26 nov.', title: 'Des 5★ et 6★ en plein écran', tag: 'amélioré',
        points: [
          '🖼️ Environ 650 cartes 5★ et 6★ dont la photo est horizontale passent en plein écran, centrées sur le visage, au lieu d’être posées entières dans un cadre.',
        ],
      },
      {
        date: '26 nov.', title: 'Des 6★ mieux cadrées', tag: 'amélioré',
        points: [
          '🖼️ Les 6★ dont la photo est carrée (Diam’s…) passent en plein écran, centrées sur le visage, au lieu d’être posées entières dans un cadre.',
        ],
      },
      {
        date: '26 nov.', title: '🎄 Le calendrier de l’Avent', tag: 'nouveau',
        points: [
          '🎁 Nouvel onglet Événement : du 1er au 24 décembre, une case par jour. Une case oubliée se rattrape jusqu’au 31 décembre.',
          '📦 Au total : 95 boosters, 13 000 pièces et, le 24, un God Pack avec au moins une 6★.',
          '❄️ 9 cosmétiques de Noël à garder pour toujours : 3 cadres, 2 bannières, 2 animations de profil (neige, aurore boréale) et 2 ouvertures de booster.',
        ],
      },
      {
        date: '25 nov.', title: 'Fin de la saison 0 : les récompenses', tag: 'nouveau',
        points: [
          '🏆 La saison 0 se termine le 30 novembre : 1er un God pack, 2e 20 boosters, 3e 15 boosters, 4e à 10e 10 boosters, et 1 booster pour les autres dès une carte gagnée.',
          '🎖️ Le top 3 gagne le titre « Podium de la saison 0 » et le cadre « Podium de saison » ; tout joueur qui a ouvert au moins 100 boosters dans la saison gagne le titre « Participant de la saison 0 ».',
          '🤫 Pity 6★ : le compteur ne bouge plus avant que la 6★ soit révélée.',
        ],
      },
      {
        date: '26 nov.', title: 'Des illustrations pour plus de 350 cartes', tag: 'amélioré',
        points: [
          '🖼️ Plus de 350 cartes qui n’avaient pas d’image en ont une : Dofus, Wakfu, Genshin Impact, Summoners War, Fast & Furious, X-Men, esport…',
          '✨ Une centaine de visuels remplacés, surtout des 6★ : musique, foot, esport, animés.',
          '🗂️ Les départements et régions de France ont leur propre famille, séparée des pays.',
          '🎵 Nouvelles musiques en fond des 6★ : les génériques français de Code Lyoko, South Park, Yu-Gi-Oh! et Inazuma Eleven, Kaamelott, et les thèmes de Zelda et Crash Bandicoot.',
          '🎶 Plus de 100 extraits ajoutés aux 6★ Musique, et de la musique pour Suits, Bakuman, Fortnite, Dofus, Wakfu, Genshin Impact et les champions du monde 1998 et 2018.',
        ],
      },
      {
        date: '25 nov.', title: 'Le grand rangement : 848 nouvelles cartes', tag: 'nouveau',
        points: [
          '🆕 848 nouvelles cartes : Dofus et Wakfu, Genshin Impact, Summoners War, Studio Ghibli, catch, esport LoL et CS, paralympiques, X-Men, Élite, Fast & Furious…',
          '🗂️ Albums rangés autrement : le foot par poste (attaquants, milieux, défenseurs, gardiens, entraîneurs), les voitures par origine, un seul album Ghibli, Yu-Gi-Oh et Pays, régions & départements ; les Paralympiques ont leur propre famille ; « Chansons » devient « Singles ».',
          '⭐ Plus de 500 cartes changent d’étoiles (nouvelles 6★ : Roman Reigns, Nuguri, Canyon, m0NESY, NiKo, Chihiro, Totoro…).',
          '🔁 Les cartes en double (Hulk Hogan acteur et catch…) n’en font plus qu’une : tes exemplaires passent sur la carte gardée, rien n’est perdu.',
        ],
      },
      {
        date: '24 nov.', title: 'Musiques d’entrée, ondes en couleur', tag: 'amélioré',
        points: [
          '🎵 Ondes sonores en couleur : les graves au centre, les aigus sur les bords ; elles suivent la grosse caisse et scintillent sur les aigus.',
          '🤼 Chaque catcheur 6★ arrive sur sa musique d’entrée : The Undertaker, Stone Cold, The Rock, John Cena, Triple H…',
          '🏆 « Ramenez la coupe à la maison » pour Griezmann et Kanté, « RISE » pour le Championnat du monde de LoL, « Take Over » pour ShowMaker.',
          '🎮 Les 6★ League of Legends jouent la musique de la Faille de l’invocateur (saison 1), Palworld son thème.',
          '📺 Nouveaux openings : Assassination Classroom, Steins;Gate, Detective Conan, Doraemon, Mushoku Tensei, Seven Deadly Sins… Rambo, Aizen, et « Inferno » pour l’Éclipse de Berserk.',
          '🖼️ 42 cartes en pleine illustration : Perceval, le Joker recentrés, Rimuru, Subaru, Michonne, Thierry Henry, Randy Orton…',
        ],
      },
      {
        date: '23 nov.', title: 'Roulette resserrée, nouvelles 6★', tag: 'amélioré',
        points: [
          '🎲 Roulette : un seul numéro par tirage. La mise : 1 500 pièces, 2 cartes 5★ ou 1 carte 6★ (les 4★ ne se misent plus).',
          '🆕 Deux nouvelles 6★ : Rocket (Galactik Football) et Mount & Blade.',
          '⭐ Harvey Specter et Dwayne Johnson passent en 6★.',
          '🏀 Daiki Aomine joue « Misdirection » (Kuroko\'s Basket).',
          '🖼️ 43 cartes en pleine illustration : Rem, Rias Gremory, Obi-Wan Kenobi, Rick Grimes, Neymar, Céline Dion, Rayman 2…',
          '🗑️ La carte Antoine Daniel est retirée du jeu.',
        ],
      },
      {
        date: '20 nov.', title: 'Musiques des films et des jeux, nouvelles 6★', tag: 'amélioré',
        points: [
          '📺 Le prochain ajout de cartes arrive début décembre : les émissions télé, avec leurs candidats et présentateurs. Dis-nous lesquelles tu veux dans le mini-sondage.',
          '🎬 Les 6★ de films et de jeux vidéo jouent la musique de leur film ou de leur jeu : Star Wars, Harry Potter, Le Parrain, Rocky, Final Fantasy, The Last of Us, Minecraft, Halo… 86 en tout.',
          '🕵️ L Lawliet joue « L no Theme » (Death Note).',
          '⭐ Michael Scott, Suguru Getou, Haruka Nanase et Knight passent en 6★.',
          '🖼️ 36 cartes en pleine illustration, mieux cadrées : Kakashi, Sasuke, Sanji, L, le Joker, Dexter, Brimstone, Scooby-Doo…',
        ],
      },
      {
        date: '17 nov.', title: 'V3 : le jeu plus vivant sous le doigt', tag: 'amélioré',
        points: [
          '📖 Collection : touche une carte, elle s’envole jusqu’à la visionneuse et revient se poser à sa place quand tu fermes.',
          '👍 Effeuille tes classeurs : dans la visionneuse, glisse le pouce sur la tranche à droite pour passer les cartes ; ça freine sur les 5★ et 6★.',
          '🔄 Une carte de dos se retourne en la tirant au doigt vers la droite, autour de sa tranche.',
          '✂️ Déchirure : la soudure du booster résiste par crans, une fente de lumière s’ouvre ; lâche en route, le pli reste.',
          '🎵 Fin d’ouverture : tes pièces arrivent d’un coup, en musique, sur un compteur à rouleaux.',
          '🎲 Jeux : garde le doigt appuyé pour accélérer ×3,5, les cartes du duel se retournent, la bille de la roulette rebondit vraiment.',
          '⚖️ Échanges : une balance penche du côté le plus lourd, et un échange accepté est scellé.',
          '⚡ Plus fluide partout : roue des boosters, visionneuse, Forge, Atelier, marché, molette de la Collection, chat avec le clavier, notifications à balayer.',
        ],
      },
      {
        date: '17 nov.', title: 'Génériques des séries et nouvelles images 6★', tag: 'amélioré',
        points: [
          '📺 Les 6★ de séries jouent leur générique : Friends, Game of Thrones, Breaking Bad, Stranger Things, Les Soprano, Malcolm… 56 séries et films en tout.',
          '🦸 Marvel MCU : les 6★ jouent le thème des Avengers d’Alan Silvestri. Hellsing : « The World without Logos ».',
          '⭐ Aelita (Code Lyoko) et Palworld passent en 6★.',
          '🖼️ 27 cartes en pleine illustration, mieux cadrées : Alucard, Sukuna, Wolverine, Jett, Reyna, Killjoy, E.T.…',
          '🔥 Forge : tes doublons sont rangés par étoile (1★, 2★, 3★…) ; quand tu en avais beaucoup, seuls les 1★ s’affichaient. Rien n’était perdu.',
          '🛠️ Gros tirages : le bandeau ne montre plus certaines cartes en triple après un changement de menu.',
        ],
      },
      {
        date: '15 nov.', title: 'Musiques 6★, cartes et profil', tag: 'amélioré',
        points: [
          '🎵 Les musiques des 6★ tournent en boucle tant que tu restes sur la carte, et les chansons démarrent au refrain.',
          '🎶 Nouvelles musiques : GODS pour Faker, Zeus, Oner et Keria, Ranbu no Melody pour Bleach, See You Again pour Fast & Furious, Clubbed to Death pour Neo… et des reprises remplacées par l’original.',
          '⚔️ Demon Slayer : Tengen, Muichirou, Mitsuri, Gyoumei, Obanai et Sanemi passent en 6★.',
          '⚽ Inazuma Eleven : les noms de la version française (Mark Evans, Axel Blaze…).',
          '🎮 Gumayusi passe en 6★. Carlos Ruiz rejoint le baseball, et « Balde de Ubaldis », doublon de Marion Bartoli, est retirée.',
          '🖼️ 79 cartes en pleine illustration, et des visages mieux cadrés.',
          '👤 Profil plus aéré.',
        ],
      },
      {
        date: '15 nov.', title: 'Dessins animés : le générique des 6★', tag: 'nouveau',
        points: [
          '📺 Une 6★ de dessin animé (Marge Simpson, Bob l’éponge, Albator, Heidi, Grizzy…) joue maintenant le générique de son dessin animé, à l’ouverture comme dans la Collection : les 55, dans 49 dessins animés. En français quand le générique français existe, sinon l’original.',
        ],
      },
      {
        date: '15 nov.', title: 'Collection : choisis ton affichage', tag: 'amélioré',
        points: [
          '🔲 Cartes et albums : choisis la taille de la grille à côté de la recherche. Sur PC, 2 rangées de 6, 4 rangées de 8 ou 6 rangées de 10, toujours entières à l’écran. Sur téléphone, de plus en plus de cartes par rangée.',
          '↕️ Le défilement s’arrête toujours sur une rangée entière. Sur téléphone, la rangée se cale juste sous le haut de l’écran.',
        ],
      },
      {
        date: '15 nov.', title: 'Profil : construis ton univers', tag: 'nouveau',
        points: [
          '🎨 Personnaliser : un atelier plein écran, avec l’aperçu de ton profil en direct. Sur téléphone il reste collé en haut, sur PC il est à côté des choix.',
          '🖼️ 41 nouveautés : 13 fonds (certains animés), 13 cadres dessinés, 9 écritures pour ton titre et 6 vitrines. Ta couleur les teinte tous.',
          '🔗 Accords : un cadre et un fond de la même matière se répondent. Feu + Braise, Néon + Synthwave, Pixel + Damier… il y en a 10.',
          '🔒 Verrouillé ne veut plus dire caché : tu vois l’élément en vrai, ce qu’il faut faire et où tu en es. Touche-le pour l’essayer.',
          '🎖️ Succès : 49 paliers de plus (137 en tout), du très facile au très long, et une nouvelle échelle « Tous les thèmes ». Toutes les nouveautés s’y gagnent.',
          '💬 Ton cadre et ton titre s’affichent aussi dans le chat, chez tes amis et au classement.',
          '🪙 Pièces : pendant une ouverture, plus de « +N » à chaque booster. Elles arrivent toutes à la fin, une fois les cartes révélées, et remplissent le compteur.',
          '🚪 À ta prochaine visite, le jeu t’amène une fois sur « Personnaliser » pour te montrer tout ça. Tu refermes quand tu veux.',
        ],
      },
      {
        date: '14 nov.', title: 'v2.0.1 à v2.0.8 : les retouches de la sortie', tag: 'amélioré',
        points: [
          'Notifications : le jeu te propose de les activer à chaque connexion, et tous les types sont actifs par défaut (réglables dans ton profil).',
          'Échanges : dans « Choisir autre chose », tu peux demander n’importe quelle carte de l’autre joueur (filtres par étoile et recherche) ; hors de ses doublons, il valide.',
          'Envies : « Je veux l’album » (ou toute une famille) en un toucher, depuis l’album dans la Collection.',
          'Carte tirée : un bouton « Collection » vers son album, et où tu en es (15/235 · 2,4 %).',
          'Collection : sur ordinateur, 2 rangées de 6 cartes, un cran de molette = une rangée, et un bouton « Doublons ».',
          'Animations : elles sont toujours actives, même si ton appareil demande de les réduire (skins CS en 3D compris).',
          'Collection : le défilement s’arrête rangée par rangée, deux rangées entières toujours visibles sur ordinateur.',
          'Couleurs : une teinte par jeu, des barres de classement colorées, et les succès colorés selon leur avancement.',
          'Jeux : une règle graduée bien visible pour les scores du Pack Battle et du Battle Royale, sans effet de lumière à la fin.',
          'Grosses collections : au-delà de 8 000 cartes différentes, la collection et le profil s’affichent de nouveau.',
          'Cartes 5★ : le cadre « Suisse » est de retour sur les 5★ à photo horizontale.',
          'Battle Royale : sur ordinateur, les cartes s’affichent en grand sur toute la largeur.',
          'Collection : les 5★ et 6★ ne sont plus floues dans la grille.',
          'Extraits : un curseur de volume dans l’étiquette du morceau, retenu sur ton appareil.',
          'Visionneuse : « Rejouer » en haut, les boutons rangés sous la carte, et ils s’effacent quand tu zoomes.',
          'Collection : la barre des filtres reste collée en haut quand tu descends.',
          'Chat général : seulement les messages, les drops restent dans Gros tirages.',
          'Images : 95 cartes 6★ de plus en pleine illustration.',
          'Anglais : l’heure des gros tirages et quelques onglets s’affichaient mal, c’est réglé.',
        ],
      },
      {
        date: '13 nov.', title: 'Corrections : Star Wars et The Mandalorian, Oner et ShowMaker, nouvelles images', tag: 'corrigé',
        points: [
          'Star Wars et The Mandalorian : Grogu, le Mandalorien, Cobb Vanth et Koska Reeves rejoignent l’album The Mandalorian.',
          'Oner et ShowMaker passent 6★.',
          'Nouvelles images : Iron Man recadré, 15 cartes The Walking Dead, Will Smith, Captain America, Soldat de l’Hiver, Scarlet Witch, Joey Tribbiani, Jeff Tuche, Rex, Ben 10, ZywOo, Oner, ShowMaker, Dembélé, Fernando Alonso, Ballon d’Or, LaLiga, Zelda, Alan Wake II, PNL, Idol et d’autres.',
        ],
      },
      {
        date: '12 nov.', title: 'Plus de 6★ en pleine illustration, nouvelles images et vrais taux des boosters', tag: 'amélioré',
        points: [
          'Pleine illustration : 208 cartes 6★ dont la photo était posée en bande passent en plein cadre (photos recadrées sur le visage ; pochettes, voitures et groupes gardés en entier sur un fond tiré de l’image).',
          'Nouvelles images pour 77 cartes : Gojo, Kaneki, Aizen, Byakuya, Lelouch, Minato, Shikamaru, Mulan, Neo, John Wick, Indiana Jones, Louis de Funès, François Pignon, Pierre Brochant, Perceval, Arthur (Kaamelott), Kanye West, Orelsan, Stevie Wonder, One Direction, Thomas Müller, Gerrard, Kanté, Neuer, s1mple, apEX, Keria, Neon, Tracer, Séphiroth, Heineken, la Nissan GT-R, la Skyline R34…',
          'Norman fait des vidéos est retiré du jeu.',
          'Fiche booster : les vrais taux. Les pourcentages par carte tombent juste (100 % au total), le god pack et la pity sont comptés (6★ : 1 booster sur 38,6), la chance de chaque carte aussi, et le World Pack affiche la chance de ses Merveilles secrètes.',
          'Le nombre de cartes affiché suit le vrai catalogue : {CARTES} cartes à collectionner (les Bébous verrouillées ne sont plus comptées).',
          'Extraits : American Idiot joue enfin American Idiot (c’était 21 Guns), Pump It et Bande organisée le bon morceau, et Francis Poulenc a le sien. 20 chansons ont aussi le bon artiste imprimé (Bad → Michael Jackson, Someone Like You → Adele…).',
        ],
      },
      {
        date: '12 nov.', title: 'Les nouvelles 6★ Musique ont leur extrait', tag: 'nouveau',
        points: [
          'Les chansons, artistes et albums passés en 6★ jouent maintenant leur extrait de 30 s quand on les tire et dans la visionneuse.',
        ],
      },
      {
        date: '11 nov.', title: 'Pop Culture et Sport : 3 024 nouvelles cartes', tag: 'nouveau',
        points: [
          'Animés : 1 843 nouveaux personnages dans les séries déjà présentes (Toji Fushiguro, Himiko Toga, Bokuto, Akaza, Escanor, Echidna, Dabi…), de 1★ à 4★.',
          'Musique : 1 136 nouvelles chansons des artistes déjà dans le jeu, de 1★ à 4★.',
          'Sport : 45 joueurs de Ligue 1 (Kvaratskhelia, Désiré Doué, João Neves, Lucas Hernandez…).',
          'Les 5★ et 6★ ne changent pas : la collection est juste plus fournie.',
        ],
      },
      {
        date: '11 nov.', title: 'Échanges repensés, booster du moment et saisons', tag: 'nouveau',
        points: [
          'Échanges : sous chaque carte, qui l’a, qui la vend et qui la veut. « Pour toi » prépare des échanges tout faits avec tes envies : on demande en un toucher, l’autre accepte, choisit une autre carte ou refuse. Ton bouton « Protéger » garde une carte hors des propositions.',
          'Booster du moment : un booster en édition limitée, avec son compte à rebours en tête de la boutique.',
          'Saisons : chaque mois, un classement des nouvelles cartes gagnées, des boosters pour tout le monde à la fin, un cadre et un titre pour le podium.',
          'Animations d’ouverture à gagner : la brûlure (succès Braise) et l’éventail (succès Cartographe), à choisir dans la fiche d’un booster.',
          'Aussi : les cartes que tu n’as pas montrent leur illustration floutée, les gants et un sticker CS 6★ en 3D, des apôtres dans l’Éclipse, de nouveaux sons pour les 6★, une collection plus rapide à mettre à jour.',
        ],
      },
      {
        date: '11 nov.', title: '56 chansons en 6★, Finn d’Adventure Time', tag: 'nouveau',
        points: [
          'Nouvelles 6★ : Give Me the Night, Temperature, Plus près des étoiles, Caravane, Le Temps des cathédrales, Je ne suis pas un héros, Laisse pas traîner ton fils, Gravé dans la roche, Suicide social, Le monde ou rien, Mosaïque solitaire, Avant la douane, et les grands classiques (Lettre à Élise, Le Lac des cygnes, La Chevauchée des Walkyries…).',
          'Openings d’animés en 6★ : Unravel, KICK BACK, Kaikai Kitan, Guren no Yumiya, Sign, crossing field, Peace Sign, Idol, Black Rover, Brave Shine, Snow Fairy, Fly High!! et d’autres.',
          'Passent en 6★ : Locked Out of Heaven, Take on Me, Wonderwall, In the End, Dream On, Every Breath You Take, Californication, L’Aziza, Ne me quitte pas, Petite Marie, La Boulette… Chaque 6★ joue son extrait.',
          'Finn l’Humain (Adventure Time) arrive en 6★. Gérard Depardieu est retiré du jeu.',
        ],
      },
      {
        date: '11 nov.', title: 'Skins CS 6★ en 3D et Éclipse pour Berserk', tag: 'nouveau',
        points: [
          'Dans la visionneuse, les skins Counter-Strike 6★ apparaissent en 3D dans la carte : la caméra zoome, puis le doigt, la souris ou le gyroscope font tourner l’arme.',
          'Les 6★ Berserk ont leur propre animation, l’Éclipse, à l’ouverture comme dans la visionneuse.',
        ],
      },
      {
        date: '11 nov.', title: 'Nouveau tri des étoiles : Pop Culture, World et Sport', tag: 'amélioré',
        points: [
          'Pop Culture : 530 cartes montent en étoiles, dont 335 qui passent en 6★ (Leonardo DiCaprio, Morgan Freeman, Louis de Funès, Bruce Lee, Astérix et Obélix, les capitaines de Bleach, Blue Lock…).',
          'World : 75 cartes changent d’étoiles (Paris, Heineken et la Nissan GT-R passent en 6★, par exemple).',
          'Sport : 287 cartes changent d’étoiles (Ousmane Dembélé, T1 et Rey Mysterio passent en 6★). Antoine Dupont, Tadej Pogačar, Naoya Inoue et Hikaru Nakamura quittent les 6★.',
          'Les cartes déjà tirées suivent toutes seules : collection, vitrine, échanges et annonces en cours.',
        ],
      },
      {
        date: '11 nov.', title: '37 cartes 5★ et 6★ avec une meilleure image', tag: 'corrigé',
        points: [
          'Nouvelles images pour Eminem, Bruno Mars, Chris Brown, Charles Aznavour, Allumer le feu, Tchikita, Mon fils ma bataille, Iron Man, Hulk, Han Solo, Yoda, le Joker, Ron Weasley, Michael Scofield, Fernand Naudin, Jess Day et Jayce.',
          'Animés : Ichigo, Kisuke Urahara, Eren, Giyuu, Shikamaru, Ippo, Aquamarine, Yuno Gasai, Exodia et le Dragon Blanc aux Yeux Bleus.',
          'Sport : Zidane, Deschamps, Alex Ferguson, Kobe Bryant, Evander Holyfield, Bugha, Footix et WrestleMania. Et aussi Ratchet et les Maki.',
        ],
      },
      {
        date: '11 nov.', title: 'Sport Pack : 278 nouvelles cartes Sport & Esport', tag: 'nouveau',
        points: [
          'Esport : nouveaux joueurs pros sur League of Legends (anciens et nouveaux), Counter-Strike, Valorant, Call of Duty, Apex Legends (Zer0 6★, Reps, Yulariman et Blinkzr 5★) et Fortnite.',
          'Sport : Lin Dan (6★), Lee Chong Wei, Gao Ling et Carolina Marín (Badminton) ; Shohei Ohtani (6★), Aaron Judge et Bobby Witt Jr. (Baseball) ; Shai Gilgeous-Alexander (Basketball) ; Félix et Alexis Lebrun (6★, Tennis de table) ; Luke Littler (6★), Luke Humphries et Gian van Veen (Fléchettes) ; The Rock (6★, Catch) ; Remco Evenepoel et Paul Seixas (Cyclisme) ; Efren Reyes et Raymond Ceulemans (Billard).',
          'Passent en 6★ : Antoine Dupont (Rugby), Tadej Pogačar (Cyclisme), Naoya Inoue (Boxe) et Hikaru Nakamura (Échecs) — les cartes déjà tirées suivent toutes seules.',
        ],
      },
      {
        date: '10 nov.', title: 'Retours de Hugo : le Marché, des cartes plus grandes, l’ouverture plus rapide', tag: 'nouveau',
        points: [
          'Nouveau Marché dans Échanges : mets une carte en vente à prix fixe, en pièces, et achète celles des autres en un geste (pas d’enchères : le premier qui achète l’a).',
          'Échanges en trois onglets clairs : Marché, Avec un ami, Offres.',
          'Ouverture : « Direct 4★ » va droit à ta première 4★ (ou ouvre tout le booster s’il n’y en a pas), sans faire défiler les autres ; la déchirure fait beaucoup moins de bruit.',
          'La pity en haut à droite ne bouge plus qu’une fois le booster fini : plus de spoil.',
          'Contrats : 10 cartes pour chaque étoile, de 1★ à 5★.',
          'Collection : cartes plus grandes, moins par rangée. Et tu peux voir la collection complète des autres depuis leur profil.',
          'Retour des formes rondes et de la police ronde sur les boosters, avec des touches de couleur.',
          'Toutes les 5★ en pleine illustration ; les 6★ d’animés jouent l’opening de leur animé, et les extraits manquants des 6★ Musique sont arrivés (Au DD…).',
        ],
      },
      {
        date: '10 nov.', title: 'Tout le jeu passe au style de l’espace Jeux', tag: 'amélioré',
        points: [
          'Collection, Échanges, Classement, Succès, Amis, Profil, Suggestions : même dessin que l’espace Jeux — noir, traits fins, coins droits, repères aux angles.',
          'Grands titres de page, étiquettes en capitales, textes plus lisibles (surtout au téléphone).',
          'Boutons, onglets, menus et fenêtres identiques d’une page à l’autre. Les cartes, les boosters et l’ouverture ne changent pas.',
        ],
      },
      {
        date: '10 nov.', title: 'Nouveau son : plus doux, plus proche, plus précis', tag: 'amélioré',
        points: [
          'Tous les sons courants sont refaits en « matière » : carton, feutre, bois, alu froissé — fini les bips aigus.',
          'Tout ce qui se touche répond par un petit « toc » feutré, placé là où tu touches.',
          'Les souffles suivent la vitesse des animations, et les impacts tombent pile sur l’image.',
          'Plus léger pour le téléphone : les sons sont fabriqués une fois au lancement, puis simplement relus.',
        ],
      },
      {
        date: '10 nov.', title: 'Profil : vitrine au glisser-déposer, page plus lisible', tag: 'amélioré',
        points: [
          'Vitrine : touche une carte de ta collection pour l’ajouter, touche-la encore pour la retirer. Glisse-la sur une case pour la placer, glisse les cartes de la vitrine pour changer leur ordre, ou hors de la vitrine pour les retirer (au téléphone : maintiens la carte, puis glisse).',
          'Pendant que tu choisis, la vitrine reste en haut de l’écran ; « Compléter auto » remplit les cases vides avec tes meilleures cartes.',
          'Tableau du profil rangé : trois chiffres clés, puis Activité, Collection, Raretés et Univers, avec un code couleur (bleu = progression, vert = activité, doré = succès, arc-en-ciel = 6★).',
        ],
      },
      {
        date: '10 nov.', title: 'Vos suggestions traitées plus vite', tag: 'amélioré',
        points: [
          'Tom et Hugo ont un nouvel outil pour lire vos suggestions et vos cartes signalées, et régler vos soucis (boosters manquants, parrainage, échange bloqué) en quelques secondes. Continuez à tout signaler dans l’onglet Suggestions !',
        ],
      },
      {
        date: '10 nov.', title: 'Toujours la dernière version', tag: 'amélioré',
        points: [
          'Quand une mise à jour sort, le jeu se met à jour tout seul la prochaine fois que tu le rouvres (ou que tu reviens dessus), même installé sur l’écran d’accueil. Jamais pendant une ouverture de booster, et tu restes connecté.',
          'Un souci d’affichage ? Menu du profil → « Réparer et mettre à jour » : le jeu vide ses caches et recharge la dernière version.',
        ],
      },
      {
        date: '10 nov.', title: 'Classement réparé', tag: 'corrigé',
        points: [
          'Le classement ne s’affichait plus depuis que les collections ont beaucoup grossi : il revient, et s’ouvre plus vite.',
          'Ta ligne est à jour dès que tu ouvres le classement ; celles des autres se mettent à jour toutes les 5 minutes.',
        ],
      },
      {
        date: '10 nov.', title: 'Sondage : à toi de choisir la suite', tag: 'nouveau',
        points: [
          'Un petit sondage d’une minute s’ouvre à la connexion : les univers que tu veux collectionner, les nouveautés de jeu qui te tentent, ta note du jeu et un mot libre. Les réponses décident de ce qui arrive en premier.',
          '« Plus tard » le referme : il revient une heure après, tant qu’il n’est pas rempli.',
        ],
      },
      {
        date: '10 nov.', title: 'Cartes 6★ : leur scène partout', tag: 'amélioré',
        points: [
          'Ouvrir une carte 6★ dans la Collection, les Échanges, les Contrats, le Profil ou les Gros tirages rejoue la scène de sa famille (cartouche, vinyle, case de manga, tunnel…), puis la carte se retourne. Un toucher passe la scène ; « Rejouer » relance la version complète.',
          'Les 26 scènes ont été retravaillées : la carte de la scène est le vrai dos en aluminium brossé, elle se raccorde à la carte sans à-coup, et les textes sont plus lisibles sur téléphone.',
        ],
      },
      {
        date: '10 nov.', title: 'Berserk : six nouvelles cartes', tag: 'nouveau',
        points: [
          'Six nouvelles cartes Berserk au-delà de l’Âge d’or, dans le booster Pop Culture : Femto, le Chevalier Squelette et Guts (Armure du Berserker) en 6★, Schierke, Farnese et Serpico en 5★.',
          'L’Éclipse : un booster qui cache une carte Berserk 5★ ou 6★ se trahit — sa lueur vire au rouge sang, puis, une fois ouvert, le soleil noir se lève au-dessus d’un lac pendant que « Behelit » joue en fond.',
        ],
      },
      {
        date: '9 nov.', title: 'Échanges : « Accepter » réparé, et trouver qui a une carte', tag: 'nouveau',
        points: [
          'Le bouton « Accepter » d’un échange reçu marche du premier coup (il fallait parfois toucher la fine barre d’équilibre au milieu avant).',
          'Échanges → « Trouver une carte » : cherche n’importe quelle carte du jeu, puis « Qui l’a ? » montre les joueurs qui la possèdent et combien ils en ont de libres. « Échanger » ouvre l’échange avec la carte déjà demandée : il ne reste qu’à choisir ce que tu donnes.',
          'Collection : « Chercher un propriétaire » sur la fiche d’une carte, et toucher une carte qui te manque montre directement qui l’a.',
          'Recherche de cartes plus souple partout : plusieurs mots dans n’importe quel ordre (« pikachu pokemon », « messi foot »), sans se soucier des accents ni des apostrophes, l’univers ou l’artiste, le numéro, ou « 6★ » pour les étoiles.',
        ],
      },
      {
        date: '8 nov.', title: 'God pack, échanges réparés et tout ce qui a changé depuis la V1', tag: 'nouveau',
        points: [
          'GOD PACK : 1 booster sur 1 000 est un god pack. Que des cartes 4★ et plus, au moins une 5★ et une 6★, et sa propre animation à l’ouverture. Toute la bande est prévenue quand quelqu’un en ouvre un.',
          'Échanges : le bouton « Accepter » d’un échange reçu marche à nouveau (il était devenu illisible et ne répondait pas toujours). Il ouvre maintenant une confirmation « Oui, échanger » qui reste affichée, et si l’échange coince, la raison reste écrite dans l’échange.',
          'Visages : plus de 600 cartes recadrées pour que le visage soit en entier, et plus caché sous le nom.',
          'Patrick Bruel et tout ce qui le concerne (ses chansons, Le Prénom) sont retirés du jeu.',
          'Pack Battle : tirages deux fois plus lents, les deux cartes du tirage en grand au centre, et les deux colonnes de la même taille à la fin.',
          'Battle Royale : on peut miser de 1 à 5 boosters, le même nombre pour tout le monde. Le total d’étoiles de toutes tes cartes départage.',
          '« Image à revoir » : un bouton dans toutes les visionneuses (collection, profil, échanges, contrats, ouverture) pour nous signaler une image buguée ou absente en un geste.',
          'Nouvelles illustrations pour 27 cartes 5★ et 6★ (Michael Jordan, Usain Bolt, Altaïr, Ciri, Edward Elric…).',
          'Les cartes qui n’avaient pas de vraie image sont retirées du jeu (les 5★ et 6★ restent le temps de leur en trouver une).',
          'Raretés revues : certaines stars surtout connues hors d’Europe et des États-Unis descendent en étoiles.',
          'Pitbull : l’extrait joué est maintenant « International Love ».',
          'Discord : les 6★ et les cartes secrètes tirées y sont annoncées avec la carte de face, en grand, et le nom du joueur. Connecté avec Discord ? Tu reçois tout seul le rôle « Card » sur le serveur.',
        ],
      },
      {
        date: '7 nov.', title: 'Version 1 — Bébou Cartes', tag: 'nouveau',
        points: [
          'Saison 1 : tout le monde repart de zéro. Compte avec Discord ou un simple pseudo, 15 boosters offerts et recharge ×2 pendant tes 24 premières heures.',
          'La roulette démarre avec un pot de base : des pièces et une carte 6★ offertes par le club.',
          '{CARTES} cartes à collectionner dans 4 thèmes — Gaming, Pop Culture, Sport et World — plus des cartes secrètes.',
          '5 boosters (Bebou, Gaming, Popculture, Sport, World), 1 booster offert toutes les 5 minutes (jusqu’à 15 en réserve), ouvertures par 5 ou 10.',
          'Collection par familles et albums, classeurs, la Forge et les Contrats pour transformer tes doublons.',
          'Échanges directs entre amis et tableau d’offres ouvert à tous.',
          'Succès à paliers : à chaque palier, une récompense — pièces, boosters, titres, badges ou cadres animés.',
          'Profil personnalisable, classement, amis et parrainage, espace Jeux.',
          'Une grosse mise à jour par mois : nouvelles cartes, nouvelles fonctionnalités. Tout sera annoncé ici.',
        ],
      },
    ],
  },
];
