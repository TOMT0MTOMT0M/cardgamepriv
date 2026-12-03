/**
 * ÉCONOMIE (spec « Espace jeux & économie », 3 nov.) — logique pure partagée par le serveur Convex (convex/economy.ts,
 * convex/games.ts), le mode démo et l'interface.
 *
 * Règles d'or (non négociables) :
 *  - les pièces ne servent JAMAIS à acheter des cartes au JEU : pas de boutique de cartes, pas de jeu qui échange des
 *    cartes contre des pièces ; (retours Hugo 10/11, décision de Tom) seule exception : le MARCHÉ entre joueurs, à prix
 *    fixe (src/core/market.ts) ;
 *  - monnaie 100 % virtuelle, aucun achat en argent réel.
 *
 * Une seule table de valeur, utilisée PARTOUT : brûlage, équivalence des mises en duel, roulette.
 */
import { fe } from './errors';
import { tData } from './i18n';
import type { RarityId } from './rarity';
import { THEMES, subthemeViews, type CatalogEntry } from './sets/themes';
import { msgRef, str } from './msgRefs';

// ───────────────────────────────────────────── étalon : le prix d'un booster (v2.1.39)

/**
 * (v2.1.39, rework économie validé par Hugo et Tom le 27/11) UN SEUL ÉTALON : le prix d'un booster. Les seuils de la
 * Forge et le calendrier de connexion en sont des multiples : changer `PACK_PRICE` déplace tout.
 * Booster acheté avec des pièces : il rejoint la réserve. Prix calé sur l'économie : un booster rend ≈ 30 pièces à
 * l'ouverture + ≈ 162 de Forge, donc 250 > ce qu'il rend (pas de boucle « acheter → forger → racheter »).
 */
export const PACK_PRICE = 250;
/**
 * (03/12, v3.0.21, Hugo : « trop de pièces, monter les prix des packs légèrement ») PRIX DE LA BOUTIQUE, séparé de
 * l'étalon : 300 pièces le booster. Succès, calendrier et Forge restent calés sur `PACK_PRICE` (250) — monter l'étalon
 * aurait monté leurs récompenses d'autant (docs/chantiers/economie-03-12.md).
 */
export const SHOP_PACK_PRICE = 300;
/** (V3, packs événement) un booster d'événement acheté coûte 10 boosters de la boutique (3 000 pièces) — src/core/events.ts */
export const EVENT_PACK_PRICE = 10 * SHOP_PACK_PRICE;

/** (v2.1.39) la nouvelle économie démarre le 01/12/2026 à 0 h, heure de Paris (UTC+1 en hiver) */
export const ECON_V2_AT = Date.UTC(2026, 10, 30, 23, 0, 0);
export const econV2 = (now: number) => now >= ECON_V2_AT;
/**
 * (v2.1.40, décision de Hugo le 26/11 et de Tom le 27/11) les CONTRATS sont retirés en même temps : ils rapportaient
 * plus que vendre ou échanger. Un doublon se forge ou se vend. Plus de signature (convex/contracts.ts), plus de
 * mission « contrat » ; leurs succès déjà gagnés restent (souvenirs), les autres disparaissent (`achievementGone`).
 */
export const contractsRetired = (now: number) => econV2(now);

// ───────────────────────────────────────────── table de valeur

/** Valeur d'une carte en pièces, selon ses étoiles. Secrète (Les Bébous) : 5× une 6★ — seulement en mise. */
export const CARD_VALUE: Record<RarityId, number> = { common: 5, uncommon: 15, rare: 40, epic: 100, legendary: 300, mythic: 1000, secret: 5000 };

/** Étoiles d'une carte (compteur des Pack Battles). Une secrète compte 7 (au-dessus d'une 6★). */
export const CARD_STARS: Record<RarityId, number> = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5, mythic: 6, secret: 7 };

/** Les secrètes ne se brûlent jamais (verrou anti-accident). */
export const burnable = (r: RarityId | string) => r !== 'secret';

export interface StakeItem {
  cardId: string;
  rarity: RarityId;
  count: number;
}

/** Valeur de cartes (table ci-dessus). */
export const cardsValue = (items: Array<{ rarity: RarityId | string; count: number }>) =>
  items.reduce((a, it) => a + (CARD_VALUE[it.rarity as RarityId] ?? 0) * it.count, 0);

/** Valeur d'une mise : pièces + cartes. */
export const stakeValue = (s: { coins: number; cards: Array<{ rarity: RarityId | string; count: number }> }) => s.coins + cardsValue(s.cards);

/** Somme des étoiles de cartes tirées. */
export const starsOf = (cards: Array<{ rarity: RarityId | string }>) => cards.reduce((a, c) => a + (CARD_STARS[c.rarity as RarityId] ?? 0), 0);

/** « 1 250 » (espace fine insécable, sans Intl : le même code tourne côté Convex). */
export const fmtCoins = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// ───────────────────────────────────────────── connexion quotidienne : calendrier de 30 jours

/**
 * Calendrier mensuel (s'ajoute à la série de 7 jours et ses 10 boosters, décision de Tom du 3 nov. ; retours live 04).
 * Il suit la même série de connexion (src/core/streak.ts) : jour = position dans un cycle de 30, un jour manqué remet
 * la série — donc le calendrier — au jour 1.
 *  - jour 1 = 50 pièces, puis +10 par jour (jour 29 = 330) ;
 *  - paliers ×2 aux jours 7, 14 et 21 ;
 *  - jour 30 = 1 000 pièces + 1 booster offert, et (retours live 04) la prime du MOIS PARFAIT : 50 boosters en plus.
 * Mois parfait : 7 050 pièces + 51 boosters.
 * (v2.1.39, à partir du 01/12) relevé pour peser ≈ 15 % d'une journée de joueur médian (mesure du 24-26/11 :
 * 4 070 pièces par jour, le calendrier en faisait 2 %) : jour 1 = 1 booster (250), +20 par jour (jour 29 = 810), ×2 aux
 * jours 7, 14 et 21, jour 30 = 8 boosters (2 000) + les 51 boosters. Mois parfait : 18 900 pièces + 51 boosters.
 */
export const CALENDAR_DAYS = 30;
export const CALENDAR_DOUBLE = [7, 14, 21];
/** (retours live 04) prime du mois parfait (30 jours d'affilée), en plus du booster du jour 30 */
export const PERFECT_MONTH_PACKS = 50;
export const CALENDAR_MONTH_PACKS = 1 + PERFECT_MONTH_PACKS;
/** (v2.1.39) hausse du cadeau d'un jour au suivant */
const CALENDAR_STEP = 20;

