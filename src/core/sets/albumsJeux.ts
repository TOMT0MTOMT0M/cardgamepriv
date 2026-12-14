/**
 * GROS ALBUMS « JEUX VIDÉO » (14/12/2026, Hugo) — 182 petites familles réunies en une quarantaine d'albums d'environ
 * 80 cartes ou plus (chacun pourra porter un titre unique). FICHIER TENU À LA MAIN : c'est la source du rangement.
 *
 * La base (Etoiles-8.xlsx → etoiles.ts) continue de ranger chaque carte dans sa LICENCE (« jv-kirby ») ; `applyAlbums`
 * (themesCore.ts) déplace ensuite toute la licence dans son album et garde la licence sur la carte (`licence`) : c'est
 * elle qui reste imprimée en grand. Une carte ajoutée à une licence listée ici rejoint donc son album toute seule.
 *  - un album regroupé a un NOUVEL id (sinon sa prime, déjà touchée pour le mini-album, serait perdue), sauf ceux qui
 *    portent un titre unique (jv-mario, jv-dofus) ;
 *  - Genshin, Palworld, Summoners War, Zelda, Final Fantasy, Pokémon (jeux) : déjà seuls dans leur album, absents d'ici ;
 *  - `cartes` : exceptions, sorties d'une licence fourre-tout (« EA divers ») vers l'album où on les cherche ;
 *  - licences sans carte aujourd'hui (Marvel Rivals, Zenless…) : leurs cartes arrivent (lanceur › Admin › À créer).
 */
