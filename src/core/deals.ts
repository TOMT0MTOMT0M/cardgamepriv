/**
 * REFONTE DES ÉCHANGES (11/11, « un véritable système de génie ») — règles pures, partagées par le serveur
 * (convex/deals.ts), le mode démo (game/localBackend.ts) et l'interface.
 *  - Mes DOUBLONS sont proposables par défaut : on garde toujours un exemplaire, le reste peut partir contre une carte
 *    de même étoile qui me manque. Jamais une Bébou (secrète).
 *  - Une carte PROTÉGÉE (users.tradeProtected) ou dans mes ENVIES (je veux plus d'exemplaires) n'est jamais proposée.
 *  - Les exemplaires déjà engagés (échange en attente, annonce, offre) ne comptent pas.
 *  - Un ÉCHANGE PRÊT = une carte de mes envies chez un joueur qui en a un doublon proposable ⇄ un de mes doublons
 *    proposables de même étoile qui lui manque (en priorité une de SES envies).
 */
import type { RarityId } from './rarity';
import { wantsCard } from './wishFams';

/** échanges prêts renvoyés au plus (zone « Pour toi ») */
export const DEALS_MAX = 12;
/** envies examinées au plus (chacune = une lecture d'index) */
export const DEALS_WISH_SCAN = 60;
/** propriétaires essayés par envie */
export const DEALS_OWNERS_TRY = 3;
/** contreparties vérifiées (« lui manque-t-elle ? ») par propriétaire */
export const DEAL_LACK_CHECKS = 8;
/** autres contreparties possibles renvoyées avec un échange (« modifier ») */
export const DEAL_ALTS = 5;
/** « Ils cherchent tes doublons » : au plus */
export const THEY_WANT_MAX = 8;
/** choix proposés au destinataire (« Choisir autre chose ») */
export const PICK_MAX = 24;
/** cartes protégées au plus (champ du joueur) */
export const PROTECT_MAX = 500;

export interface DealCard {
  cardId: string;
  rarity: RarityId;
}
export interface TradeGuard {
  /** cartes protégées (ids) */
  protected?: readonly string[];
  /** envies (ids) : je veux plus d'exemplaires, je ne donne pas les miens */
  wishlist?: readonly string[];
}

/** Pourquoi une carte n'est pas proposée (null : elle l'est si j'en ai un doublon libre). */
export function guardReason(cardId: string, rarity: RarityId | string, g: TradeGuard): 'secret' | 'protegee' | 'envie' | null {
  if (rarity === 'secret') return 'secret';
  if (g.protected?.includes(cardId)) return 'protegee';
  if (g.wishlist?.includes(cardId)) return 'envie';
  return null;
}

/** Exemplaires proposables d'une carte : on garde toujours un exemplaire, hors exemplaires engagés et cartes gardées. */
export function proposable(row: { cardId: string; rarity: RarityId | string; count: number }, locked: number, g: TradeGuard): number {
  if (guardReason(row.cardId, row.rarity, g)) return 0;
  return Math.max(0, row.count - 1 - Math.max(0, locked));
}

/**
 * Contreparties classées pour un joueur : d'abord les cartes de sa liste d'envies, puis (v2.1.38) celles de ses albums /
 * familles voulus (`wishFams`), puis le reste (ordre d'origine).
 */
export function rankGives<T extends DealCard>(cands: readonly T[], theirWish: ReadonlySet<string>, theirFams?: readonly string[]): T[] {
  const score = (id: string) => (theirWish.has(id) ? 2 : theirFams?.length && wantsCard(undefined, theirFams, id) ? 1 : 0);
  return cands
    .map((c, i) => ({ c, i, s: score(c.cardId) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.c);
}

/** Échange prêt (zone « Pour toi ») : je reçois `get` de `userId`, je donne `give` (modifiable parmi `alts`). */
export interface Deal {
  userId: string;
  name: string;
  avatarUrl?: string;
  online: boolean;
  get: DealCard;
  give: DealCard;
  /** autres cartes que je peux donner à la place (ids, même étoile, qui lui manquent) */
  alts: string[];
  /** `give` est dans ses envies */
  theyWish: boolean;
}
/** Un joueur cherche un de mes doublons proposables (et ne l'a pas). */
export interface TheyWant {
  userId: string;
  name: string;
  avatarUrl?: string;
  online: boolean;
  card: DealCard;
}
export interface ForYou {
  deals: Deal[];
  theyWant: TheyWant[];
  /** documents lus par le serveur pour ce calcul (mesure de coût) */
  reads: number;
  at: number;
}

/** « Chez les joueurs » sous une carte : qui l'a, qui la vend et à quel prix, qui la veut. */
export interface CardPanel {
  owners: Array<{ userId: string; name: string; avatarUrl?: string; online: boolean; count: number; dup: boolean }>;
  sellers: Array<{ id: string; sellerId: string; name: string; price: number; mintNumber: number }>;
  wanters: Array<{ userId: string; name: string; avatarUrl?: string; online: boolean }>;
  /** je l'ai protégée */
  protected: boolean;
  /**
   * (13/11, retours Hugo) prix de référence : la MOYENNE des dernières ventes de cette carte au marché (jusqu'à
   * SOLD_AVG_N), avec leur nombre et la dernière ; absent tant qu'elle ne s'est jamais vendue
   */
  sold?: { avg: number; n: number; last: number };
  /** (05/12, Hugo) les dernières ventes une à une (prix, étoiles, date), les plus récentes d'abord — mêmes lignes que `sold` */
  recent?: Array<{ price: number; rarity: string; at: number }>;
  reads: number;
}
/** (05/12) ventes montrées une à une sur la fiche */
export const SOLD_RECENT_N = 5;
/** ventes prises en compte dans le prix moyen d'une carte */
export const SOLD_AVG_N = 20;
/** moyenne arrondie des prix de vente (les plus récentes d'abord) */
export function soldStats(prices: number[]): CardPanel['sold'] {
  const l = prices.slice(0, SOLD_AVG_N);
  if (!l.length) return undefined;
  return { avg: Math.round(l.reduce((a, b) => a + b, 0) / l.length), n: l.length, last: l[0] };
}
export const EMPTY_PANEL: CardPanel = { owners: [], sellers: [], wanters: [], protected: false, reads: 0 };

/** (30/11, Hugo) « Demander » : mes doublons que je peux donner en échange — ceux que l'autre veut d'abord */
export const GIVE_PICK_MAX = 60;
/** (30/11, Hugo) « Proposer » : ses doublons parmi lesquels je choisis ce que je reçois */
export const GET_PICK_MAX = 400;
export interface GiveOption extends DealCard {
  /** dans ses envies (carte, album ou famille) */
  wished: boolean;
  /** il ne l'a pas encore */
  lacking: boolean;
}
/** ordre d'affichage : ses envies, puis ce qui lui manque, puis le reste (ordre d'origine gardé) */
export const sortGives = <T extends GiveOption>(l: T[]): T[] => l.sort((a, b) => Number(b.wished) - Number(a.wished) || Number(b.lacking) - Number(a.lacking));

/** Contrepartie que le destinataire peut choisir à la place (« Choisir autre chose »). */
export interface PickOption extends DealCard {
  /** il ne l'a pas encore */
  lacking: boolean;
}
