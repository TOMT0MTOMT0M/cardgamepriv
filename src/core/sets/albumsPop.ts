/**
 * (15/12/2026, Hugo) GROS ALBUMS « POP CULTURE » — même mécanisme que albumsJeux.ts (applyAlbums) : chaque licence (« shrek »)
 * verse ses cartes dans son gros album et reste imprimée sur la carte ; un petit album déjà fini compte toujours.
 * Harry Potter garde son id (titre unique). Marvel MCU, DC, Star Wars, Ghibli : déjà seuls, absents d'ici. FICHIER TENU À LA MAIN.
 */
import type { AlbumJeu } from './albumsJeux';

export const ALBUMS_POP: readonly AlbumJeu[] = [
  // films
  { id: "harry-potter", label: "Harry Potter", code: "HAP", en: "Harry Potter",
    licences: ["harry-potter", "harry-potter-animaux-fantastiques"] },
  // films
  { id: "pop-album-fantasy-sagas", label: "Fantasy & sagas", code: "FAS", en: "Fantasy & sagas",
    licences: ["le-seigneur-des-anneaux", "le-monde-de-narnia", "a-la-croisee-des-mondes", "l-histoire-sans-fin", "le-labyrinthe-de-pan", "conan-le-barbare", "highlander", "le-magicien-d-oz", "percy-jackson", "hunger-games", "twilight", "labyrinthe", "divergent", "wicked"] },
  // films
  { id: "pop-album-disney-les-classiques", label: "Disney : les classiques", code: "DIS", en: "Disney classics",
    licences: ["blanche-neige", "cendrillon", "bambi", "peter-pan", "pinocchio", "la-belle-au-bois-dormant", "les-101-dalmatiens", "les-aristochats", "le-livre-de-la-jungle", "robin-des-bois", "merlin-l-enchanteur", "winnie-l-ourson", "mary-poppins", "la-petite-sirene", "la-belle-et-la-bete", "aladdin", "le-roi-lion", "pocahontas", "le-bossu-de-notre-dame", "hercule", "mulan", "tarzan"] },
  // films
  { id: "pop-album-pixar", label: "Pixar", code: "PIX", en: "Pixar",
    licences: ["1001-pattes", "toy-story", "le-monde-de-nemo", "les-indestructibles", "cars", "ratatouille", "wall-e", "la-haut", "monstres-academy", "vice-versa", "coco", "le-voyage-d-arlo", "onward", "soul", "luca", "rebelle", "elemental"] },
  // films
  { id: "pop-album-animation-disney-dreamworks-cie", label: "Animation : Disney, DreamWorks & cie", code: "AND", en: "Animation: Disney, DreamWorks & co",
    licences: ["kuzco", "lilo-stitch", "la-princesse-et-la-grenouille", "raiponce", "la-reine-des-neiges", "vaiana", "zootopie", "encanto", "shrek", "kung-fu-panda", "madagascar", "dragons", "l-age-de-glace", "moi-moche-et-mechant", "spider-man-new-generation", "l-etrange-noel-de-m-jack", "coraline", "kirikou", "kpop-demon-hunters", "hotel-transylvanie", "le-geant-de-fer", "le-prince-d-egypte", "les-croods", "les-mondes-de-ralph", "les-nouveaux-heros", "paddington", "tous-en-scene", "wallace-et-gromit", "shaun-le-mouton"] },
  // films
  { id: "pop-album-horreur-frissons", label: "Horreur & frissons", code: "HOF", en: "Horror & thrills",
    licences: ["ca", "chucky", "conjuring", "l-exorciste", "halloween", "les-griffes-de-la-nuit", "ring", "saw", "scream", "shining", "vendredi-13", "psychose", "gremlins", "beetlejuice", "la-famille-addams", "the-substance", "misery", "le-silence-des-agneaux", "seven", "les-dents-de-la-mer", "destination-finale", "insidious", "terrifier"] },
  // films
  { id: "pop-album-science-fiction", label: "Science-fiction", code: "SCI", en: "Science fiction",
    licences: ["alien", "avatar", "blade-runner", "dune", "e-t", "ex-machina", "inception", "independence-day", "interstellar", "matrix", "men-in-black", "la-planete-des-singes", "predator", "ready-player-one", "robocop", "terminator", "2001-l-odyssee-de-l-espace", "le-cinquieme-element", "seul-sur-mars", "armageddon", "donnie-darko", "v-pour-vendetta", "retour-vers-le-futur"] },
  // films
  { id: "pop-album-aventure-blockbusters", label: "Aventure & blockbusters", code: "AVE", en: "Adventure & blockbusters",
    licences: ["godzilla-kong", "jurassic-park", "transformers", "indiana-jones", "pirates-des-caraibes", "jumanji", "benjamin-gates", "la-momie", "les-goonies", "charlie-et-la-chocolaterie", "gladiator", "troie", "300", "braveheart", "titanic", "sos-fantomes"] },
  // films
  { id: "pop-album-action-espions", label: "Action & espions", code: "ACT", en: "Action & spies",
    licences: ["fast-furious", "james-bond", "john-wick", "mission-impossible", "die-hard", "rambo", "rocky", "taken", "jason-bourne", "kingsman", "mad-max", "top-gun", "l-arme-fatale", "rush-hour", "commando", "karate-kid", "le-flic-de-beverly-hills", "kill-bill", "heat", "bad-boys"] },
  // films
  { id: "pop-album-gangsters-westerns-thrillers", label: "Gangsters, westerns & thrillers", code: "GAN", en: "Gangsters, westerns & thrillers",
    licences: ["le-parrain", "scarface", "les-affranchis", "casino", "il-etait-une-fois-en-amerique", "pulp-fiction", "reservoir-dogs", "snatch", "les-infiltres", "the-usual-suspects", "no-country-for-old-men", "training-day", "ocean-s-eleven", "le-loup-de-wall-street", "django-unchained", "inglourious-basterds", "le-bon-la-brute-et-le-truand", "il-etait-une-fois-dans-l-ouest", "taxi-driver", "orange-mecanique", "shutter-island", "le-prestige", "gone-girl", "fight-club", "oldboy", "parasite-film"] },
  // films
  { id: "pop-album-grands-classiques", label: "Grands classiques", code: "GRA", en: "Great classics",
    licences: ["forrest-gump", "la-ligne-verte", "les-evades", "la-liste-de-schindler", "il-faut-sauver-le-soldat-ryan", "apocalypse-now", "full-metal-jacket", "platoon", "casablanca", "autant-en-emporte-le-vent", "la-vie-est-belle", "cinema-paradiso", "le-cercle-des-poetes-disparus", "will-hunting", "rain-man", "le-truman-show", "seul-au-monde", "un-jour-sans-fin", "american-history-x", "black-swan", "whiplash", "la-la-land", "dirty-dancing", "grease", "barbie", "oppenheimer", "edward-aux-mains-d-argent", "sixieme-sens", "mme-doubtfire", "sister-act", "maman-j-ai-rate-l-avion", "le-mask", "very-bad-trip", "austin-powers", "les-blues-brothers", "scott-pilgrim", "le-grinch", "high-school-musical", "le-diable-s-habille-en-prada", "mean-girls", "pitch-perfect", "scary-movie"] },
  // films
  { id: "pop-album-cinema-francais", label: "Cinéma français", code: "CIN", en: "French cinema",
    licences: ["amelie-poulain", "delicatessen", "un-long-dimanche-de-fiancailles", "jeanne-d-arc", "le-grand-bleu", "les-choristes", "la-haine", "banlieue-13", "taxi", "wasabi", "leon", "nikita", "mesrine", "un-prophete", "borsalino", "le-professionnel", "intouchables", "the-artist", "fantomas", "asterix-obelix-films", "les-visiteurs", "le-comte-de-monte-cristo", "les-trois-mousquetaires"] },
  // films
  { id: "pop-album-comedies-francaises", label: "Comédies françaises", code: "COF", en: "French comedies",
    licences: ["alibi-com", "babysitting", "balthazar", "bienvenue-chez-les-ch-tis", "brice-de-nice", "camping", "ducobu", "oss-117", "le-corniaud", "la-grande-vadrouille", "le-gendarme-de-saint-tropez", "le-diner-de-cons", "le-grand-blond-avec-une-chaussure-noire", "le-magnifique", "le-pere-noel-est-une-ordure", "le-prenom", "les-3-freres", "les-aventures-de-rabbi-jacob", "les-bronzes", "les-ripoux", "les-tontons-flingueurs", "les-tuche", "la-soupe-aux-choux", "la-verite-si-je-mens", "la-cite-de-la-peur", "la-chevre-et-les-comperes", "l-as-des-as", "l-operation-corned-beef", "qu-est-ce-qu-on-a-fait-au-bon-dieu"] },
  // series
  { id: "pop-album-sitcoms", label: "Sitcoms", code: "SIT", en: "Sitcoms",
    licences: ["friends", "how-i-met-your-mother", "the-big-bang-theory", "the-office-us", "brooklyn-nine-nine", "modern-family", "new-girl", "parks-and-recreation", "community", "scrubs", "seinfeld", "malcolm", "maries-deux-enfants", "that-70s-show", "arrested-development", "silicon-valley", "une-nounou-d-enfer", "le-prince-de-bel-air", "la-fete-a-la-maison", "la-vie-de-famille", "madame-est-servie", "ma-famille-d-abord", "tout-le-monde-deteste-chris", "notre-belle-famille", "arnold-et-willy", "alf", "ted-lasso", "the-good-place", "fleabag", "two-and-a-half-men"] },
  // series
  { id: "pop-album-series-ados", label: "Séries ados", code: "SER", en: "Teen series",
    licences: ["beverly-hills-90210", "dawson", "les-freres-scott", "gossip-girl", "newport-beach", "pretty-little-liars", "riverdale", "13-reasons-why", "euphoria", "sex-education", "skins", "skam-france", "heartstopper", "outer-banks", "elite", "teen-wolf", "glee", "off-campus", "premiers-baisers", "helene-et-les-garcons", "sous-le-soleil", "the-end-of-the-f-ing-world", "emily-in-paris", "gilmore-girls", "7-a-la-maison", "ginny-georgia"] },
  // series
  { id: "pop-album-disney-channel-nickelodeon", label: "Disney Channel & Nickelodeon", code: "DIN", en: "Disney Channel & Nickelodeon",
    licences: ["hannah-montana", "la-vie-de-palace-de-zack-et-cody", "les-sorciers-de-waverly-place", "icarly", "drake-et-josh", "zoey-101", "victorious", "phenomene-raven", "lizzie-mcguire", "jessie", "incorrigible-cory", "sauves-par-le-gong", "sabrina-l-apprentie-sorciere", "petite-merveille", "power-rangers", "h2o", "descendants"] },
  // series
  { id: "pop-album-polars-enquetes", label: "Polars & enquêtes", code: "POL", en: "Crime & detective series",
    licences: ["les-experts", "esprits-criminels", "ncis", "new-york-unite-speciale", "castle", "bones", "le-mentalist", "monk", "columbo", "arabesque", "psych", "mindhunter", "true-detective", "broadchurch", "luther", "sherlock", "poirot", "les-petits-meurtres-d-agatha-christie", "mare-of-easttown", "only-murders-in-the-building", "twin-peaks", "bron", "killing-eve", "murder", "blacklist", "person-of-interest", "fbi-duo-tres-special", "reacher", "the-rookie", "slow-horses", "the-night-agent", "le-bureau-des-legendes", "homeland", "24", "designated-survivor", "mr-robot", "the-punisher", "lupin-serie", "jack-ryan"] },
  // series
  { id: "pop-album-crime-mafia", label: "Crime & mafia", code: "CRE", en: "Crime & mafia",
    licences: ["breaking-bad", "better-call-saul", "les-soprano", "the-wire", "narcos", "narcos-mexico", "peaky-blinders", "boardwalk-empire", "ozark", "sons-of-anarchy", "gomorra", "la-casa-de-papel", "berlin", "prison-break", "dexter", "you", "fargo", "weeds", "mafiosa", "braquo", "engrenages", "family-business", "squid-game", "the-glory", "the-gentlemen-serie"] },
  // series
  { id: "pop-album-drames-series-medicales", label: "Drames & séries médicales", code: "DRA", en: "Dramas & medical series",
    licences: ["billions", "succession", "yellowstone", "mad-men", "house-of-cards", "scandal", "suits", "the-white-lotus", "the-bear", "severance", "adolescence", "big-little-lies", "desperate-housewives", "revenge", "shameless", "californication", "entourage", "sex-and-the-city", "ugly-betty", "this-is-us", "grey-s-anatomy", "dr-house", "urgences", "the-good-doctor", "the-pitt", "doc-martin", "crash-landing-on-you", "extraordinary-attorney-woo", "goblin", "queen-of-tears"] },
  // series
  { id: "pop-album-series-de-science-fiction", label: "Séries de science-fiction", code: "SES", en: "Sci-fi series",
    licences: ["stranger-things", "lost", "dark", "black-mirror", "westworld", "the-expanse", "fringe", "x-files", "battlestar-galactica", "firefly", "doctor-who", "star-trek", "stargate-sg-1", "stargate-atlantis", "heroes", "the-100", "silo", "fallout", "the-mandalorian", "les-revenants", "alice-in-borderland", "code-quantum", "le-visiteur-du-futur", "manifest"] },
  // series
  { id: "pop-album-series-de-super-heros", label: "Séries de super-héros", code: "SRI", en: "Superhero series",
    licences: ["the-umbrella-academy", "the-boys", "smallville", "arrowverse", "gotham", "wandavision", "gen-v", "the-penguin"] },
  // series
  { id: "pop-album-series-fantasy", label: "Séries fantasy", code: "SEF", en: "Fantasy series",
    licences: ["game-of-thrones", "house-of-the-dragon", "les-anneaux-de-pouvoir", "the-witcher", "la-roue-du-temps", "shadow-and-bone", "merlin-bbc", "once-upon-a-time", "good-omens", "the-sandman", "xena-la-guerriere", "highlander-serie"] },
  // series
  { id: "pop-album-vampires-sorcieres-horreur", label: "Vampires, sorcières & horreur", code: "VAM", en: "Vampires, witches & horror",
    licences: ["lucifer", "supernatural", "buffy", "charmed", "vampire-diaries", "true-blood", "grimm", "american-horror-story", "the-walking-dead", "hannibal", "mercredi", "sweet-home", "all-of-us-are-dead", "shadowhunters", "the-haunting-of-hill-house", "the-originals"] },
  // series
  { id: "pop-album-series-historiques", label: "Séries historiques", code: "SRE", en: "Historical series",
    licences: ["vikings", "the-last-kingdom", "spartacus", "rome", "les-tudors", "les-borgia", "versailles", "the-crown", "downton-abbey", "bridgerton", "outlander", "shogun", "black-sails", "band-of-brothers", "chernobyl", "babylon-berlin", "un-village-francais", "the-handmaid-s-tale", "la-petite-maison-dans-la-prairie", "dr-quinn-femme-medecin", "le-jeu-de-la-dame"] },
  // series
  { id: "pop-album-series-cultes-des-annees-80-90", label: "Séries cultes des années 80-90", code: "SEC", en: "Cult 80s-90s series",
    licences: ["dallas", "dynastie", "k2000", "magnum", "macgyver", "l-agence-tous-risques", "supercopter", "alerte-a-malibu", "sherif-fais-moi-peur", "starsky-et-hutch", "miami-vice", "inspecteur-derrick", "cobra-kai"] },
  // series
  { id: "pop-album-series-francaises", label: "Séries françaises", code: "SRS", en: "French series",
    licences: ["kaamelott", "camera-cafe", "bref", "scenes-de-menages", "un-gars-une-fille", "fais-pas-ci-fais-pas-ca", "plus-belle-la-vie", "dix-pour-cent", "hpi", "astrid-et-raphaelle", "candice-renoir", "capitaine-marleau", "josephine-ange-gardien", "julie-lescaut", "navarro", "commissaire-moulin", "les-cordier-juge-et-flic", "maigret", "profilage", "une-famille-formidable", "clem", "baron-noir", "valide", "en-place", "fiasco", "hero-corp", "noob", "kaboul-kitchen", "vis-a-vis", "h"] },
  // dessins
  { id: "pop-album-les-simpson-series-pour-adultes", label: "Les Simpson & séries pour adultes", code: "SIP", en: "The Simpsons & adult animation",
    licences: ["les-simpson", "futurama", "les-griffin", "american-dad", "south-park", "rick-et-morty", "bojack-horseman", "hazbin-hotel", "invincible", "castlevania-netflix", "avatar-le-dernier-maitre-de-l-air", "arcane", "helluva-boss", "the-amazing-digital-circus"] },
  // dessins
  { id: "pop-album-cartoons-classiques-dessins-animes-des-petits", label: "Cartoons classiques & dessins animés des petits", code: "CAC", en: "Classic cartoons & preschool shows",
    licences: ["looney-tunes", "tom-et-jerry", "scooby-doo", "les-pierrafeu", "peanuts", "garfield", "les-animaniacs", "le-monde-magique-de-disney", "babar", "barbapapa", "bob-le-bricoleur", "bluey", "dora-l-exploratrice", "franklin", "le-bus-magique", "les-teletubbies", "masha-et-michka", "maya-l-abeille", "molang", "oui-oui", "pat-patrouille", "peppa-pig", "sam-le-pompier", "t-choupi", "my-little-pony", "la-panthere-rose", "hello-kitty", "le-muppet-show", "betty-boop", "woody-woodpecker", "calvin-et-hobbes", "mafalda", "petit-ours-brun", "trotro"] },
  // dessins
  { id: "pop-album-cartoon-network-nickelodeon", label: "Cartoon Network & Nickelodeon", code: "CAO", en: "Cartoon Network & Nickelodeon",
    licences: ["bob-l-eponge", "adventure-time", "regular-show", "le-monde-incroyable-de-gumball", "gravity-falls", "steven-universe", "the-owl-house", "amphibia", "phineas-et-ferb", "kim-possible", "danny-fantome", "jimmy-neutron", "les-razmoket", "he-arnold", "doug", "catdog", "johnny-bravo", "courage-le-chien-froussard", "dexter-da", "les-supers-nanas", "samurai-jack", "ben-10", "teen-titans", "big-city-greens", "la-cour-de-recre", "les-maitres-de-l-univers", "tortues-ninja", "bakugan", "monster-high", "ninjago"] },
  // dessins
  { id: "pop-album-dessins-animes-francais", label: "Dessins animés français", code: "DEF", en: "French cartoons",
    licences: ["miraculous", "code-lyoko", "totally-spies", "martin-mystere", "wakfu", "galactik-football", "oggy-et-les-cafards", "zig-et-sharko", "grizzy-et-les-lemmings", "les-zinzins-de-l-espace", "kaeloo", "foot-2-rue", "titeuf", "kid-paddle", "les-sisters", "boule-et-bill", "spirou", "gaston-lagaffe", "marsupilami", "lucky-luke", "tintin", "les-schtroumpfs", "yakari", "il-etait-une-fois-la-vie", "les-mysterieuses-cites-d-or", "ulysse-31", "jayce", "inspecteur-gadget", "remi-sans-famille", "princesse-sarah", "heidi", "albator", "capitaine-flam", "cobra", "winx-club"] },
  // anime
  { id: "pop-album-films-d-animation-japonais", label: "Films d’animation japonais", code: "FIL", en: "Japanese animated films",
    licences: ["a-silent-voice", "akira", "ghost-in-the-shell-film", "le-garcon-et-la-bete", "paprika", "perfect-blue", "suzume", "weathering-with-you", "wolf-children", "your-name", "promare"] },
  // anime
  { id: "pop-album-anime-classiques", label: "Anime classiques", code: "ANC", en: "Classic anime",
    licences: ["cat-s-eye", "city-hunter", "doraemon", "goldorak", "gundam", "lady-oscar", "ranma-1-2", "initial-d", "pokemon-anime", "mazinger-z", "ashita-no-joe", "dragon-quest-dai", "magic-knight-rayearth"] },
  // anime
  { id: "pop-album-anime-romance-tranche-de-vie", label: "Anime : romance & tranche de vie", code: "ANR", en: "Anime: romance & slice of life",
    licences: ["anohana", "k-on", "orange", "rent-a-girlfriend", "your-lie-in-april", "kids-on-the-slope", "monogatari", "saiki-kusuo", "kimi-ni-todoke", "medalist", "ouran"] },
  // anime
  { id: "pop-album-anime-action-dark-fantasy", label: "Anime : action & dark fantasy", code: "ANA", en: "Anime: action & dark fantasy",
    licences: ["angels-of-death", "claymore", "deadman-wonderland", "elfen-lied", "erased", "fate", "kaiji", "kakegurui", "kingdom-manga", "madoka-magica", "reborn", "seven-deadly-sins-four-knights", "20th-century-boys", "gachiakuta", "kagurabachi", "vagabond", "darling-in-the-franxx"] },
];
