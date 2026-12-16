/**
 * TITRES UNIQUES (« world first », 20/11) — un titre par collection, pour UN SEUL joueur dans tout le jeu : le premier
 * qui possède 100 % des cartes de la collection le remporte pour toujours ; personne d'autre ne peut l'obtenir ensuite.
 *
 * Logique pure, partagée par le serveur (convex/titres.ts : attribution atomique), le mode démo et l'interface.
 * AJOUTER UN TITRE = une ligne dans `UNIQUE_TITLES` (id figé, ensemble de complétion de src/core/economy.ts :
 * `grp:<groupe>`, `sub:<album>` ou `theme:<thème>`) + son nom anglais dans i18n/en/data.ts (`ut.<id>`). Rien d'autre.
 */
import { tData } from './i18n';
import { completionSets, type CompletionSet } from './economy';
import { msgRef, str } from './msgRefs';

export interface UniqueTitle {
  /** identifiant figé (stocké en base) */
  id: string;
  /** ensemble à compléter à 100 % (`completionSets()`) */
  setId: string;
  /** le titre, en français (l'anglais : `ut.<id>` dans i18n/en/data.ts) */
  label: string;
  /** teinte du titre (#rrggbb) : celle de l'univers, loin des couleurs de rareté */
  tint: string;
}