export function calendarReward(day: number, now: number): { coins: number; packs: number } {
  const v2 = econV2(now);
  if (day >= CALENDAR_DAYS) return { coins: v2 ? 8 * PACK_PRICE : 1000, packs: 1 + PERFECT_MONTH_PACKS };
  const base = v2 ? PACK_PRICE + CALENDAR_STEP * (Math.max(1, day) - 1) : 50 + 10 * (Math.max(1, day) - 1);
  return { coins: CALENDAR_DOUBLE.includes(day) ? base * 2 : base, packs: 0 };
}

/** Jour du calendrier (1..30) pour une série de connexion de `count` jours. */
export const calendarDay = (streakCount: number) => (streakCount > 0 ? ((streakCount - 1) % CALENDAR_DAYS) + 1 : 0);

/** Total d'un mois parfait (affiché dans le panneau). */
export const calendarMonthTotal = (now: number) => Array.from({ length: CALENDAR_DAYS }, (_, i) => calendarReward(i + 1, now).coins).reduce((a, b) => a + b, 0);

// ───────────────────────────────────────────── ouverture de boosters

/** Pièces gagnées à chaque booster ouvert, tirées dans une fourchette fixe par sorte de booster. */
export const PACK_COINS: Record<'bebou' | 'theme' | 'special', [number, number]> = { bebou: [10, 40], theme: [15, 50], special: [25, 90] };

export function rollPackCoins(kind: 'bebou' | 'theme' | 'special', rand: () => number): number {
  const [lo, hi] = PACK_COINS[kind];
  return lo + Math.floor(rand() * (hi - lo + 1));
}

// ───────────────────────────────────────────── achat de boosters (retours 05/11)

/**
 * Booster acheté avec des pièces (prix : `SHOP_PACK_PRICE`, en haut du fichier) : il rejoint la réserve
 * (n'importe quelle sorte, au choix à l'ouverture).
 * (13/11, retours Hugo ; v2.0.1) plus de plafond quotidien : achats illimités, au même prix (jamais moins cher). Seule
 * limite : 10 boosters par achat (les boutons +1 / +5).
 */
/** boosters au plus par achat */
export const PACK_BUY_MAX = 10;
/** (compatibilité : `packShop.left` des clients) un achat peut toujours aller jusqu'à PACK_BUY_MAX */
export const packBuysLeft = (_e: EconState, _today: string) => PACK_BUY_MAX;
export function packBuyProblem(count: number, coins: number, _e: EconState, _today: string): string | null {
  if (!Number.isInteger(count) || count < 1 || count > PACK_BUY_MAX) return fe('economy.5');
  if (coins < count * SHOP_PACK_PRICE) return fe('economy.8', { p0: count * SHOP_PACK_PRICE - coins });
  return null;
}

// ───────────────────────────────────────────── brûlage de doublons

/** Cartes DIFFÉRENTES au plus par fournée de la Forge (une ligne d'inventaire écrite par carte, convex/economy.ts burn). */
export const BURN_MAX_ITEMS = 200;

/** Pièces rendues par un brûlage (valeur de la table). Vérifie : doublons seulement, pas de secrète. */
export function burnProblem(items: StakeItem[], spare: (it: StakeItem) => number): string | null {
  if (!items.length) return fe('economy.9');
  const seen = new Set<string>();
  for (const it of items) {
    if (!Number.isInteger(it.count) || it.count < 1) return fe('economy.10');
    if (!burnable(it.rarity)) return fe('economy.11');
    const k = `${it.cardId}:${it.rarity}`;
    if (seen.has(k)) return fe('economy.12');
    seen.add(k);
    if (spare(it) < it.count) return fe('economy.13');
  }
  return null;
}

// ───────────────────────────────────────────── Forge à rendement dégressif (v2.1.39, à partir du 01/12)

/**
 * La Forge et les pièces d'ouverture grandissaient avec le nombre de boosters ouverts (presque gratuits) : mesure du
 * 24-26/11, un joueur médian gagne 4 070 pièces par jour, le plus gros 53 750 (dont 38 000 de Forge). Chaque jour
 * (heure de Paris), ces pièces sont versées à 100 % jusqu'à 12 boosters (3 000), à 50 % jusqu'à 40 boosters (10 000),
 * à 25 % au-delà. Les seuils se comptent en VALEUR de Forge (avant réduction). Mesure : −31 % de pièces gagnées au
 * total, joueur médian intact, 53 750 → ≈ 19 800.
 */
export const FORGE_TIERS: ReadonlyArray<readonly [upTo: number, rate: number]> = [[12 * PACK_PRICE, 1], [40 * PACK_PRICE, 0.5], [Infinity, 0.25]];
/** fin du rendement plein (3 000) */
export const FORGE_FULL = FORGE_TIERS[0][0];

/** Valeur de Forge déjà comptée le jour `today` (jour de Paris, `missionDay`). */
export const forgeDone = (e: EconState, today: string) => (e.forgeDay === today ? e.forgeRaw ?? 0 : 0);

/** Pièces versées pour `raw` de valeur de Forge quand `done` est déjà compté aujourd'hui. */
export function forgeYield(done: number, raw: number): number {
  let out = 0;
  let at = Math.max(0, done);
  let left = Math.max(0, raw);
  for (const [upTo, rate] of FORGE_TIERS) {
    const take = Math.min(left, Math.max(0, upTo - at));
    out += take * rate;
    at += take;
    left -= take;
  }
  return Math.round(out);
}

/**
 * Pièces de Forge ou d'ouverture à verser (`coins`) et compteur du jour à écrire (`econ`). Avant le 01/12 : 100 %, rien
 * n'est compté. `today` = `missionDay(now)` (passé par l'appelant : ce module ne charge pas les missions).
 */
export function forgePay(e: EconState, raw: number, now: number, today: string): { coins: number; econ?: Partial<EconState> } {
  if (!econV2(now) || raw <= 0) return { coins: raw };
  const done = forgeDone(e, today);
  return { coins: forgeYield(done, raw), econ: { forgeDay: today, forgeRaw: done + raw } };
}

// ───────────────────────────────────────────── complétion (albums, familles, thèmes)

/** Formule unique adaptative : 5 pièces × nombre de cartes de l'ensemble complété. */
export const COMPLETION_RATE = 5;