export interface AlbumJeu {
  id: string;
  label: string;
  code: string;
  en: string;
  licences: readonly string[];
  cartes?: readonly string[];
}
export const ALBUMS_JEUX: readonly AlbumJeu[] = [
  {
    id: "jv-mario", label: "Mario & Donkey Kong", code: "MAR", en: "Mario & Donkey Kong",
    licences: ["jv-mario", "jv-donkey-kong", "jv-wario", "jv-yoshi"],
    cartes: ["jv-retro-arcade-donkey-kong-jr"],
  },
  {
    id: "jv-album-nintendo", label: "Héros Nintendo", code: "NHE", en: "Nintendo Heroes",
    licences: ["jv-nintendo-divers", "jv-fire-emblem", "jv-metroid", "jv-kirby", "jv-animal-crossing", "jv-star-fox", "jv-xenoblade", "jv-splatoon", "jv-pikmin", "jv-mother-earthbound", "jv-super-smash-bros", "jv-f-zero"],
  },
  {
    id: "jv-album-monstres", label: "Digimon, Monster Hunter & Yo-kai", code: "MON", en: "Digimon, Monster Hunter & Yo-kai",
    licences: ["jv-digimon", "jv-monster-hunter", "jv-yo-kai-watch"],
    cartes: ["jv-ea-divers-wild-hearts", "jv-tales-of-namco-divers-god-eater", "jv-konami-divers-yu-gi-oh-forbidden-memories", "jv-konami-divers-yu-gi-oh-master-duel", "jv-konami-divers-yu-gi-oh-duel-links"],
  },
  {
    id: "jv-album-sega", label: "Sonic, Yakuza & Sega", code: "SGA", en: "Sonic, Yakuza & Sega",
    licences: ["jv-sega-classiques", "jv-sonic", "jv-like-a-dragon-yakuza", "jv-shenmue"],
  },
  {
    id: "jv-album-jrpg", label: "Dragon Quest, Kingdom Hearts & Persona", code: "JRP", en: "Dragon Quest, Kingdom Hearts & Persona",
    licences: ["jv-dragon-quest", "jv-kingdom-hearts", "jv-persona", "jv-square-enix-divers", "jv-tales-of-namco-divers", "jv-disgaea", "jv-shin-megami-tensei", "jv-ni-no-kuni", "jv-skies-of-arcadia", "jv-chrono-trigger"],
    cartes: ["jv-capcom-divers-breath-of-fire", "jv-konami-divers-suikoden-ii", "jv-nintendo-divers-golden-sun-obscure-aurore", "jv-nintendo-divers-golden-sun", "jv-playstation-divers-dark-cloud", "jv-playstation-divers-dark-cloud-2", "jv-playstation-divers-rogue-galaxy", "jv-sega-classiques-phantasy-star-online", "jv-sega-classiques-shining-force", "jv-sega-classiques-valkyria-chronicles", "jv-stardew-terraria-indes-gestion-sea-of-stars", "jv-stardew-terraria-indes-gestion-chained-echoes", "jv-xbox-divers-blue-dragon", "jv-xbox-divers-lost-odyssey"],
  },
  {
    id: "jv-album-mobile", label: "Brawl Stars, Clash Royale & mobile", code: "MOB", en: "Brawl Stars, Clash Royale & Mobile",
    licences: ["jv-clash-of-clans-supercell", "jv-brawl-stars", "jv-jeux-mobile-casual", "jv-temple-run-runners", "jv-angry-birds", "jv-plants-vs-zombies", "jv-candy-crush", "jv-pokemon-tcg-pocket", "jv-infinity-nikki"],
    cartes: ["jv-retro-arcade-bounce-nokia", "jv-retro-arcade-snake-nokia", "jv-retro-arcade-space-impact", "jv-sega-classiques-angry-birds-2", "jv-ea-divers-bejeweled", "jv-ea-divers-peggle", "jv-ubisoft-divers-hungry-shark"],
  },
  {
    id: "jv-album-zenless-wuthering", label: "Zenless Zone Zero & Wuthering Waves", code: "ZWW", en: "Zenless Zone Zero & Wuthering Waves",
    licences: ["jv-wuthering-waves", "jv-zenless-zone-zero"],
  },
  {
    id: "jv-dofus", label: "Dofus & Wakfu", code: "DOF", en: "Dofus & Wakfu",
    licences: ["jv-dofus", "jv-wakfu"],
  },
  {
    id: "jv-album-blizzard-mmo", label: "Warcraft, Overwatch, Diablo & MMO", code: "BLZ", en: "Warcraft, Overwatch, Diablo & MMOs",
    licences: ["jv-warcraft", "jv-overwatch", "jv-mmo", "jv-dota-2", "jv-diablo", "jv-starcraft"],
    cartes: ["jv-battle-royale-and-fps-online-paladins", "jv-battle-royale-and-fps-online-smite", "jv-mobile-mmo-competitif-arena-of-valor", "jv-valve-divers-dota-2", "jv-valve-divers-artifact"],
  },
  {
    id: "jv-album-tekken-soulcalibur", label: "Tekken & Soulcalibur", code: "TKS", en: "Tekken & Soulcalibur",
    licences: ["jv-tekken", "jv-soulcalibur"],
  },
  {
    id: "jv-album-street-mortal", label: "Street Fighter & Mortal Kombat", code: "SMK", en: "Street Fighter & Mortal Kombat",
    licences: ["jv-mortal-kombat", "jv-street-fighter"],
  },
  {
    id: "jv-album-combat", label: "King of Fighters, Guilty Gear & combat", code: "CBT", en: "King of Fighters, Guilty Gear & Fighters",
    licences: ["jv-the-king-of-fighters-fatal-fury", "jv-guilty-gear", "jv-autres-jeux-de-combat", "jv-capcom-divers", "jv-jeux-dragon-ball-anime"],
    cartes: ["jv-playstation-divers-playstation-all-stars-battle-royale", "jv-sega-classiques-akira-yuki", "jv-sega-classiques-virtua-fighter-5", "jv-sega-classiques-virtua-fighter-2", "jv-xbox-divers-killer-instinct", "jv-konami-divers-metal-slug", "jv-konami-divers-metal-slug-3", "jv-konami-divers-metal-slug-2", "jv-konami-divers-metal-slug-x"],
  },
  {
    id: "jv-album-gta-mafia", label: "GTA, Red Dead & Mafia", code: "GTM", en: "GTA, Red Dead & Mafia",
    licences: ["jv-gta", "jv-red-dead-redemption", "jv-take-two-divers", "jv-saints-row", "jv-mafia", "jv-rockstar", "jv-sleeping-dogs"],
    cartes: ["jv-activision-divers-prototype", "jv-battle-royale-and-fps-online-payday-2", "jv-ea-divers-the-saboteur", "jv-square-enix-divers-sleeping-dogs", "jv-ubisoft-divers-driver"],
  },
  {
    id: "jv-album-tom-clancy", label: "Rainbow Six & Splinter Cell", code: "TCL", en: "Rainbow Six & Splinter Cell",
    licences: ["jv-rainbow-six", "jv-splinter-cell", "jv-ghost-recon-division"],
  },
  {
    id: "jv-album-battle-royale", label: "Fortnite, Apex & battle royale", code: "BRY", en: "Fortnite, Apex & Battle Royale",
    licences: ["jv-fortnite", "jv-apex-legends", "jv-battle-royale-and-fps-online"],
    cartes: ["jv-activision-divers-destiny", "jv-activision-divers-destiny-2", "jv-ea-divers-anthem", "jv-horreur-and-survie-remnant-2", "jv-horreur-and-survie-remnant-from-the-ashes", "jv-mmo-warframe", "jv-mobile-mmo-competitif-pubg-mobile", "jv-playstation-divers-helldivers-2", "jv-playstation-divers-concord", "jv-playstation-divers-helldivers", "jv-square-enix-divers-outriders", "jv-stardew-terraria-indes-gestion-deep-rock-galactic", "jv-take-two-divers-evolve", "jv-titanfall-apex-apex-legends"],
  },
  {
    id: "jv-album-guerre", label: "Call of Duty, Halo & Battlefield", code: "WAR", en: "Call of Duty, Halo & Battlefield",
    licences: ["jv-call-of-duty", "jv-halo", "jv-battlefield", "jv-gears-of-war", "jv-crysis", "jv-titanfall-apex", "jv-medal-of-honor"],
    cartes: ["jv-battle-royale-and-fps-online-arma-2", "jv-battle-royale-and-fps-online-hell-let-loose", "jv-battle-royale-and-fps-online-arma-3", "jv-battle-royale-and-fps-online-bodycam", "jv-battle-royale-and-fps-online-delta-force", "jv-battle-royale-and-fps-online-squad", "jv-playstation-divers-killzone-2", "jv-playstation-divers-resistance-fall-of-man", "jv-playstation-divers-killzone", "jv-playstation-divers-resistance-2", "jv-take-two-divers-spec-ops-the-line"],
  },
  {
    id: "jv-album-fps", label: "Half-Life, Doom, BioShock & Borderlands", code: "FPS", en: "Half-Life, Doom, BioShock & Borderlands",
    licences: ["jv-borderlands", "jv-valve-divers", "jv-doom", "jv-half-life", "jv-dishonored", "jv-portal", "jv-quake", "jv-wolfenstein", "jv-bioshock-persos", "jv-atomic-heart"],
    cartes: ["jv-battle-royale-and-fps-online-serious-sam", "jv-battle-royale-and-fps-online-unreal", "jv-battle-royale-and-fps-online-unreal-tournament-2004", "jv-battle-royale-and-fps-online-bulletstorm", "jv-battle-royale-and-fps-online-painkiller", "jv-battle-royale-and-fps-online-unreal-tournament", "jv-take-two-divers-duke-nukem", "jv-take-two-divers-duke-nukem-3d", "jv-take-two-divers-duke-nukem-forever", "jv-square-enix-divers-deus-ex", "jv-square-enix-divers-deus-ex-human-revolution", "jv-square-enix-divers-thief-ii", "jv-square-enix-divers-deus-ex-mankind-divided", "jv-square-enix-divers-thief", "jv-take-two-divers-bioshock", "jv-take-two-divers-bioshock-infinite", "jv-take-two-divers-bioshock-2"],
  },
  {
    id: "jv-album-super-heros", label: "Marvel Rivals, Star Wars & super-héros", code: "SHE", en: "Marvel Rivals, Star Wars & Superheroes",
    licences: ["jv-warner-bros", "jv-star-wars-classiques", "jv-playstation-divers", "jv-marvel-rivals", "jv-batman-arkham", "jv-infamous", "jv-marvel-s-spider-man", "jv-marvel-snap"],
    cartes: ["jv-autres-jeux-de-combat-injustice", "jv-autres-jeux-de-combat-injustice-2", "jv-autres-jeux-de-combat-multiversus", "jv-licences-diverses-harry-potter-et-le-prisonnier-d-azkaban", "jv-licences-diverses-harry-potter-a-l-ecole-des-sorciers-ps1", "jv-square-enix-divers-marvel-s-guardians-of-the-galaxy", "jv-square-enix-divers-marvel-s-avengers", "jv-ubisoft-divers-avatar-frontiers-of-pandora", "jv-baldur-s-gate-star-wars-kotor", "jv-ea-divers-star-wars-battlefront-ii-2017", "jv-ea-divers-star-wars-jedi-fallen-order", "jv-ea-divers-star-wars-battlefront-2015", "jv-ea-divers-star-wars-jedi-survivor", "jv-ea-divers-star-wars-squadrons", "jv-mmo-star-wars-the-old-republic", "jv-ubisoft-divers-star-wars-outlaws"],
  },
  {
    id: "jv-album-souls", label: "Dark Souls & Elden Ring", code: "SOU", en: "Dark Souls & Elden Ring",
    licences: ["jv-elden-ring-persos", "jv-dark-souls", "jv-sekiro-elden-ring-activision", "jv-bloodborne", "jv-lies-of-p", "jv-black-myth", "jv-lords-of-the-fallen", "jv-fromsoftware-persos"],
    cartes: ["jv-playstation-divers-bloodborne", "jv-playstation-divers-demon-s-souls", "jv-tales-of-namco-divers-code-vein"],
  },
  {
    id: "jv-album-skyrim-witcher", label: "Skyrim, Fallout & The Witcher", code: "SFW", en: "Skyrim, Fallout & The Witcher",
    licences: ["jv-fallout", "jv-the-elder-scrolls", "jv-the-witcher", "jv-fable", "jv-cyberpunk-persos"],
    cartes: ["jv-baldur-s-gate-wasteland-3", "jv-starfield-evil-within-starfield", "jv-take-two-divers-the-outer-worlds", "jv-capcom-divers-dragon-s-dogma", "jv-capcom-divers-dragon-s-dogma-2", "jv-indes-action-recents-mount-and-blade-ii-bannerlord", "jv-indes-action-recents-chivalry-2", "jv-indes-action-recents-kingdom-come-deliverance", "jv-indes-action-recents-kingdom-come-deliverance-ii", "jv-indes-action-recents-mordhau", "jv-indes-action-recents-mount-and-blade-warband", "jv-indes-action-recents-myth-of-empires", "jv-indes-action-recents-mount-and-blade", "jv-ubisoft-divers-for-honor", "jv-warner-bros-shadow-of-mordor", "jv-warner-bros-shadow-of-war", "jv-xbox-divers-hellblade-ii", "jv-xbox-divers-avowed", "jv-xbox-divers-hellblade"],
  },
  {
    id: "jv-album-rpg", label: "Baldur's Gate, Mass Effect & Clair Obscur", code: "RPG", en: "Baldur's Gate, Mass Effect & Clair Obscur",
    licences: ["jv-baldur-s-gate", "jv-mass-effect", "jv-clair-obscur", "jv-dragon-age"],
    cartes: ["jv-indes-action-recents-clair-obscur-expedition-33"],
  },
  {
    id: "jv-album-horreur", label: "Resident Evil, Silent Hill & horreur", code: "HOR", en: "Resident Evil, Silent Hill & Horror",
    licences: ["jv-resident-evil", "jv-horreur-and-survie", "jv-five-nights-at-freddy-s", "jv-silent-hill", "jv-dead-space", "jv-alan-wake-control", "jv-starfield-evil-within", "jv-little-nightmares", "jv-alone-in-the-dark", "jv-dead-by-daylight", "jv-poppy-playtime"],
    cartes: ["jv-capcom-divers-dino-crisis", "jv-ea-divers-alice-madness-returns", "jv-koei-tecmo-fatal-frame", "jv-koei-tecmo-fatal-frame-ii", "jv-sega-classiques-alien-isolation"],
  },
  {
    id: "jv-album-plateforme", label: "Crash, Rayman, Ratchet & plateforme", code: "PLT", en: "Crash, Rayman, Ratchet & Platformers",
    licences: ["jv-crash-bandicoot", "jv-ratchet-and-clank", "jv-banjo-kazooie", "jv-rayman", "jv-jak-and-daxter", "jv-sly-cooper", "jv-xbox-divers", "jv-spyro", "jv-littlebigplanet", "jv-astro-bot", "jv-oddworld", "jv-earthworm-jim", "jv-bubsy", "jv-psychonauts"],
    cartes: ["jv-activision-divers-skylanders-spyro-s-adventure", "jv-activision-divers-skylanders-giants", "jv-licences-diverses-mario-plus-the-lapins-cretins-kingdom-battle", "jv-licences-diverses-les-lapins-cretins-la-grosse-aventure", "jv-playstation-divers-ape-escape", "jv-playstation-divers-croc-legend-of-the-gobbos", "jv-playstation-divers-medievil", "jv-playstation-divers-knack", "jv-playstation-divers-locoroco", "jv-playstation-divers-patapon", "jv-square-enix-divers-gex"],
  },
  {
    id: "jv-album-playstation", label: "God of War, The Last of Us & Uncharted", code: "PSX", en: "God of War, The Last of Us & Uncharted",
    licences: ["jv-god-of-war", "jv-uncharted", "jv-horizon", "jv-the-last-of-us", "jv-dead-rising", "jv-a-plague-tale", "jv-shadow-of-the-colossus", "jv-returnal"],
    cartes: ["jv-battle-royale-and-fps-online-dayz", "jv-horreur-and-survie-the-walking-dead-telltale", "jv-horreur-and-survie-7-days-to-die", "jv-horreur-and-survie-killing-floor-2", "jv-horreur-and-survie-killing-floor", "jv-horreur-and-survie-project-zomboid", "jv-horreur-and-survie-state-of-decay-2", "jv-horreur-and-survie-the-walking-dead-season-two", "jv-horreur-and-survie-world-war-z", "jv-playstation-divers-days-gone", "jv-ubisoft-divers-zombiu", "jv-valve-divers-left-4-dead-2", "jv-valve-divers-left-4-dead", "jv-warner-bros-dead-island", "jv-warner-bros-dying-light", "jv-warner-bros-back-4-blood", "jv-warner-bros-dying-light-2", "jv-xbox-divers-state-of-decay", "jv-playstation-divers-shadow-of-the-colossus", "jv-playstation-divers-ico", "jv-playstation-divers-the-last-guardian", "jv-playstation-divers-the-order-1886"],
  },
  {
    id: "jv-album-aventure", label: "Assassin's Creed, Far Cry & Tomb Raider", code: "AVT", en: "Assassin's Creed, Far Cry & Tomb Raider",
    licences: ["jv-assassin-s-creed", "jv-far-cry", "jv-tomb-raider", "jv-hitman", "jv-prince-of-persia", "jv-watch-dogs", "jv-mirror-s-edge", "jv-soul-reaver"],
    cartes: ["jv-square-enix-divers-just-cause-2", "jv-square-enix-divers-just-cause-3", "jv-square-enix-divers-just-cause", "jv-ubisoft-divers-beyond-good-and-evil", "jv-ubisoft-divers-immortals-fenyx-rising", "jv-ubisoft-divers-skull-and-bones", "jv-licences-diverses-007-quitte-ou-double", "jv-licences-diverses-007-nightfire", "jv-playstation-divers-syphon-filter", "jv-take-two-divers-manhunt", "jv-xbox-divers-indiana-jones-et-le-cercle-ancien"],
  },
  {
    id: "jv-album-metal-gear-dmc", label: "Metal Gear, Devil May Cry & samouraïs", code: "MGD", en: "Metal Gear, Devil May Cry & Samurai",
    licences: ["jv-metal-gear", "jv-devil-may-cry", "jv-koei-tecmo", "jv-nier", "jv-ghost-of-tsushima", "jv-bayonetta", "jv-stellar-blade", "jv-okami", "jv-death-stranding"],
    cartes: ["jv-battle-royale-and-fps-online-naraka-bladepoint", "jv-capcom-divers-amaterasu", "jv-capcom-divers-okami", "jv-capcom-divers-onimusha-3", "jv-capcom-divers-strider-hiryu", "jv-capcom-divers-onimusha", "jv-indes-action-recents-sifu", "jv-playstation-divers-rise-of-the-ronin", "jv-sega-classiques-joe-musashi", "jv-sega-classiques-shinobi", "jv-nintendo-divers-astral-chain", "jv-nintendo-divers-the-wonderful-101", "jv-playstation-divers-stellar-blade", "jv-square-enix-divers-2b", "jv-square-enix-divers-nier-automata", "jv-square-enix-divers-nier-replicant", "jv-square-enix-divers-nier-pere", "jv-konami-divers-zone-of-the-enders-2", "jv-playstation-divers-death-stranding", "jv-playstation-divers-death-stranding-2"],
  },
  {
    id: "jv-album-retro", label: "Tetris, Pac-Man, Mega Man & rétro", code: "RTR", en: "Tetris, Pac-Man, Mega Man & Retro",
    licences: ["jv-retro-arcade", "jv-castlevania", "jv-mega-man", "jv-pac-man-and-arcades-namco", "jv-konami-divers", "jv-activision-divers", "jv-another-world", "jv-flashback"],
    cartes: ["jv-tales-of-namco-divers-katamari-damacy", "jv-tales-of-namco-divers-klonoa", "jv-tales-of-namco-divers-mr-driller", "jv-tales-of-namco-divers-time-crisis", "jv-capcom-divers-ghosts-n-goblins", "jv-capcom-divers-1942", "jv-capcom-divers-final-fight", "jv-capcom-divers-ghouls-n-ghosts", "jv-capcom-divers-mike-haggar", "jv-capcom-divers-viewtiful-joe", "jv-square-enix-divers-legacy-of-kain-soul-reaver"],
  },
  {
    id: "jv-album-sports", label: "FIFA, NBA 2K & sports", code: "SPR", en: "FIFA, NBA 2K & Sports",
    licences: ["jv-fifa-fc", "jv-ea-divers", "jv-tony-hawk-s", "jv-inazuma-eleven"],
    cartes: ["jv-autres-jeux-de-combat-def-jam-fight-for-ny", "jv-take-two-divers-nba-2k", "jv-take-two-divers-nba-2k11", "jv-take-two-divers-nba-2k16", "jv-take-two-divers-smackdown-here-comes-the-pain", "jv-take-two-divers-wwe-2k14", "jv-take-two-divers-wwe-2k19", "jv-take-two-divers-wwe-smackdown-vs-raw-2007", "jv-take-two-divers-wwf-no-mercy", "jv-take-two-divers-nba-2k25", "jv-take-two-divers-wwe-2k24", "jv-ubisoft-divers-riders-republic", "jv-ubisoft-divers-steep", "jv-party-games-golf-it", "jv-party-games-golf-with-your-friends", "jv-konami-divers-pro-evolution-soccer-5", "jv-konami-divers-pro-evolution-soccer-6", "jv-konami-divers-iss-pro-evolution", "jv-konami-divers-pes-2013", "jv-konami-divers-efootball", "jv-sega-classiques-football-manager-2024", "jv-sega-classiques-football-manager-2020"],
  },
  {
    id: "jv-album-courses", label: "Gran Turismo, Need for Speed & courses", code: "RAC", en: "Gran Turismo, Need for Speed & Racing",
    licences: ["jv-rocket-league-and-courses", "jv-need-for-speed", "jv-forza", "jv-gran-turismo", "jv-simulateurs", "jv-ubisoft-divers", "jv-goat-simulator"],
    cartes: ["jv-activision-divers-blur", "jv-ea-divers-burnout-3-takedown", "jv-ea-divers-burnout-paradise", "jv-ea-divers-road-rash", "jv-playstation-divers-twisted-metal", "jv-playstation-divers-twisted-metal-2", "jv-playstation-divers-wipeout", "jv-playstation-divers-wipeout-2097", "jv-playstation-divers-motorstorm", "jv-playstation-divers-sweet-tooth", "jv-take-two-divers-midnight-club-3", "jv-take-two-divers-midnight-club-los-angeles", "jv-ea-divers-f1-24", "jv-sega-classiques-sega-rally", "jv-tales-of-namco-divers-ridge-racer", "jv-mmo-elite-dangerous", "jv-mmo-star-citizen", "jv-mmo-war-thunder", "jv-mmo-world-of-tanks", "jv-mmo-world-of-warships", "jv-stardew-terraria-indes-gestion-schedule-i", "jv-take-two-divers-kerbal-space-program", "jv-tales-of-namco-divers-ace-combat-7", "jv-xbox-divers-microsoft-flight-simulator"],
  },
  {
    id: "jv-album-strategie", label: "Age of Empires, Warhammer & stratégie", code: "STR", en: "Age of Empires, Warhammer & Strategy",
    licences: ["jv-warhammer", "jv-age-of-empires", "jv-command-and-conquer"],
    cartes: ["jv-ea-divers-black-and-white", "jv-ea-divers-dungeon-keeper", "jv-ea-divers-syndicate-1993", "jv-indes-action-recents-into-the-breach", "jv-nintendo-divers-advance-wars", "jv-strategie-and-gestion-heroes-of-might-and-magic-iii", "jv-strategie-and-gestion-wartales", "jv-strategie-and-gestion-battle-brothers", "jv-strategie-and-gestion-crusader-kings-iii", "jv-strategie-and-gestion-europa-universalis-iv", "jv-strategie-and-gestion-hearts-of-iron-iv", "jv-strategie-and-gestion-heroes-of-might-and-magic-ii", "jv-strategie-and-gestion-kingdom-two-crowns", "jv-strategie-and-gestion-stellaris", "jv-strategie-and-gestion-thronefall", "jv-take-two-divers-civilization-v", "jv-take-two-divers-civilization-iv", "jv-take-two-divers-civilization-vi", "jv-take-two-divers-xcom-enemy-unknown", "jv-take-two-divers-xcom-2", "jv-take-two-divers-civilization", "jv-take-two-divers-civilization-vii", "jv-sega-classiques-company-of-heroes", "jv-sega-classiques-total-war-rome", "jv-sega-classiques-total-war-warhammer", "jv-strategie-and-gestion-alerte-rouge-2", "jv-strategie-and-gestion-homeworld", "jv-strategie-and-gestion-rise-of-nations", "jv-strategie-and-gestion-stronghold", "jv-strategie-and-gestion-bad-north", "jv-strategie-and-gestion-c-and-c-generals", "jv-strategie-and-gestion-command-and-conquer-alerte-rouge", "jv-strategie-and-gestion-commandos-2", "jv-strategie-and-gestion-desperados-iii", "jv-strategie-and-gestion-empire-earth", "jv-strategie-and-gestion-northgard", "jv-strategie-and-gestion-they-are-billions", "jv-ubisoft-divers-the-settlers-ii", "jv-xbox-divers-age-of-empires-ii", "jv-xbox-divers-age-of-empires-iii", "jv-xbox-divers-age-of-mythology", "jv-xbox-divers-age-of-empires", "jv-xbox-divers-age-of-empires-iv"],
  },
  {
    id: "jv-album-gestion", label: "Les Sims, Stardew Valley & gestion", code: "SIM", en: "The Sims, Stardew Valley & Management",
    licences: ["jv-strategie-and-gestion", "jv-les-sims", "jv-ark", "jv-stardew-valley", "jv-terraria"],
    cartes: ["jv-battle-royale-and-fps-online-rust", "jv-horreur-and-survie-green-hell", "jv-horreur-and-survie-the-forest", "jv-horreur-and-survie-dredge", "jv-horreur-and-survie-sons-of-the-forest", "jv-horreur-and-survie-the-long-dark", "jv-horreur-and-survie-conan-exiles", "jv-indes-action-recents-enshrouded", "jv-indes-action-recents-grounded", "jv-mmo-trove", "jv-mmo-no-man-s-sky", "jv-mmo-once-human", "jv-stardew-terraria-indes-gestion-raft", "jv-stardew-terraria-indes-gestion-stardew-valley", "jv-stardew-terraria-indes-gestion-subnautica", "jv-stardew-terraria-indes-gestion-terraria", "jv-stardew-terraria-indes-gestion-dave-the-diver", "jv-stardew-terraria-indes-gestion-don-t-starve", "jv-stardew-terraria-indes-gestion-slime-rancher", "jv-stardew-terraria-indes-gestion-bugsnax", "jv-stardew-terraria-indes-gestion-core-keeper", "jv-stardew-terraria-indes-gestion-eastward", "jv-stardew-terraria-indes-gestion-monster-sanctuary", "jv-stardew-terraria-indes-gestion-ooblets", "jv-stardew-terraria-indes-gestion-subnautica-below-zero", "jv-stardew-terraria-indes-gestion-temtem", "jv-stardew-terraria-indes-gestion-v-rising", "jv-stardew-terraria-indes-gestion-valheim", "jv-ea-divers-theme-hospital", "jv-indes-action-recents-going-medieval", "jv-sega-classiques-two-point-hospital", "jv-ubisoft-divers-anno-1404", "jv-ubisoft-divers-anno-1800", "jv-xbox-divers-zoo-tycoon"],
  },
  {
    id: "jv-album-entre-amis", label: "Minecraft, Roblox & jeux entre amis", code: "AMI", en: "Minecraft, Roblox & Party Games",
    licences: ["jv-minecraft", "jv-roblox", "jv-party-games", "jv-classiques-navigateur-and-flash", "jv-mobile-mmo-competitif", "jv-guitar-hero", "jv-just-dance", "jv-among-us-fall-guys-persos", "jv-friday-night-funkin", "jv-peak", "jv-among-us", "jv-fall-guys"],
    cartes: ["jv-horreur-and-survie-r-e-p-o", "jv-horreur-and-survie-content-warning", "jv-horreur-and-survie-lethal-company", "jv-jeux-mobile-casual-stumble-guys", "jv-indes-action-recents-metal-hellsinger", "jv-jeux-mobile-casual-piano-tiles", "jv-konami-divers-dance-dance-revolution", "jv-nintendo-divers-rhythm-paradise", "jv-playstation-divers-parappa-the-rapper", "jv-playstation-divers-parappa", "jv-rocket-league-and-courses-beat-saber", "jv-rocket-league-and-courses-osu", "jv-sega-classiques-samba-de-amigo", "jv-sega-classiques-space-channel-5", "jv-stardew-terraria-indes-gestion-crypt-of-the-necrodancer", "jv-tales-of-namco-divers-taiko-no-tatsujin", "jv-xbox-divers-hi-fi-rush", "jv-jeux-mobile-casual-cookie-clicker", "jv-mmo-club-penguin", "jv-mmo-habbo"],
  },
  {
    id: "jv-album-indes", label: "Hollow Knight, Undertale & indés", code: "IND", en: "Hollow Knight, Undertale & Indies",
    licences: ["jv-stardew-terraria-indes-gestion", "jv-indes-action-recents", "jv-hades-persos", "jv-undertale-deltarune", "jv-hollow-knight", "jv-cuphead", "jv-isaac-persos", "jv-doki-doki-literature-club", "jv-hotline-miami", "jv-ultrakill", "jv-katana-zero", "jv-omori", "jv-megabonk", "jv-celeste", "jv-shovel-knight", "jv-ori", "jv-super-meat-boy", "jv-slay-the-spire", "jv-balatro", "jv-vampire-survivors"],
    cartes: ["jv-capcom-divers-asura-s-wrath", "jv-capcom-divers-lost-planet", "jv-ea-divers-mirror-s-edge", "jv-ea-divers-mirror-s-edge-catalyst", "jv-playstation-divers-gravity-rush", "jv-playstation-divers-kat-gravity-rush", "jv-xbox-divers-sunset-overdrive", "jv-playstation-divers-returnal", "jv-horreur-and-survie-rain-world", "jv-xbox-divers-ori-and-the-blind-forest", "jv-xbox-divers-ori-and-the-will-of-the-wisps", "jv-xbox-divers-psychonauts-2", "jv-xbox-divers-psychonauts"],
  },
  {
    id: "jv-album-histoire", label: "Life is Strange, Ace Attorney & jeux à histoire", code: "HIS", en: "Life is Strange, Ace Attorney & Story Games",
    licences: ["jv-narratifs-and-artistiques", "jv-classiques-pc-point-n-click-and-co", "jv-puzzle-indes", "jv-ace-attorney", "jv-danganronpa", "jv-professeur-layton", "jv-licences-diverses", "jv-detroit", "jv-heavy-rain", "jv-monkey-island", "jv-lucasarts"],
    cartes: ["jv-ubisoft-divers-adibou", "jv-ubisoft-divers-myst", "jv-ubisoft-divers-riven", "jv-ea-divers-it-takes-two", "jv-ea-divers-split-fiction", "jv-ea-divers-a-way-out", "jv-horreur-and-survie-little-hope", "jv-horreur-and-survie-the-quarry", "jv-playstation-divers-detroit-become-human", "jv-playstation-divers-heavy-rain", "jv-playstation-divers-until-dawn", "jv-playstation-divers-beyond-two-souls", "jv-square-enix-divers-life-is-strange", "jv-square-enix-divers-chloe-price", "jv-square-enix-divers-life-is-strange-2", "jv-square-enix-divers-max-caulfield", "jv-xbox-divers-quantum-break", "jv-jeux-mobile-casual-monument-valley", "jv-playstation-divers-dreams", "jv-playstation-divers-concrete-genie", "jv-stardew-terraria-indes-gestion-animal-well", "jv-stardew-terraria-indes-gestion-blue-prince", "jv-stardew-terraria-indes-gestion-braid", "jv-stardew-terraria-indes-gestion-fez", "jv-stardew-terraria-indes-gestion-tunic", "jv-stardew-terraria-indes-gestion-inside", "jv-stardew-terraria-indes-gestion-limbo", "jv-stardew-terraria-indes-gestion-stray", "jv-stardew-terraria-indes-gestion-untitled-goose-game", "jv-tales-of-namco-divers-little-nightmares", "jv-tales-of-namco-divers-little-nightmares-ii", "jv-ubisoft-divers-child-of-light"],
  },
];
