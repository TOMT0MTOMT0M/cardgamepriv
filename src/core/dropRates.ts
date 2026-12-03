/**
 * Taux de drop par étoile — données pures, AUCUN import : partagé tel quel avec convex/ (le serveur tire avec ces
 * poids, le mode hors-ligne du jeu aussi).
 *
 * À NE PAS confondre avec la COMPOSITION des thèmes (30,93 / 23,71 / 20,62 / 11,34 / 9,28 / 4,12 % des cartes
 * portent 1★ … 6★ : c'est le côté données qui la fixe). Ici, c'est la FRÉQUENCE de tirage, réglée côté code.
 *
 * Un booster = 5 cartes : 4 emplacements normaux (`SLOT_WEIGHTS`) + 1 emplacement garanti rare ou mieux
 * (`GUARANTEED_WEIGHTS`), toujours révélé en dernier. On tire d'abord l'étoile, puis une carte au hasard parmi celles
 * du pool qui portent cette étoile.
 *
 * (01/12, Hugo et Tom) taux baissés, beaucoup de boosters ouverts par jour : 6★ 1 booster sur 40 → 63, 5★ ou mieux 1 sur 8 → 11,
 * 4★ ou mieux 41 % → 35 %. Le booster d'événement ne change pas.
 * (v3.0.13, Hugo) base 6★ 1 sur 63 → 1 sur 100 et pity 200 → 100 (pity.ts) : ≈ 1 booster sur 63 en moyenne, pity comprise,
 * avec bien moins de longues séries sèches. Poids des 4★ et 5★ inchangés.
 * (v3.0.14, Hugo) 2 753 × 6★ au catalogue : 1 sur 61 demandait ≈ 116 000 boosters pour en avoir la moitié. Vrai taux 1 sur 45
 * (pity 100 et God pack compris ; base ≈ 1 sur 56 par les poids) : ≈ 86 000. Poids des 4★ et 5★ toujours inchangés.
 * (v3.0.19, Hugo) 5★ trop proches des 6★ (une 5★ donnée seulement 2 × plus courante qu'une 6★ donnée) : poids 5★ des
 * emplacements normaux 0,8 → 1,2, pris aux 1★. 5★ ou mieux 1 booster sur 10,5 → ≈ 1 sur 9 ; 6★ inchangées.
 *
 * Objectifs de dopamine (calculés par `packOdds()`, cf. LAB_NOTES) :
 *  - chaque booster a son moment : au moins une rare (3★) garantie ;
 *  - une épique (4★) ou mieux dans ~1 booster sur 3 ;
 *  - une légendaire (5★) ou mieux dans ~1 booster sur 9 ;
 *  - une mythique (6★) dans ~1 booster sur 56 (≈ 1 sur 45 avec la pity) ;
 *  - la carte SECRÈTE (Bébou) : tirage à part, 1 / nb total de cartes par bébou pack (packRules.ts).
 */
export type StarRarityId = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';

export const STAR_RARITIES: readonly StarRarityId[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];

/** Emplacements 1 à 4 (en %, total 100). */
export const SLOT_WEIGHTS: Record<StarRarityId, number> = {
  common: 58.55,
  uncommon: 27,
  rare: 10,
  epic: 3.05,
  legendary: 1.2,
  mythic: 0.2,
};

/** Emplacement 5, garanti rare ou mieux (en %, total 100). */
export const GUARANTEED_WEIGHTS: Record<StarRarityId, number> = {
  common: 0,
  uncommon: 0,
  rare: 76,
  epic: 18.2,
  legendary: 4.8,
  mythic: 1,
};

/**
 * (30/11, Tom) BOOSTER D'ÉVÉNEMENT (src/core/events.ts) : plus cher (10 × un booster), donc meilleurs taux. Part des cartes
 * tirées visée : 6★ 2 %, 5★ 4 %, 4★ 10 % (au lieu de 0,3 / 1,6 / 6) ; le reste suit (3★ 23,4 %, 2★ 21,6 %, 1★ 39 %).
 * Même forme que les autres boosters : 4 emplacements libres + 1 garanti 3★ ou mieux. Au moins une 6★ dans ≈ 1 booster
 * sur 10 (au lieu de 1 sur 45), une 5★ ou mieux dans ≈ 1 sur 4.
 */
export const EVENT_SLOT_WEIGHTS: Record<StarRarityId, number> = {
  common: 48.75,
  uncommon: 27,
  rare: 12,
  epic: 8,
  legendary: 3,
  mythic: 1.25,
};

/** Emplacement garanti du booster d'événement (en %, total 100). */
export const EVENT_GUARANTEED_WEIGHTS: Record<StarRarityId, number> = {
  common: 0,
  uncommon: 0,
  rare: 69,
  epic: 18,
  legendary: 8,
  mythic: 5,
};

/** Tirage pondéré d'une étoile. */
export function rollStar(weights: Record<StarRarityId, number>, rand: () => number = Math.random): StarRarityId {
  let total = 0;
  for (const r of STAR_RARITIES) total += weights[r];
  let x = rand() * total;
  for (const r of STAR_RARITIES) {
    if (weights[r] <= 0) continue;
    x -= weights[r];
    if (x < 0) return r;
  }
  // arrondi flottant : la dernière étoile de poids non nul
  for (let i = STAR_RARITIES.length - 1; i >= 0; i--) if (weights[STAR_RARITIES[i]] > 0) return STAR_RARITIES[i];
  return 'common';
}

/**
 * Part de chaque étoile parmi les cartes TIRÉES (en %, total 100) : (4 × emplacement normal + 1 × garanti) / 5.
 * C'est ce qu'affichent les barres « chance par carte » de la fiche booster — les vrais taux du tirage pondéré,
 * pas la part des cartes du catalogue.
 */
export function slotShare(slots = 4): Record<StarRarityId, number> {
  const out = {} as Record<StarRarityId, number>;
  for (const r of STAR_RARITIES) out[r] = (slots * SLOT_WEIGHTS[r] + GUARANTEED_WEIGHTS[r]) / (slots + 1);
  return out;
}

/**
 * Probabilités par booster de 5 cartes (pour la doc et les tests) : chance d'avoir au moins une carte de
 * cette étoile OU MIEUX dans le booster.
 */
export function packOdds(slots = 4): Record<StarRarityId, number> {
  const out = {} as Record<StarRarityId, number>;
  const sum = (w: Record<StarRarityId, number>, from: number) => STAR_RARITIES.slice(from).reduce((a, r) => a + w[r], 0) / 100;
  STAR_RARITIES.forEach((r, i) => {
    const pNormal = sum(SLOT_WEIGHTS, i);
    const pGuar = sum(GUARANTEED_WEIGHTS, i);
    out[r] = 1 - Math.pow(1 - pNormal, slots) * (1 - pGuar);
  });
  return out;
}