export interface CompletionSet {
  /** `sub:<sous-thème>` · `grp:<groupe>` · `theme:<thème>` */
  id: string;
  label: string;
  kind: 'album' | 'groupe' | 'thème'; // i18n-ok (identifiant)
  cards: CatalogEntry[];
  reward: number;
}

let SETS: CompletionSet[] | null = null;

/** Tous les ensembles qui rapportent une prime de complétion (albums, groupes d'albums, thèmes entiers). */
export function completionSets(): CompletionSet[] {
  if (SETS) return SETS;
  const out: CompletionSet[] = [];
  for (const t of THEMES) {
    if (!t.cards.length) continue;
    for (const v of subthemeViews(t)) {
      if (!v.cards.length) continue;
      if (v.group) {
        for (const s of v.subs) if (s.cards.length) out.push({ id: `sub:${s.id}`, label: s.label, kind: 'album', cards: s.cards, reward: s.cards.length * COMPLETION_RATE });
        out.push({ id: `grp:${v.id.replace(/^group:/, '')}`, label: v.label, kind: 'groupe', cards: v.cards, reward: v.cards.length * COMPLETION_RATE });
      } else out.push({ id: `sub:${v.id}`, label: v.label, kind: 'album', cards: v.cards, reward: v.cards.length * COMPLETION_RATE });
    }
    out.push({ id: `theme:${t.id}`, get label() { return tData('compl.theme', '{p0} (thème entier)').replace('{p0}', t.label); }, kind: 'thème', // i18n-ok
      cards: t.cards, reward: t.cards.length * COMPLETION_RATE });
  }
  SETS = out;
  return out;
}

/** Ensembles complets (toutes leurs cartes possédées, n'importe quelle rareté) et pas encore réclamés. */
export function claimableCompletions(ownedIds: Set<string>, claimed: string[]): CompletionSet[] {
  const done = new Set(claimed);
  return completionSets().filter((s) => !done.has(s.id) && s.cards.every((c) => ownedIds.has(c.id)));
}

/** Avancement d'un ensemble. */
export const completionProgress = (s: CompletionSet, ownedIds: Set<string>) => s.cards.reduce((a, c) => a + (ownedIds.has(c.id) ? 1 : 0), 0);

// ───────────────────────────────────────────── succès

/**
 * Paliers de récompense des succès, selon la difficulté (1 = quelques jours … 5 = plusieurs mois).
 * (V3, 27/11 — refonte des succès, docs/chantiers/succes.md) comptés en boosters, l'étalon `PACK_PRICE` :
 * 1 B · 3 B · 8 B · 20 B · 50 B (au lieu de 50 / 150 / 500 / 2 000 pièces) ; le niveau 5 accueille les paliers très longs.
 * Un palier déjà encaissé garde ce qu'il a donné (rien n'est repris ni recalculé).
 */
export const ACHIEVEMENT_TIERS = [PACK_PRICE, 3 * PACK_PRICE, 8 * PACK_PRICE, 20 * PACK_PRICE, 50 * PACK_PRICE] as const;

/** Ce que les succès regardent (stats du profil + compteurs de l'économie). */
export interface AchievementStats {
  packsOpened: number;
  uniques: number;
  mythics: number;
  legendaries: number;
  secrets: number;
  fullSubthemes: number;
  tradesDone: number;
  contractsSigned: number;
  streak: number;
  gamesPlayed: number;
  gamesWon: number;
  rouletteWins: number;
  burned: number;
  coinsEarned: number;
  /** (retours live 6, C15) cartes différentes par thème : World, Gaming, Pop Culture, Sport */
  worldUniques: number;
  gamingUniques: number;
  popUniques: number;
  sportUniques: number;
  /** a déjà été n°1 du classement (1 = oui) — posé par le serveur (convex/profiles.ts, `markLeader`) */
  wasTop: number;
  /** (11/11, saisons — convex/seasons.ts) saisons finies sur le podium (top 3) / à la première place */
  seasonPodiums: number;
  seasonWins: number;
  /** (25/11) saison 0 : top 3 / participant (≥ 100 boosters) — 1 = oui */
  season0Top: number;
  season0Player: number;
  /** BÉBOU : paliers obtenus dans les autres succès du profil (le « niveau » du joueur) */
  bebouLevel: number;
  /** (14/11) TOUS LES THÈMES : le plus petit des quatre compteurs par thème (cartes différentes dans CHAQUE thème) */
  allThemes: number;
}

export interface Achievement {
  id: string;
  label: string;
  how: string;
  /** 1..5 → `ACHIEVEMENT_TIERS` pièces + `ACHIEVEMENT_PACKS` boosters (1 B / 3 B + 2 / 8 B + 5 / 20 B + 10 / 50 B + 20) */
  tier: 1 | 2 | 3 | 4 | 5;
  stat: keyof AchievementStats;
  target: number;
  /**
   * (retours live 6, C10 — validé le 07/11) UNE SEULE récompense par palier : ce palier donne UN cosmétique
   * (src/core/cosmetics.ts, champ `need`) et aucune pièce ni booster. Sans ce drapeau : pièces + boosters.
   */
  cos?: true;
}

// (version anglaise) libellé et consigne lus à l'affichage : le français ici (serveur, joueurs francophones), l'anglais dans i18n/en/data.ts
const A = (id: string, label: string, how: string, tier: Achievement['tier'], stat: keyof AchievementStats, target: number, cos = false): Achievement => ({
  id,
  get label() {
    return tData(`ach.${id}`, label);
  },
  get how() {
    return tData(`ach.${id}.how`, how);
  },
  tier,
  stat,
  target,
  ...(cos ? { cos: true as const } : {}),
});
/** palier « cosmétique » (la récompense est un titre, un badge, un cadre ou une vitrine) */
const K = true;

/**
 * Retours live 6 (C10, C15) : 1 palier = 1 récompense, pièces/boosters OU un cosmétique. Pour répartir les nouveaux
 * titres (C15) et les cadres animés (C14), plus de paliers et de nouveaux succès (cartes par thème, niveau Bébou,
 * classement). Les ids existants ne changent pas (paliers déjà encaissés).
 */