export const UNIQUE_TITLES: readonly UniqueTitle[] = [
  { id: 'radiant', setId: 'grp:valorant', label: 'Radiant', tint: '#ffe9a8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'hokage', setId: 'sub:naruto', label: 'Hokage', tint: '#ff9a4d' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maitre-pokemon', setId: 'grp:pokemon', label: 'Maître Pokémon', tint: '#ff6b6b' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'challenger', setId: 'grp:lol', label: 'Challenger', tint: '#7fd4ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  // (24/11, V3, liste de Hugo) un titre par univers ; « Départements et régions » et « Pays » ne forment plus qu'un album
  // (« lieux », base Etoiles) : il porte « Globetrotteur »
  { id: 'maitre-des-pals', setId: 'sub:jv-palworld', label: 'Maître des Pals', tint: '#8fd6ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'souverain-de-teyvat', setId: 'sub:jv-genshin-impact', label: 'Souverain de Teyvat', tint: '#f2d38a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'elu-des-douze', setId: 'sub:jv-dofus', label: 'Élu des Douze', tint: '#9fe3a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maitre-des-cieux', setId: 'sub:jv-summoners-war', label: 'Maître des Cieux', tint: '#a8c8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'super-plombier', setId: 'sub:jv-mario', label: 'Super Plombier', tint: '#ff8a80' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'trophee-de-diamant', setId: 'grp:youtubeurs', label: 'Trophée de Diamant', tint: '#c7f2ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'empereur-mage', setId: 'sub:black-clover', label: 'Empereur-Mage', tint: '#7fdc9a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maitre-du-bankai', setId: 'sub:bleach', label: 'Maître du Bankai', tint: '#ff9f6b' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'pilier', setId: 'sub:demon-slayer', label: 'Pilier', tint: '#ff8fb1' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'grand-detective', setId: 'sub:detective-conan', label: 'Grand Détective', tint: '#8fb6ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'super-saiyan', setId: 'sub:dragon-ball', label: 'Super Saiyan', tint: '#ffd85c' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'mage-de-rang-s', setId: 'sub:fairy-tail', label: 'Mage de Rang S', tint: '#ff9e7a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'demon-blanc', setId: 'sub:gintama', label: 'Démon Blanc', tint: '#e8eef5' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'petit-geant', setId: 'sub:haikyu', label: 'Petit Géant', tint: '#ffb35c' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maitre-du-nen', setId: 'sub:hunter-x-hunter', label: 'Maître du Nen', tint: '#9be3b5' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'legende-dinazuma', setId: 'sub:inazuma-eleven', label: 'Légende d’Inazuma', tint: '#ffd166' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'stand-requiem', setId: 'sub:jojo-s-bizarre-adventure', label: 'Stand Requiem', tint: '#d9a8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maitre-du-territoire', setId: 'sub:jujutsu-kaisen', label: 'Maître du Territoire', tint: '#a59cff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'titan-originel', setId: 'sub:l-attaque-des-titans', label: 'Titan Originel', tint: '#d6b38a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'symbole-de-la-paix', setId: 'sub:my-hero-academia', label: 'Symbole de la Paix', tint: '#8fd0ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-des-pirates', setId: 'sub:one-piece', label: 'Roi des Pirates', tint: '#ffcf70' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-des-demons', setId: 'sub:seven-deadly-sins', label: 'Roi des Démons', tint: '#ff7a8a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'princesse-de-la-lune', setId: 'sub:sailor-moon', label: 'Princesse de la Lune', tint: '#ffb8e1' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'monarque-des-ombres', setId: 'sub:solo-leveling', label: 'Monarque des Ombres', tint: '#9d8cff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-a-lil-ecarlate', setId: 'sub:tokyo-ghoul', label: 'Roi à l’Œil Écarlate', tint: '#ff6b7a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'conquerant-de-laincrad', setId: 'sub:sword-art-online', label: 'Conquérant de l’Aincrad', tint: '#8ad8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maitre-des-duels', setId: 'sub:yugioh', label: 'Maître des Duels', tint: '#f5d76e' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'legende-de-metropolis', setId: 'sub:dc-films', label: 'Légende de Metropolis', tint: '#7fa8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'elu-de-poudlard', setId: 'sub:harry-potter', label: 'Élu de Poudlard', tint: '#e8c37a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'avenger', setId: 'sub:marvel', label: 'Avenger', tint: '#ff8a7a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'disque-de-diamant', setId: 'sub:albums', label: 'Disque de Diamant', tint: '#c9f1ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'single-de-diamant', setId: 'sub:single', label: 'Single de Diamant', tint: '#b8ecff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'victoire-de-la-musique', setId: 'sub:musique-fr', label: 'Victoire de la Musique', tint: '#ffb3c8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'grammy-winner', setId: 'sub:musique-monde', label: 'Grammy Winner', tint: '#f6d98a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'oscar', setId: 'sub:acteurs', label: 'Oscar', tint: '#f3d27a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'champion-poids-lourds', setId: 'sub:boxe', label: 'Champion Poids Lourds', tint: '#ff9d8a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'icone-de-wrestlemania', setId: 'sub:catch', label: 'Icône de WrestleMania', tint: '#ffc15e' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'champion-ufc', setId: 'sub:mma', label: 'Champion UFC', tint: '#ff8f8f' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'mvp', setId: 'grp:esport', label: 'MVP', tint: '#8ef0d0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'soulier-dor', setId: 'sub:football-attaquants', label: 'Soulier d’Or', tint: '#f7d36b' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maestro', setId: 'sub:football-milieux', label: 'Maestro', tint: '#a8e6a1' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'catenaccio', setId: 'sub:football-defenseurs', label: 'Catenaccio', tint: '#9cc8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'trophee-yachine', setId: 'sub:football-gardiens', label: 'Trophée Yachine', tint: '#b6f0c0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-des-pistes', setId: 'sub:ski-alpin', label: 'Roi des Pistes', tint: '#d8f3ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'champion-paralympique', setId: 'sub:paralympiques', label: 'Champion Paralympique', tint: '#ffcf8a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-du-stade', setId: 'sub:athletisme', label: 'Roi du Stade', tint: '#ffb07a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maillot-jaune', setId: 'sub:cyclisme', label: 'Maillot Jaune', tint: '#ffe36b' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maitre-des-bassins', setId: 'sub:natation', label: 'Maître des Bassins', tint: '#7fd8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'grand-maitre', setId: 'sub:echecs', label: 'Grand Maître', tint: '#e9e3d4' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maitre-du-green', setId: 'sub:golf', label: 'Maître du Green', tint: '#9be39a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'grand-chelem', setId: 'sub:tennis', label: 'Grand Chelem', tint: '#e6f58a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'nba-hall-of-famer', setId: 'sub:basketball', label: 'NBA Hall of Famer', tint: '#ffab6b' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'lexpert', setId: 'sub:handball', label: 'L’Expert', tint: '#8fc4ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'all-black', setId: 'sub:rugby', label: 'All Black', tint: '#d7dde5' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-du-filet', setId: 'sub:volleyball', label: 'Roi du Filet', tint: '#ffd88a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-de-monaco', setId: 'sub:formule-1', label: 'Roi de Monaco', tint: '#ff8a8a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-du-paddock', setId: 'sub:moto', label: 'Roi du Paddock', tint: '#ffa77a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'pilote-tout-terrain', setId: 'sub:rallye', label: 'Pilote Tout-Terrain', tint: '#d9b88a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-du-cretace', setId: 'sub:dinosaures-prehistoire', label: 'Roi du Crétacé', tint: '#b5d98a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'scarabee-dor', setId: 'sub:insectes-arachnides', label: 'Scarabée d’Or', tint: '#e8cf6a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'seigneur-de-la-faune', setId: 'sub:mammiferes', label: 'Seigneur de la Faune', tint: '#d8b48f' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'seigneur-des-cieux', setId: 'sub:oiseaux', label: 'Seigneur des Cieux', tint: '#9fd4ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'souverain-des-marais', setId: 'sub:reptiles-amphibiens', label: 'Souverain des Marais', tint: '#9cd99a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'seigneur-des-abysses', setId: 'sub:vie-marine', label: 'Seigneur des Abysses', tint: '#6fc7e8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maitre-de-la-chataigne', setId: 'sub:ardeche', label: 'Maître de la Châtaigne', tint: '#d9a77a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'citoyen-du-monde', setId: 'sub:capitales', label: 'Citoyen du Monde', tint: '#a9c9ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'globetrotteur', setId: 'sub:lieux', label: 'Globetrotteur', tint: '#8fe0c0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'poseidon', setId: 'sub:mers-fleuves-lacs', label: 'Poséidon', tint: '#7ab8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'legende-de-lunesco', setId: 'sub:monuments-patrimoine', label: 'Légende de l’UNESCO', tint: '#e3cf9a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'tresor-de-la-planete', setId: 'sub:sites-naturels', label: 'Trésor de la Planète', tint: '#a3e3a8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-du-sucre', setId: 'sub:desserts-patisseries', label: 'Roi du Sucre', tint: '#ffc2d6' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'fin-gourmet', setId: 'sub:plats-du-monde', label: 'Fin Gourmet', tint: '#ffcf9a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'meilleur-ouvrier-de-france', setId: 'sub:plats-francais', label: 'Meilleur Ouvrier de France', tint: '#a9c3ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'gourmand-ultime', setId: 'sub:snacks-marques-fast-food', label: 'Gourmand Ultime', tint: '#ffb38a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'esprit-de-la-foret', setId: 'sub:ghibli', label: 'Esprit de la Forêt', tint: '#a8e0a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'legende-du-mans', setId: 'sub:voitures-francaises', label: 'Légende du Mans', tint: '#9cb8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-de-lautobahn', setId: 'sub:voitures-europeennes', label: 'Roi de l’Autobahn', tint: '#c9d2dc' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'route-66', setId: 'sub:voitures-americaines', label: 'Route 66', tint: '#ff9a8a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'drift-king', setId: 'sub:voitures-asiatiques', label: 'Drift King', tint: '#ff9ad0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  // (15/12, liste de Hugo) un titre par gros album Jeux vidéo
  { id: 'porteur-de-la-triforce', setId: 'sub:jv-zelda', label: 'Porteur de la Triforce', tint: '#e8d27a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'legende-de-nintendo', setId: 'sub:jv-album-nintendo', label: 'Légende de Nintendo', tint: '#ff9a9a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'dompteur-de-monstres', setId: 'sub:jv-album-monstres', label: 'Dompteur de monstres', tint: '#ffb878' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'plus-rapide-que-le-son', setId: 'sub:jv-album-sega', label: 'Plus rapide que le son', tint: '#8ab8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'guerrier-de-la-lumiere', setId: 'sub:jv-final-fantasy', label: 'Guerrier de la Lumière', tint: '#cfe6ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'elu-de-la-prophetie', setId: 'sub:jv-album-jrpg', label: 'Élu de la prophétie', tint: '#d9b8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-de-larene', setId: 'sub:jv-album-mobile', label: 'Roi de l’Arène', tint: '#ffd27a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'pionnier-de-lastral', setId: 'sub:jv-honkai-star-rail', label: 'Pionnier de l’Astral', tint: '#b8c4ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'proxy-legendaire', setId: 'sub:jv-album-zenless-wuthering', label: 'Proxy légendaire', tint: '#9ff0d8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'champion-dazeroth', setId: 'sub:jv-album-blizzard-mmo', label: 'Champion d’Azeroth', tint: '#a8d8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-du-poing-de-fer', setId: 'sub:jv-album-tekken-soulcalibur', label: 'Roi du Poing de Fer', tint: '#ff9f80' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maitre-de-la-fatalite', setId: 'sub:jv-album-street-mortal', label: 'Maître de la Fatalité', tint: '#ffb0a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-des-combattants', setId: 'sub:jv-album-combat', label: 'Roi des combattants', tint: '#ffc98a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-de-vice-city', setId: 'sub:jv-album-gta-mafia', label: 'Roi de Vice City', tint: '#ff9ad8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'chef-de-rainbow', setId: 'sub:jv-album-tom-clancy', label: 'Chef de Rainbow', tint: '#b8d0c0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'top-1', setId: 'sub:jv-album-battle-royale', label: 'Top 1', tint: '#c8a8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'spartan-delite', setId: 'sub:jv-album-guerre', label: 'Spartan d’élite', tint: '#a8e0a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'doom-slayer', setId: 'sub:jv-album-fps', label: 'Doom Slayer', tint: '#ff8f7a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'gardien-du-multivers', setId: 'sub:jv-album-super-heros', label: 'Gardien du Multivers', tint: '#ffa8b8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'seigneur-delden', setId: 'sub:jv-album-souls', label: 'Seigneur d’Elden', tint: '#f0d8a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'enfant-de-dragon', setId: 'sub:jv-album-skyrim-witcher', label: 'Enfant de dragon', tint: '#c8d8e8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maitre-du-jeu', setId: 'sub:jv-album-rpg', label: 'Maître du jeu', tint: '#e0c0ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'dernier-survivant', setId: 'sub:jv-album-horreur', label: 'Dernier survivant', tint: '#c0e0b0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'as-de-la-plateforme', setId: 'sub:jv-album-plateforme', label: 'As de la plateforme', tint: '#ffd0a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'dieu-de-la-guerre', setId: 'sub:jv-album-playstation', label: 'Dieu de la Guerre', tint: '#ffb8a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maitre-assassin', setId: 'sub:jv-album-aventure', label: 'Maître Assassin', tint: '#e8e8f0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'big-boss', setId: 'sub:jv-album-metal-gear-dmc', label: 'Big Boss', tint: '#c8d0a8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-de-larcade', setId: 'sub:jv-album-retro', label: 'Roi de l’Arcade', tint: '#fff0a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'ballon-dor-virtuel', setId: 'sub:jv-album-sports', label: 'Ballon d’Or virtuel', tint: '#f8e0a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-du-bitume', setId: 'sub:jv-album-courses', label: 'Roi du Bitume', tint: '#b0c0d8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'empereur-supreme', setId: 'sub:jv-album-strategie', label: 'Empereur suprême', tint: '#e0c8a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maire-de-la-ville', setId: 'sub:jv-album-gestion', label: 'Maire de la ville', tint: '#b8f0c0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maitre-des-blocs', setId: 'sub:jv-album-entre-amis', label: 'Maître des Blocs', tint: '#a8e8a8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'esprit-independant', setId: 'sub:jv-album-indes', label: 'Esprit indépendant', tint: '#d0c8f0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'conteur-dhistoires', setId: 'sub:jv-album-histoire', label: 'Conteur d’histoires', tint: '#f0c8d8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  // (15/12) thème Jeux vidéo entier : le titre le plus rare du gaming
  { id: 'legende-du-gaming', setId: 'theme:gaming', label: 'Légende du Gaming', tint: '#ffd86b' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  // (15/12) Monde : albums regroupés, groupes entiers et thème entier
  { id: 'citoyen-d-europe', setId: 'sub:villes-d-europe', label: 'Citoyen d’Europe', tint: '#9fc4ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'grand-voyageur', setId: 'sub:villes-du-monde', label: 'Grand Voyageur', tint: '#ffcf8a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'ami-des-betes', setId: 'sub:chiens-chats', label: 'Ami des Bêtes', tint: '#f2c9a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'barman-legendaire', setId: 'sub:boissons', label: 'Barman Légendaire', tint: '#9ff0e0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-du-marche', setId: 'sub:marche-terroir', label: 'Roi du Marché', tint: '#d8e89a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'explorateur', setId: 'grp:nature', label: 'Explorateur', tint: '#b8a8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'arche-de-noe', setId: 'grp:animaux', label: 'Arche de Noé', tint: '#c8b08a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'chef-etoile', setId: 'grp:nourriture', label: 'Chef Étoilé', tint: '#ffd0b0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'pilote-de-legende', setId: 'grp:voitures', label: 'Pilote de Légende', tint: '#ff9f9f' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'tour-du-monde', setId: 'grp:lieux', label: 'Tour du Monde', tint: '#a8e0ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'maitre-du-monde', setId: 'theme:monde', label: 'Maître du Monde', tint: '#ffe08a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  // (15/12) Sport : gros albums, groupes entiers et thème entier
  { id: 'special-one', setId: 'sub:football-entraineurs', label: 'Special One', tint: '#8fd0ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'president-d-honneur', setId: 'sub:football-clubs', label: 'Président d’Honneur', tint: '#e8c07a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'quarterback-de-legende', setId: 'sub:football-americain', label: 'Quarterback de Légende', tint: '#c9a27a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-du-home-run', setId: 'sub:baseball', label: 'Roi du Home Run', tint: '#f0b8a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-de-la-patinoire', setId: 'sub:hockey-sur-glace', label: 'Roi de la Patinoire', tint: '#b8e4ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'sensei', setId: 'sub:judo', label: 'Sensei', tint: '#f4f0e0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-du-nordique', setId: 'sub:ski-de-fond', label: 'Roi du Nordique', tint: '#cfe6ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'note-parfaite', setId: 'sub:gymnastique', label: 'Note Parfaite', tint: '#ffc8e8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'loup-de-mer', setId: 'sub:aviron', label: 'Loup de Mer', tint: '#8fc8e8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'cavalier-d-or', setId: 'sub:hippisme', label: 'Cavalier d’Or', tint: '#e8d08a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'chasseur-de-trophees', setId: 'sub:trophees', label: 'Chasseur de Trophées', tint: '#ffd27a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'ballon-d-or', setId: 'grp:foot', label: 'Ballon d’Or', tint: '#ffd700' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'esprit-d-equipe', setId: 'grp:collectifs', label: 'Esprit d’Équipe', tint: '#a8e8b8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-de-la-raquette', setId: 'grp:raquettes', label: 'Roi de la Raquette', tint: '#d8f08a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'invaincu', setId: 'grp:combat', label: 'Invaincu', tint: '#ff9a8a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'champion-des-pilotes', setId: 'grp:meca', label: 'Champion des Pilotes', tint: '#ff8a8a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'olympien', setId: 'grp:olympiques', label: 'Olympien', tint: '#ffe08a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-de-la-glisse', setId: 'grp:glisse', label: 'Roi de la Glisse', tint: '#bfe8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'oeil-de-lynx', setId: 'grp:precision', label: 'Œil de Lynx', tint: '#c8f0a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'homme-de-l-ombre', setId: 'grp:coulisses', label: 'Homme de l’Ombre', tint: '#c0b8d8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'legende-du-sport', setId: 'theme:sport', label: 'Légende du Sport', tint: '#ffd86b' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  // (15/12) Pop Culture : gros albums, groupes entiers et thème entier
  { id: 'maitre-jedi', setId: 'sub:star-wars', label: 'Maître Jedi', tint: '#9fd0ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'elu-des-sagas', setId: 'sub:pop-album-fantasy-sagas', label: 'Élu des Sagas', tint: '#d8c08a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'il-etait-une-fois', setId: 'sub:pop-album-disney-les-classiques', label: 'Il était une fois', tint: '#ffd6f0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'vers-l-infini', setId: 'sub:pop-album-pixar', label: 'Vers l’infini et au-delà', tint: '#a8d8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-de-l-animation', setId: 'sub:pop-album-animation-disney-dreamworks-cie', label: 'Roi de l’Animation', tint: '#b8f0a8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'survivant', setId: 'sub:pop-album-horreur-frissons', label: 'Survivant', tint: '#ff8a8a' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'voyageur-des-etoiles', setId: 'sub:pop-album-science-fiction', label: 'Voyageur des Étoiles', tint: '#b0b8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'aventurier', setId: 'sub:pop-album-aventure-blockbusters', label: 'Aventurier', tint: '#e8c890' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'agent-double-zero', setId: 'sub:pop-album-action-espions', label: 'Agent Double Zéro', tint: '#c8d0d8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'le-parrain', setId: 'sub:pop-album-gangsters-westerns-thrillers', label: 'Le Parrain', tint: '#d8a878' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'palme-d-or', setId: 'sub:pop-album-grands-classiques', label: 'Palme d’Or', tint: '#ffd86b' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'cesar-d-honneur', setId: 'sub:pop-album-cinema-francais', label: 'César d’Honneur', tint: '#f0d8a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-de-la-comedie', setId: 'sub:pop-album-comedies-francaises', label: 'Roi de la Comédie', tint: '#ffe0a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'rire-enregistre', setId: 'sub:pop-album-sitcoms', label: 'Rire Enregistré', tint: '#ffe8a8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'reine-du-lycee', setId: 'sub:pop-album-series-ados', label: 'Reine du Lycée', tint: '#ffb8d8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'enfant-de-disney-channel', setId: 'sub:pop-album-disney-channel-nickelodeon', label: 'Enfant de Disney Channel', tint: '#c8b0ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'commissaire', setId: 'sub:pop-album-polars-enquetes', label: 'Commissaire', tint: '#a8c0d8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'heisenberg', setId: 'sub:pop-album-crime-mafia', label: 'Heisenberg', tint: '#9ae0c0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'showrunner', setId: 'sub:pop-album-drames-series-medicales', label: 'Showrunner', tint: '#e0c8e8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'voyageur-du-temps', setId: 'sub:pop-album-series-de-science-fiction', label: 'Voyageur du Temps', tint: '#a0e8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'justicier', setId: 'sub:pop-album-series-de-super-heros', label: 'Justicier', tint: '#ff9f80' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-des-sept-couronnes', setId: 'sub:pop-album-series-fantasy', label: 'Roi des Sept Couronnes', tint: '#e8d088' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'chasseur-de-vampires', setId: 'sub:pop-album-vampires-sorcieres-horreur', label: 'Chasseur de Vampires', tint: '#d88aa8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'conquerant', setId: 'sub:pop-album-series-historiques', label: 'Conquérant', tint: '#d8b888' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'nostalgique', setId: 'sub:pop-album-series-cultes-des-annees-80-90', label: 'Nostalgique', tint: '#f0b8a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-arthur', setId: 'sub:pop-album-series-francaises', label: 'Roi Arthur', tint: '#e8d0a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'd-oh', setId: 'sub:pop-album-les-simpson-series-pour-adultes', label: 'D’oh !', tint: '#ffe066' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'that-s-all-folks', setId: 'sub:pop-album-cartoons-classiques-dessins-animes-des-petits', label: 'That’s All Folks', tint: '#ffb070' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'enfant-du-cable', setId: 'sub:pop-album-cartoon-network-nickelodeon', label: 'Enfant du Câble', tint: '#a8f0d0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'club-dorothee', setId: 'sub:pop-album-dessins-animes-francais', label: 'Club Dorothée', tint: '#ffc0c8' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'reveur', setId: 'sub:pop-album-films-d-animation-japonais', label: 'Rêveur', tint: '#c0d8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'veteran-de-l-anime', setId: 'sub:pop-album-anime-classiques', label: 'Vétéran de l’Animé', tint: '#e0b8a0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'senpai', setId: 'sub:pop-album-anime-romance-tranche-de-vie', label: 'Senpai', tint: '#ffc8e0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'survivant-des-tenebres', setId: 'sub:pop-album-anime-action-dark-fantasy', label: 'Survivant des Ténèbres', tint: '#a890c0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'cinephile', setId: 'grp:films', label: 'Cinéphile', tint: '#ffd890' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'binge-watcher', setId: 'grp:series', label: 'Binge-Watcher', tint: '#b8d8ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'ame-d-enfant', setId: 'grp:dessins', label: 'Âme d’Enfant', tint: '#ffe0b0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'otaku-supreme', setId: 'grp:anime', label: 'Otaku Suprême', tint: '#ff9ad0' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'roi-du-paf', setId: 'grp:tele', label: 'Roi du PAF', tint: '#c0e0ff' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
  { id: 'legende-de-la-pop', setId: 'theme:pop', label: 'Légende de la Pop', tint: '#ffd86b' }, // i18n-ok (noms des titres : l'anglais est dans i18n/en/data.ts)
];

export const uniqueTitle = (id: string) => UNIQUE_TITLES.find((t) => t.id === id);
/** Nom du titre dans la langue active. */
export const uniqueTitleLabel = (t: UniqueTitle) => tData(`ut.${t.id}`, t.label);

/** L'ensemble (cartes, nom de la collection) d'un titre ; undefined si le catalogue ne le contient pas (pas encore chargé). */
export function uniqueTitleSet(t: UniqueTitle): CompletionSet | undefined {
  return completionSets().find((s) => s.id === t.setId);
}

/** Avancement d'un joueur sur un titre. Ensemble introuvable ou vide : jamais « complet ». */
export function uniqueTitleProgress(t: UniqueTitle, ownedIds: ReadonlySet<string>): { have: number; total: number; done: boolean } {
  const set = uniqueTitleSet(t);
  const total = set?.cards.length ?? 0;
  let have = 0;
  if (set) for (const c of set.cards) if (ownedIds.has(c.id)) have++;
  return { have, total, done: total > 0 && have === total };
}

/** Titres que ce joueur peut remporter maintenant : collection complète ET titre encore libre. */
export function claimableUniqueTitles(ownedIds: ReadonlySet<string>, takenIds: ReadonlySet<string>): UniqueTitle[] {
  return UNIQUE_TITLES.filter((t) => !takenIds.has(t.id) && uniqueTitleProgress(t, ownedIds).done);
}

/** Un titre attribué, tel que le jeu le voit (requête `titres:holders`, démo). */
export interface UniqueTitleHolder {
  titleId: string;
  userId: string;
  name: string;
  at: number;
}

// (messages stockés : le nom du titre et celui de la collection, relus dans la langue active)
msgRef('utitle', (p) => { const t = uniqueTitle(str(p.titleId) ?? ''); return t ? uniqueTitleLabel(t) : undefined; });
