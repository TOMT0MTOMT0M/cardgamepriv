/**
 * (18/12, Hugo) CHANCE — « du plus chanceux au plus malchanceux », dans les Succès.
 * Au scellage d'un booster, ses VRAIS TAUX (packTrueOdds : emplacements, god pack, pity en régime établi, secrètes)
 * disent combien de 6★ et de 5★ il promet en moyenne ; au dévoilement, on compte ce qui est vraiment sorti
 * (convex/packs.ts). La chance d'un joueur = 6★ tirées ÷ 6★ promises : 1 = pile la moyenne, 1,5 = 50 % de plus.
 * Compté depuis le patch v3.0.37 (l'historique des boosters n'est pas gardé), à partir de LUCK_MIN boosters.
 */
import { PACK_SIZE } from './packRules';
import { packTrueOdds, type PackRequest } from './packRoll';

export interface Luck {
  /** boosters comptés */
  p: number;
  n6: number;
  e6: number;
  n5: number;
  e5: number;
}

/** classé à partir de ce nombre de boosters comptés (en dessous, le hasard pèse trop) */
export const LUCK_MIN = 50;

/** 6★ et 5★ promises par un booster (moyennes, d'après ses vrais taux) */
export function packExpect(req: PackRequest): { m: number; l: number } {
  const o = packTrueOdds({ ...req, forceMythic: false, forceGod: false });
  return { m: o.share.mythic * PACK_SIZE, l: o.share.legendary * PACK_SIZE };
}

/** ajoute un booster dévoilé */
export function addLuck(prev: Luck | undefined, ex: { m: number; l: number }, rarities: readonly string[]): Luck {
  const l = prev ?? { p: 0, n6: 0, e6: 0, n5: 0, e5: 0 };
  let n6 = 0, n5 = 0;
  for (const r of rarities) if (r === 'mythic') n6++;
  else if (r === 'legendary') n5++;
  // arrondi au millième : le document joueur reste court
  const k = (x: number) => Math.round(x * 1000) / 1000;
  return { p: l.p + 1, n6: l.n6 + n6, e6: k(l.e6 + ex.m), n5: l.n5 + n5, e5: k(l.e5 + ex.l) };
}

/** chance 6★ (1 = la moyenne) ; null tant qu'il n'y a pas assez de boosters */
export function luckScore(l: Luck | undefined): number | null {
  if (!l || l.p < LUCK_MIN || l.e6 <= 0) return null;
  return l.n6 / l.e6;
}