// i18n-data:début (anglais dans i18n/en/data.ts, vérifié par convex/i18n.test.ts)
export const ACHIEVEMENTS: Achievement[] = [
  // Boosters
  A('packs-10', 'Premiers pas', 'Ouvre 10 boosters', 1, 'packsOpened', 10, K),
  A('packs-50', 'Habitué', 'Ouvre 50 boosters', 1, 'packsOpened', 50),
  A('packs-100', 'Accro au papier', 'Ouvre 100 boosters', 2, 'packsOpened', 100, K),
  A('packs-250', 'Déchireur', 'Ouvre 250 boosters', 2, 'packsOpened', 250, K),
  A('packs-500', 'Déchireur pro', 'Ouvre 500 boosters', 3, 'packsOpened', 500, K),
  A('packs-1000', 'Mille sachets', 'Ouvre 1 000 boosters', 3, 'packsOpened', 1000, K),
  A('packs-1500', 'Usine à boosters', 'Ouvre 1 500 boosters', 3, 'packsOpened', 1500),
  A('packs-2000', 'Les mains en or', 'Ouvre 2 000 boosters', 4, 'packsOpened', 2000, K),
  // Collection
  A('uniq-100', 'Petite collection', 'Possède 100 cartes différentes', 1, 'uniques', 100),
  A('uniq-500', 'Belle collection', 'Possède 500 cartes différentes', 2, 'uniques', 500, K),
  A('uniq-1000', 'Grande collection', 'Possède 1 000 cartes différentes', 2, 'uniques', 1000, K),
  A('uniq-2000', 'Musée', 'Possède 2 000 cartes différentes', 3, 'uniques', 2000),
  A('uniq-5000', 'Encyclopédie', 'Possède 5 000 cartes différentes', 4, 'uniques', 5000, K),
  A('uniq-7500', 'Bibliothèque nationale', 'Possède 7 500 cartes différentes', 4, 'uniques', 7500),
  A('uniq-10000', 'Roi de la collection', 'Possède 10 000 cartes différentes', 4, 'uniques', 10000, K),
  // Thèmes
  A('world-50', 'Explorateur', 'Possède 50 cartes World différentes', 1, 'worldUniques', 50, K),
  // (11/11, ouvertures) palier « cosmétique » : débloque l'ouverture en éventail (src/core/cosmetics.ts, OPENINGS)
  A('world-150', 'Cartographe', 'Possède 150 cartes World différentes', 2, 'worldUniques', 150, K),
  A('world-300', 'Voyageur', 'Possède 300 cartes World différentes', 2, 'worldUniques', 300),
  A('world-1000', 'Globe-trotteur', 'Possède 1 000 cartes World différentes', 3, 'worldUniques', 1000, K),
  A('world-2000', 'Grand voyageur', 'Possède 2 000 cartes World différentes', 3, 'worldUniques', 2000),
  A('world-3500', 'Tour du monde', 'Possède 3 500 cartes World différentes', 4, 'worldUniques', 3500, K),
  A('gaming-50', 'Tryhard', 'Possède 50 cartes Gaming différentes', 1, 'gamingUniques', 50, K),
  A('gaming-400', 'Joueur assidu', 'Possède 400 cartes Gaming différentes', 2, 'gamingUniques', 400),
  A('gaming-1500', 'Boss final', 'Possède 1 500 cartes Gaming différentes', 3, 'gamingUniques', 1500, K),
  A('gaming-3000', 'Speedrunner', 'Possède 3 000 cartes Gaming différentes', 3, 'gamingUniques', 3000),
  A('gaming-5500', 'GG', 'Possède 5 500 cartes Gaming différentes', 4, 'gamingUniques', 5500, K),
  A('pop-100', 'Fan absolu', 'Possède 100 cartes Pop Culture différentes', 1, 'popUniques', 100, K),
  A('pop-800', 'Cinéphile', 'Possède 800 cartes Pop Culture différentes', 2, 'popUniques', 800),
  A('pop-3000', 'Icône pop', 'Possède 3 000 cartes Pop Culture différentes', 3, 'popUniques', 3000, K),
  A('pop-6000', 'Culture G', 'Possède 6 000 cartes Pop Culture différentes', 3, 'popUniques', 6000),
  A('pop-11000', 'Star absolue', 'Possède 11 000 cartes Pop Culture différentes', 4, 'popUniques', 11000, K),
  A('sport-50', 'Athlète', 'Possède 50 cartes Sport différentes', 1, 'sportUniques', 50, K),
  A('sport-400', 'Titulaire', 'Possède 400 cartes Sport différentes', 2, 'sportUniques', 400),
  A('sport-1500', 'Champion', 'Possède 1 500 cartes Sport différentes', 3, 'sportUniques', 1500, K),
  A('sport-3000', 'Capitaine', 'Possède 3 000 cartes Sport différentes', 3, 'sportUniques', 3000),
  A('sport-5000', 'Ballon d’or', 'Possède 5 000 cartes Sport différentes', 4, 'sportUniques', 5000, K),
  // Raretés
  A('leg-5', 'Doré', 'Possède 5 cartes 5★', 1, 'legendaries', 5, K),
  A('leg-25', 'Lingot', 'Possède 25 cartes 5★', 2, 'legendaries', 25),
  A('leg-50', 'Fort Knox', 'Possède 50 cartes 5★', 3, 'legendaries', 50, K),
  A('leg-100', 'Trésor', 'Possède 100 cartes 5★', 4, 'legendaries', 100),
  A('myth-1', 'Chasseur d’étoiles', 'Possède une carte 6★', 2, 'mythics', 1, K),
  A('myth-5', 'Prisme', 'Possède 5 cartes 6★', 2, 'mythics', 5, K),
  A('myth-10', 'Chasseur de légendes', 'Possède 10 cartes 6★', 3, 'mythics', 10, K),
  A('myth-25', 'Réfraction', 'Possède 25 cartes 6★', 3, 'mythics', 25, K),
  A('myth-50', 'Arc-en-ciel', 'Possède 50 cartes 6★', 4, 'mythics', 50, K),
  A('secret-1', 'Un de nous', 'Tire une carte secrète Bébou', 4, 'secrets', 1, K),
  A('secret-3', 'La bande au complet', 'Possède 3 cartes secrètes Bébou', 4, 'secrets', 3, K),
  // Albums
  A('full-1', 'Album bouclé', 'Complète un album à 100 %', 1, 'fullSubthemes', 1, K),
  A('full-5', 'Relieur amateur', 'Complète 5 albums', 2, 'fullSubthemes', 5),
  A('full-10', 'Relieur', 'Complète 10 albums', 2, 'fullSubthemes', 10, K),
  A('full-25', 'Archiviste', 'Complète 25 albums', 3, 'fullSubthemes', 25, K),
  A('full-50', 'Maître des albums', 'Complète 50 albums', 3, 'fullSubthemes', 50, K),
  // Échanges
  A('trade-1', 'Poignée de main', 'Conclus un échange', 1, 'tradesDone', 1, K),
  A('trade-5', 'Troc', 'Conclus 5 échanges', 1, 'tradesDone', 5),
  A('trade-10', 'Marchand', 'Conclus 10 échanges', 2, 'tradesDone', 10, K),
  A('trade-25', 'Négociant', 'Conclus 25 échanges', 3, 'tradesDone', 25, K),
  A('trade-50', 'Magnat des échanges', 'Conclus 50 échanges', 3, 'tradesDone', 50, K),
  // Contrats
  A('contract-1', 'Signature', 'Signe un contrat', 1, 'contractsSigned', 1, K),
  A('contract-5', 'Paraphe', 'Signe 5 contrats', 1, 'contractsSigned', 5),
  A('contract-10', 'Signataire', 'Signe 10 contrats', 2, 'contractsSigned', 10, K),
  A('contract-25', 'Notaire', 'Signe 25 contrats', 3, 'contractsSigned', 25, K),
  A('contract-50', 'As des contrats', 'Signe 50 contrats', 3, 'contractsSigned', 50, K),
  // Forge
  A('burn-50', 'Allumette', 'Brûle 50 doublons à la forge', 1, 'burned', 50),
  A('burn-100', 'Pyromane', 'Brûle 100 doublons à la forge', 2, 'burned', 100, K),
  // (11/11, ouvertures) palier « cosmétique » : débloque l'ouverture qui brûle l'emballage (OPENINGS)
  A('burn-250', 'Braise', 'Brûle 250 doublons à la forge', 2, 'burned', 250, K),
  A('burn-500', 'Incendiaire', 'Brûle 500 doublons', 2, 'burned', 500),
  A('burn-1000', 'Maître de la forge', 'Brûle 1 000 doublons', 3, 'burned', 1000, K),
  // Série de connexion
  A('streak-3', 'Bonjour', '3 jours de connexion d’affilée', 1, 'streak', 3),
  A('streak-7', 'Une semaine', '7 jours de connexion d’affilée', 1, 'streak', 7, K),
  A('streak-14', 'Fidèle', '14 jours de connexion d’affilée', 2, 'streak', 14, K),
  A('streak-30', 'Inconditionnel', '30 jours de connexion d’affilée', 3, 'streak', 30, K),
  A('streak-60', 'Aurore', '60 jours de connexion d’affilée', 4, 'streak', 60, K),
  // Classement
  A('top-1', 'Numéro un', 'Sois premier du classement (complétion)', 4, 'wasTop', 1, K),
  // (11/11) saisons mensuelles (convex/seasons.ts) : le podium donne un cadre, la victoire un titre
  A('season-podium', 'Sur le podium', 'Finis une saison dans les 3 premiers', 3, 'seasonPodiums', 1, K),
  A('season-1', 'Champion de saison', 'Gagne une saison du classement', 4, 'seasonWins', 1, K),
  A('s0-podium', 'Podium de la saison 0', 'Finis la saison 0 dans les 3 premiers', 4, 'season0Top', 1, K),
  A('s0-joueur', 'Participant de la saison 0', 'Ouvre 100 boosters pendant la saison 0', 2, 'season0Player', 1, K),
  // Bébou : le niveau (paliers obtenus dans les succès du profil)
  A('bebou-5', 'Bébou en herbe', 'Obtiens 5 paliers de succès', 1, 'bebouLevel', 5),
  A('bebou-15', 'Bébou confirmé', 'Obtiens 15 paliers de succès', 2, 'bebouLevel', 15, K),
  A('bebou-30', 'Bébou d’or', 'Obtiens 30 paliers de succès', 3, 'bebouLevel', 30, K),
  A('bebou-50', 'Roi des Bébous', 'Obtiens 50 paliers de succès', 4, 'bebouLevel', 50, K),
  // Espace Jeux (pièces seulement)
  A('games-1', 'Joueur', 'Joue une partie dans l’espace Jeux', 1, 'gamesPlayed', 1),
  A('games-25', 'Habitué du casino', 'Joue 25 parties', 2, 'gamesPlayed', 25),
  A('games-100', 'Pilier du casino', 'Joue 100 parties', 3, 'gamesPlayed', 100),
  A('wins-1', 'Première victoire', 'Gagne un Pack Battle ou une Battle Royale', 1, 'gamesWon', 1),
  A('wins-10', 'Vainqueur', 'Gagne 10 batailles', 2, 'gamesWon', 10),
  A('wins-50', 'Invaincu', 'Gagne 50 batailles', 3, 'gamesWon', 50),
  A('roulette-1', 'Jackpot', 'Remporte le pot de la roulette', 3, 'rouletteWins', 1),
  A('coins-10k', 'Tirelire', 'Gagne 10 000 pièces au total', 2, 'coinsEarned', 10000),
  A('coins-100k', 'Coffre-fort', 'Gagne 100 000 pièces au total', 3, 'coinsEarned', 100000),
  /**
   * (14/11, soir — « tout le monde est déjà à la moitié ») 49 PALIERS DE PLUS : des faciles (nouveaux premiers pas), des
   * intermédiaires et de très longs (5 000 boosters, 20 000 cartes, 100 jours). Nouvelle échelle « Tous les thèmes » (le
   * plus petit des quatre compteurs par thème). Les paliers `K` portent un élément de personnalisation du profil
   * (src/core/cosmetics.ts) ; les autres donnent pièces + boosters selon leur difficulté. Aucun id existant ne change.
   */
  A('packs-25', 'Échauffement', 'Ouvre 25 boosters', 1, 'packsOpened', 25, K),
  A('packs-750', 'À la chaîne', 'Ouvre 750 boosters', 3, 'packsOpened', 750),
  A('packs-3000', 'Grossiste', 'Ouvre 3 000 boosters', 4, 'packsOpened', 3000),
  A('packs-5000', 'Légende du sachet', 'Ouvre 5 000 boosters', 4, 'packsOpened', 5000),
  A('uniq-250', 'Classeur rempli', 'Possède 250 cartes différentes', 1, 'uniques', 250, K),
  A('uniq-3500', 'Conservateur', 'Possède 3 500 cartes différentes', 3, 'uniques', 3500),
  A('uniq-15000', 'Archives nationales', 'Possède 15 000 cartes différentes', 4, 'uniques', 15000),
  A('uniq-20000', 'La moitié du monde', 'Possède 20 000 cartes différentes', 4, 'uniques', 20000),
  A('world-600', 'Routard', 'Possède 600 cartes World différentes', 2, 'worldUniques', 600, K),
  A('gaming-150', 'Manette en main', 'Possède 150 cartes Gaming différentes', 1, 'gamingUniques', 150, K),
  A('gaming-800', 'Salle d’arcade', 'Possède 800 cartes Gaming différentes', 2, 'gamingUniques', 800, K),
  A('pop-300', 'Zappeur', 'Possède 300 cartes Pop Culture différentes', 1, 'popUniques', 300, K),
  A('pop-1500', 'Vidéoclub', 'Possède 1 500 cartes Pop Culture différentes', 2, 'popUniques', 1500, K),
  A('sport-150', 'Remplaçant', 'Possède 150 cartes Sport différentes', 1, 'sportUniques', 150, K),
  A('sport-800', 'Vestiaire', 'Possède 800 cartes Sport différentes', 2, 'sportUniques', 800, K),
  A('leg-10', 'Dix en or', 'Possède 10 cartes 5★', 1, 'legendaries', 10, K),
  A('leg-200', 'Coffre plein', 'Possède 200 cartes 5★', 4, 'legendaries', 200),
  A('leg-400', 'Banque centrale', 'Possède 400 cartes 5★', 4, 'legendaries', 400),
  A('myth-3', 'Triplé', 'Possède 3 cartes 6★', 2, 'mythics', 3, K),
  A('myth-100', 'Voie lactée', 'Possède 100 cartes 6★', 4, 'mythics', 100),
  A('secret-2', 'Duo secret', 'Possède 2 cartes secrètes Bébou', 4, 'secrets', 2),
  A('secret-5', 'Cercle fermé', 'Possède 5 cartes secrètes Bébou', 4, 'secrets', 5),
  A('full-3', 'Trois de bouclés', 'Complète 3 albums', 1, 'fullSubthemes', 3, K),
  A('full-15', 'Rayonnage', 'Complète 15 albums', 2, 'fullSubthemes', 15),
  A('full-100', 'Grand bibliothécaire', 'Complète 100 albums', 4, 'fullSubthemes', 100),
  A('trade-3', 'Bon voisin', 'Conclus 3 échanges', 1, 'tradesDone', 3, K),
  A('trade-100', 'Place du marché', 'Conclus 100 échanges', 4, 'tradesDone', 100),
  A('contract-3', 'Stylo en main', 'Signe 3 contrats', 1, 'contractsSigned', 3, K),
  A('contract-100', 'Cabinet d’affaires', 'Signe 100 contrats', 4, 'contractsSigned', 100),
  A('burn-10', 'Étincelle', 'Brûle 10 doublons à la forge', 1, 'burned', 10, K),
  A('burn-2500', 'Haut fourneau', 'Brûle 2 500 doublons', 3, 'burned', 2500),
  A('burn-5000', 'Cœur de volcan', 'Brûle 5 000 doublons', 4, 'burned', 5000),
  A('streak-5', 'Bien parti', '5 jours de connexion d’affilée', 1, 'streak', 5, K),
  A('streak-21', 'Trois semaines', '21 jours de connexion d’affilée', 2, 'streak', 21),
  A('streak-45', 'Métronome', '45 jours de connexion d’affilée', 3, 'streak', 45, K),
  A('streak-100', 'Cent jours', '100 jours de connexion d’affilée', 4, 'streak', 100),
  A('season-podium-3', 'Habitué du podium', 'Finis 3 saisons dans les 3 premiers', 4, 'seasonPodiums', 3),
  A('season-3', 'Dynastie', 'Gagne 3 saisons du classement', 4, 'seasonWins', 3),
  A('bebou-75', 'Bébou légendaire', 'Obtiens 75 paliers de succès', 4, 'bebouLevel', 75),
  A('bebou-100', 'Bébou éternel', 'Obtiens 100 paliers de succès', 4, 'bebouLevel', 100),
  A('all-25', 'Touche-à-tout', 'Possède 25 cartes différentes dans chaque thème', 1, 'allThemes', 25, K),
  A('all-100', 'Polyvalent', 'Possède 100 cartes différentes dans chaque thème', 2, 'allThemes', 100, K),
  A('all-500', 'Équilibriste', 'Possède 500 cartes différentes dans chaque thème', 3, 'allThemes', 500, K),
  A('all-1500', 'Encyclopédiste', 'Possède 1 500 cartes différentes dans chaque thème', 4, 'allThemes', 1500),
  A('games-10', 'Échauffé', 'Joue 10 parties', 1, 'gamesPlayed', 10),
  A('games-250', 'Vétéran du casino', 'Joue 250 parties', 4, 'gamesPlayed', 250),
  A('wins-25', 'Conquérant', 'Gagne 25 batailles', 2, 'gamesWon', 25),
  A('wins-100', 'Imbattable', 'Gagne 100 batailles', 4, 'gamesWon', 100),
  A('roulette-3', 'Trois jackpots', 'Remporte 3 fois le pot de la roulette', 4, 'rouletteWins', 3),
  /**
   * (V3, 27/11 — refonte des succès, docs/chantiers/succes.md) PALIERS LONGS : au-dessus des échelles existantes, pour les
   * joueurs qui les ont finies (ils se réclament comme les autres, rien n'est repris). Pièces + boosters selon l'effort
   * (niveau 4 ou 5) ; pas de nouveau cosmétique (à créer par Tom, voir la fiche). Aucun id existant ne change.
   */
  A('packs-7500', 'Fabrique de sachets', 'Ouvre 7 500 boosters', 5, 'packsOpened', 7500),
  A('packs-10000', 'Dix mille sachets', 'Ouvre 10 000 boosters', 5, 'packsOpened', 10000),
  A('uniq-25000', 'Mémoire du monde', 'Possède 25 000 cartes différentes', 5, 'uniques', 25000),
  A('uniq-30000', 'Presque tout', 'Possède 30 000 cartes différentes', 5, 'uniques', 30000),
  A('world-4500', 'Atlas', 'Possède 4 500 cartes World différentes', 5, 'worldUniques', 4500),
  A('gaming-7500', 'Platine', 'Possède 7 500 cartes Gaming différentes', 5, 'gamingUniques', 7500),
  A('pop-15000', 'Panthéon pop', 'Possède 15 000 cartes Pop Culture différentes', 5, 'popUniques', 15000),
  A('sport-6500', 'Temple de la renommée', 'Possède 6 500 cartes Sport différentes', 5, 'sportUniques', 6500),
  A('leg-750', 'Réserve d’or', 'Possède 750 cartes 5★', 5, 'legendaries', 750),
  A('myth-250', 'Constellation', 'Possède 250 cartes 6★', 5, 'mythics', 250),
  A('full-150', 'Bibliothèque', 'Complète 150 albums', 4, 'fullSubthemes', 150),
  A('full-250', 'Bibliothèque d’Alexandrie', 'Complète 250 albums', 5, 'fullSubthemes', 250),
  A('trade-250', 'Bourse aux cartes', 'Conclus 250 échanges', 5, 'tradesDone', 250),
  A('burn-10000', 'Fonderie', 'Brûle 10 000 doublons', 4, 'burned', 10000),
  A('burn-25000', 'Soleil de forge', 'Brûle 25 000 doublons', 5, 'burned', 25000),
  A('streak-150', 'Cent cinquante jours', '150 jours de connexion d’affilée', 4, 'streak', 150),
  A('streak-365', 'Une année', '365 jours de connexion d’affilée', 5, 'streak', 365),
  A('season-podium-6', 'Abonné au podium', 'Finis 6 saisons dans les 3 premiers', 5, 'seasonPodiums', 6),
  A('season-6', 'Empire', 'Gagne 6 saisons du classement', 5, 'seasonWins', 6),
  A('bebou-125', 'Bébou mythique', 'Obtiens 125 paliers de succès', 5, 'bebouLevel', 125),
  A('all-3000', 'Omniscient', 'Possède 3 000 cartes différentes dans chaque thème', 5, 'allThemes', 3000),
  A('games-500', 'Âme du casino', 'Joue 500 parties', 4, 'gamesPlayed', 500),
  A('games-1000', 'Mille parties', 'Joue 1 000 parties', 5, 'gamesPlayed', 1000),
  A('wins-250', 'Légende des batailles', 'Gagne 250 batailles', 5, 'gamesWon', 250),
  A('roulette-10', 'Roi de la roulette', 'Remporte 10 fois le pot de la roulette', 5, 'rouletteWins', 10),
  A('coins-250k', 'Salle des coffres', 'Gagne 250 000 pièces au total', 4, 'coinsEarned', 250000),
  A('coins-1m', 'Millionnaire', 'Gagne 1 000 000 pièces au total', 5, 'coinsEarned', 1000000),
  // (01/12, Hugo : échelles 5★ et 6★ déjà finies) 2 paliers de plus chacune, pièces + boosters
  A('leg-1250', 'Mine d’or', 'Possède 1 250 cartes 5★', 5, 'legendaries', 1250),
  A('leg-2000', 'Eldorado', 'Possède 2 000 cartes 5★', 5, 'legendaries', 2000),
  A('myth-500', 'Galaxie', 'Possède 500 cartes 6★', 5, 'mythics', 500),
  A('myth-1000', 'Big bang', 'Possède 1 000 cartes 6★', 5, 'mythics', 1000),
];
// i18n-data:fin

/** palier « cosmétique » : 0 pièce (C10 : une seule récompense, le cosmétique) */
export const achievementReward = (a: Achievement) => (a.cos ? 0 : ACHIEVEMENT_TIERS[a.tier - 1]);
/**
 * Retours live 02 (§8) : récompense selon la difficulté du palier — pièces + BOOSTERS (jamais de cartes directes) ;
 * (retours live 6, C10) les paliers « cosmétique » ne donnent QUE leur cosmétique.
 */
export const ACHIEVEMENT_PACKS = [0, 2, 5, 10, 20] as const;
export const achievementPacks = (a: Achievement) => (a.cos ? 0 : ACHIEVEMENT_PACKS[a.tier - 1]);

/**
 * SUCCÈS À PALIERS (retours live 02, §8) : les succès de même mécanique (« ouvrir des boosters » : 10 → 100 → 500 →
 * 2 000…) forment UN succès à paliers. Les paliers gardent leurs ids (déjà encaissés, cosmétiques qui en dépendent).
 */
export interface AchievementLadder {
  stat: keyof AchievementStats;
  label: string;
  /** paliers, du plus facile au plus dur */
  steps: Achievement[];
}
// i18n-data:début
const LADDER_LABEL: Record<keyof AchievementStats, string> = {
  packsOpened: 'Ouvrir des boosters',
  uniques: 'Collection',
  worldUniques: 'Cartes World',
  gamingUniques: 'Cartes Gaming',
  popUniques: 'Cartes Pop Culture',
  sportUniques: 'Cartes Sport',
  legendaries: 'Cartes 5★',
  mythics: 'Cartes 6★',
  secrets: 'Cartes secrètes',
  fullSubthemes: 'Albums complétés',
  tradesDone: 'Échanges conclus',
  contractsSigned: 'Contrats signés',
  burned: 'Forge',
  streak: 'Série de connexion',
  wasTop: 'Classement',
  seasonPodiums: 'Podiums de saison',
  seasonWins: 'Saisons gagnées',
  season0Top: 'Saison 0 : podium',
  season0Player: 'Saison 0 : participation',
  bebouLevel: 'Niveau Bébou',
  allThemes: 'Tous les thèmes',
  gamesPlayed: 'Parties jouées',
  gamesWon: 'Batailles gagnées',
  rouletteWins: 'Roulette',
  coinsEarned: 'Pièces gagnées',
};
// i18n-data:fin
export const ACHIEVEMENT_LADDERS: AchievementLadder[] = (() => {
  const m = new Map<keyof AchievementStats, Achievement[]>();
  for (const a of ACHIEVEMENTS) m.set(a.stat, [...(m.get(a.stat) ?? []), a]);
  return [...m].map(([stat, steps]) => ({ stat, get label() { return tData(`ach.stat.${stat}`, LADDER_LABEL[stat]); }, steps: steps.sort((x, y) => x.target - y.target) }));
})();
/** Paliers atteints d'une échelle (0 = aucun). */
export const ladderLevel = (l: AchievementLadder, s: AchievementStats) => l.steps.filter((a) => achievementDone(a, s)).length;
export const achievementDone = (a: Achievement, s: AchievementStats) => (s[a.stat] ?? 0) >= a.target;

/** (v2.1.40) mécaniques retirées du jeu : leurs succès ne se gagnent plus */
const RETIRED_STATS = new Set<keyof AchievementStats>(['contractsSigned']);
const statRetired = (stat: keyof AchievementStats, now: number) => RETIRED_STATS.has(stat) && contractsRetired(now);
/** (v2.1.40) succès d'une mécanique retirée ? (gagné ou non) */
export const achievementRetired = (a: Pick<Achievement, 'stat'>, now: number) => statRetired(a.stat, now);
/**
 * Les succès que les joueurs voient : tous, moins ceux d'une mécanique retirée. (01/12, Hugo) même gagnés : les contrats
 * ne paraissent plus nulle part. Ce qu'ils ont donné reste (cosmétiques, niveau Bébou), et un palier pas encore encaissé
 * l'est toujours avec « Tout encaisser » (`claimableAchievements`).
 */
export const visibleAchievements = (now: number) => ACHIEVEMENTS.filter((a) => !statRetired(a.stat, now));
/** combien de ces succès sont atteints */
export const visibleAchievementsDone = (s: AchievementStats, now: number) => visibleAchievements(now).filter((a) => achievementDone(a, s)).length;
/** les échelles que les joueurs voient (même règle) */
export const visibleLadders = (now: number) => ACHIEVEMENT_LADDERS.filter((l) => !statRetired(l.stat, now));

/** Succès atteints pas encore réclamés. */
export const claimableAchievements = (s: AchievementStats, claimed: string[]) => ACHIEVEMENTS.filter((a) => achievementDone(a, s) && !claimed.includes(a.id));

// ───────────────────────────────────────────── état économique d'un joueur

/** Compteurs de l'économie stockés avec le joueur (users.econ côté serveur, la sauvegarde en démo). */
export interface EconState {
  /** pièces gagnées depuis le début (succès « Tirelire ») */
  earned: number;
  /** doublons brûlés contre des pièces */
  burned: number;
  gamesPlayed: number;
  gamesWon: number;
  rouletteWins: number;
  /** dernier jour (heure de Paris) où le cadeau du calendrier a été pris */
  calendarDay?: string;
  /** ensembles complétés déjà payés (`sub:…`, `grp:…`, `theme:…`) */
  completions: string[];
  /** succès déjà payés */
  achievements: string[];
  /** achats de boosters : jour (Paris) et nombre achetés ce jour-là */
  shopDay?: string;
  shopBought?: number;
  /** (v2.1.39) Forge dégressive : jour (Paris) et valeur de Forge + pièces d'ouverture déjà comptées ce jour-là */
  forgeDay?: string;
  forgeRaw?: number;
}

export const emptyEcon = (): EconState => ({ earned: 0, burned: 0, gamesPlayed: 0, gamesWon: 0, rouletteWins: 0, completions: [], achievements: [] });

/** Pour stocker en base (Convex refuse les champs `undefined`). */
export const cleanEcon = (e: EconState): EconState => ({
  earned: e.earned,
  burned: e.burned,
  gamesPlayed: e.gamesPlayed,
  gamesWon: e.gamesWon,
  rouletteWins: e.rouletteWins,
  completions: e.completions,
  achievements: e.achievements,
  ...(e.calendarDay ? { calendarDay: e.calendarDay } : {}),
  ...(e.shopDay ? { shopDay: e.shopDay, shopBought: e.shopBought ?? 0 } : {}),
  ...(e.forgeDay ? { forgeDay: e.forgeDay, forgeRaw: e.forgeRaw ?? 0 } : {}),
});

// ───────────────────────────────────────────── anti-abus (alertes, jamais de blocage automatique)

export const ABUSE = {
  /** fenêtre glissante */
  windowMs: 30 * 24 * 3600_000,
  /** flux net de valeur A → B (duels + échanges + roulette) au-delà duquel on alerte */
  netFlow: 5000,
  /** échange déséquilibré : ratio de valeur au-delà de… */
  tradeRatio: 3,
  /** … répété au moins tant de fois sur la fenêtre */
  tradeRatioCount: 3,
  /** compte « nouveau » (signal contextuel) */
  newAccountMs: 7 * 24 * 3600_000,
  /** perte d'un nouveau compte vers un ancien qui déclenche le signal */
  newAccountLoss: 1000,
} as const;

/** Stats des succès à partir des stats du profil (src/core/cosmetics.ts) et des compteurs de l'économie. */
/** succès du PROFIL (ni l'espace Jeux, ni le niveau Bébou lui-même) : ce que compte le niveau Bébou */
const ECON_ONLY = new Set<keyof AchievementStats>(['gamesPlayed', 'gamesWon', 'rouletteWins', 'coinsEarned', 'bebouLevel']);
export function achievementStats(
  p: {
    packsOpened: number; uniques: number; mythics: number; legendaries: number; secrets: number; fullSubthemes: number; tradesDone: number; contractsSigned: number; streak: number;
    worldUniques?: number; gamingUniques?: number; popUniques?: number; sportUniques?: number; burned?: number; wasTop?: number;
    seasonPodiums?: number; seasonWins?: number; season0Top?: number; season0Player?: number;
  },
  e: EconState,
): AchievementStats {
  const s: AchievementStats = {
    packsOpened: p.packsOpened,
    uniques: p.uniques,
    mythics: p.mythics,
    legendaries: p.legendaries,
    secrets: p.secrets,
    fullSubthemes: p.fullSubthemes,
    tradesDone: p.tradesDone,
    contractsSigned: p.contractsSigned,
    streak: p.streak,
    gamesPlayed: e.gamesPlayed,
    gamesWon: e.gamesWon,
    rouletteWins: e.rouletteWins,
    // (C15) la forge compte aussi pour les cosmétiques : le profil porte le nombre de doublons brûlés
    burned: Math.max(e.burned, p.burned ?? 0),
    coinsEarned: e.earned,
    worldUniques: p.worldUniques ?? 0,
    gamingUniques: p.gamingUniques ?? 0,
    popUniques: p.popUniques ?? 0,
    sportUniques: p.sportUniques ?? 0,
    wasTop: p.wasTop ?? 0,
    seasonPodiums: p.seasonPodiums ?? 0,
    seasonWins: p.seasonWins ?? 0,
    season0Top: p.season0Top ?? 0,
    season0Player: p.season0Player ?? 0,
    bebouLevel: 0,
    allThemes: Math.min(p.worldUniques ?? 0, p.gamingUniques ?? 0, p.popUniques ?? 0, p.sportUniques ?? 0),
  };
  s.bebouLevel = ACHIEVEMENTS.filter((a) => !ECON_ONLY.has(a.stat) && achievementDone(a, s)).length;
  return s;
}

// (version anglaise, lot 4) succès et ensembles des messages stockés, relus dans la langue active
msgRef('ach', (p) => { const id = str(p.achId); return id ? ACHIEVEMENTS.find((a) => a.id === id)?.label : undefined; });
msgRef('set', (p) => { const id = str(p.setId); return id ? completionSets().find((s) => s.id === id)?.label : undefined; });
