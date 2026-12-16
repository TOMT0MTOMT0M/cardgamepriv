/**
 * BATTLE (16/12, Hugo — docs/chantiers/battle.md) : Pack Battle et Battle Royale fusionnés. Règles pures, partagées par
 * le serveur (convex/battles.ts), le mode démo et l'interface.
 *
 *  - Le créateur choisit une SUITE de boosters (1 à 10) : chaque joueur ouvre exactement la même, manche par manche.
 *  - Mise en PIÈCES = prix boutique de la suite (booster 300, booster d'événement 3 000, seulement pendant l'événement).
 *    Débitée en créant ou en rejoignant, sans retrait possible.
 *  - Formats : `teams` équipes de `size` joueurs (1v1 = 2×1, 2v2 = 2×2 … 4v4 = 2×4 ; chacun pour soi = 3 à 8 × 1).
 *  - Départ : plein → tout de suite ; sinon à l'échéance choisie (1 h à 24 h) avec les présents. Il faut au moins deux
 *    équipes non vides, sinon la battle est annulée et remboursée.
 *  - Gagne le plus haut total d'étoiles (équipe : somme, ou MOYENNE par joueur si les équipes ne sont pas pleines pareil).
 *  - Le gagnant prend toutes les cartes. Équipe gagnante : son meilleur joueur prend les 6★ et plus, le reste est
 *    partagé pour que chacun ait le même total d'étoiles (au plus près). Égalité en tête entre équipes : tout est
 *    distribué au hasard entre les joueurs des équipes ex æquo, comme la Royale.
 *  - Les boosters d'une battle ne comptent ni pour le pity ni pour les missions « ouvrir des boosters ».
 */
import { fe } from './errors';
import { CARD_STARS, EVENT_PACK_PRICE, SHOP_PACK_PRICE, starsOf } from './economy';
import type { GameCard } from './games';
import type { RarityId } from './rarity';

export const BATTLE_MAX_PACKS = 10;
export const BATTLE_MAX_SEATS = 8;
/** délais d'attente proposés au créateur, en heures */
export const BATTLE_DELAYS_H = [1, 3, 6, 12, 24] as const;

/** un booster de la suite : bébou pack, thème, ou booster de l'événement en cours */
export interface BattlePack {
  kind: 'theme' | 'bebou';
  themeId?: string;
  eventId?: string;
}
export interface BattleFormat {
  teams: number;
  size: number;
}

export const packPrice = (p: BattlePack) => (p.eventId ? EVENT_PACK_PRICE : SHOP_PACK_PRICE);
export const battlePrice = (packs: readonly BattlePack[]) => packs.reduce((a, p) => a + packPrice(p), 0);
export const seatsOf = (f: BattleFormat) => f.teams * f.size;
export const isSolo = (f: BattleFormat) => f.size === 1;

/** format valide : 2 équipes de 1 à 4, ou chacun pour soi de 2 à 8 */
export function formatProblem(f: BattleFormat): string | null {
  if (!Number.isInteger(f.teams) || !Number.isInteger(f.size)) return fe('battle.1');
  if (f.size === 1 && f.teams >= 2 && f.teams <= BATTLE_MAX_SEATS) return null;
  if (f.teams === 2 && f.size >= 2 && f.size <= 4) return null;
  return fe('battle.1');
}

/** problème de la suite de boosters (nombre, sortes ; les thèmes et l'événement sont vérifiés par l'appelant) */
export function packsProblem(packs: readonly BattlePack[]): string | null {
  if (packs.length < 1 || packs.length > BATTLE_MAX_PACKS) return fe('battle.2', { p0: BATTLE_MAX_PACKS });
  if (packs.some((p) => p.kind !== 'theme' && p.kind !== 'bebou')) return fe('battle.3');
  return null;
}

export const delayProblem = (hours: number) => ((BATTLE_DELAYS_H as readonly number[]).includes(hours) ? null : fe('battle.4'));

/** équipes non vides (nombre de joueurs par équipe) */
export const teamCounts = (f: BattleFormat, players: ReadonlyArray<{ team: number }>) => Array.from({ length: f.teams }, (_, t) => players.filter((p) => p.team === t).length);

/** la battle peut partir : au moins deux équipes non vides */
export const canStart = (f: BattleFormat, players: ReadonlyArray<{ team: number }>) => teamCounts(f, players).filter((n) => n > 0).length >= 2;

/** première place libre (équipe la moins remplie, à égalité la plus basse) ; `want` : équipe demandée si elle a de la place */
export function seatFor(f: BattleFormat, players: ReadonlyArray<{ team: number }>, want?: number): number | null {
  const counts = teamCounts(f, players);
  if (want !== undefined && want >= 0 && want < f.teams && counts[want] < f.size) return want;
  let best = -1;
  for (let t = 0; t < f.teams; t++) if (counts[t] < f.size && (best < 0 || counts[t] < counts[best])) best = t;
  return best < 0 ? null : best;
}

export interface BattleResult {
  /** étoiles de chaque joueur (dans l'ordre de `players`) */
  stars: number[];
  /** score de chaque équipe (somme, ou moyenne × taille si les équipes non vides n'ont pas le même nombre de joueurs) */
  teamScore: number[];
  /** équipe(s) gagnante(s) */
  winners: number[];
  /** cartes reçues par chaque joueur */
  awarded: GameCard[][];
  /**
   * (Hugo, 16/12) équipe gagnante avec PLUSIEURS 6★ : elles attendent le choix du meilleur de l'équipe (`by`), hors
   * `awarded` ; il garde celles qu'il veut, les autres vont à ses coéquipiers (`battlePickShare`). Une seule 6★ :
   * il a l'ascendant, elle est déjà dans sa part.
   */
  pick?: { by: number; cards: GameCard[] };
}

const isTop = (r: RarityId) => CARD_STARS[r] >= CARD_STARS.mythic;

/**
 * Résultat : `cards[i]` = toutes les cartes ouvertes par le joueur i (toutes manches), `teams[i]` son équipe.
 * Score d'équipe comparable même quand les équipes non vides ont des tailles différentes (départ à l'échéance) :
 * moyenne par joueur ; à tailles égales, c'est la somme (même classement, chiffres plus parlants).
 */
export function battleResult(cards: GameCard[][], teams: readonly number[], nTeams: number, rand: () => number): BattleResult {
  const stars = cards.map((c) => starsOf(c));
  const members = Array.from({ length: nTeams }, (_, t) => teams.map((x, i) => (x === t ? i : -1)).filter((i) => i >= 0));
  const live = members.filter((m) => m.length > 0);
  const even = live.every((m) => m.length === live[0].length);
  const teamScore = members.map((m) => {
    if (!m.length) return -1;
    const sum = m.reduce((a, i) => a + stars[i], 0);
    return even ? sum : Math.round((sum / m.length) * 100) / 100;
  });
  const best = Math.max(...teamScore);
  const winners = teamScore.map((s, t) => (s === best ? t : -1)).filter((t) => t >= 0);
  const awarded: GameCard[][] = cards.map(() => []);
  const pot = cards.flat();
  if (winners.length > 1) {
    // ex æquo : mélange, puis tour de table entre tous les joueurs des équipes ex æquo
    const seats = winners
      .flatMap((t) => members[t])
      .map((w) => ({ w, k: rand() }))
      .sort((x, y) => x.k - y.k)
      .map((x) => x.w);
    pot.map((c) => ({ c, k: rand() }))
      .sort((x, y) => x.k - y.k)
      .forEach(({ c }, i) => awarded[seats[i % seats.length]].push(c));
    return { stars, teamScore, winners, awarded };
  }
  const team = members[winners[0]];
  if (team.length === 1) {
    awarded[team[0]] = pot;
    return { stars, teamScore, winners, awarded };
  }
  // équipe : le meilleur (à égalité, le premier arrivé) prend les 6★ et plus ; le reste, de la plus forte à la plus
  // faible, va chaque fois au membre qui a le moins d'étoiles REÇUES hors 6★ → parts égales au plus près
  const lead = team.reduce((a, i) => (stars[i] > stars[a] ? i : a), team[0]);
  const got = new Map(team.map((i) => [i, 0]));
  const tops = pot.filter((c) => isTop(c.rarity));
  const pick = tops.length >= 2 ? { by: lead, cards: tops } : undefined;
  if (!pick) awarded[lead].push(...tops);
  const rest = pot.filter((c) => !isTop(c.rarity)).sort((a, b) => CARD_STARS[b.rarity] - CARD_STARS[a.rarity]);
  for (const c of rest) {
    const to = team.reduce((a, i) => (got.get(i)! < got.get(a)! ? i : a), team[0]);
    awarded[to].push(c);
    got.set(to, got.get(to)! + CARD_STARS[c.rarity]);
  }
  return { stars, teamScore, winners, awarded, ...(pick ? { pick } : {}) };
}

/** délai du choix des 6★ ; passé ce délai, le meilleur les garde toutes (comme avant le choix) */
export const BATTLE_PICK_MS = 24 * 3600_000;

/**
 * Choix des 6★ fait : `keep` = indices (dans `pick.cards`) que le meilleur garde ; les autres, de la plus forte à la
 * plus faible, vont chaque fois au coéquipier qui a le moins d'étoiles reçues. Renvoie les cartes à AJOUTER à chacun.
 */
export function battlePickShare(pick: { by: number; cards: GameCard[] }, team: readonly number[], awarded: readonly GameCard[][], keep: readonly number[]): GameCard[][] {
  const add: GameCard[][] = awarded.map(() => []);
  const mates = team.filter((i) => i !== pick.by);
  const got = new Map(mates.map((i) => [i, awarded[i].reduce((a, c) => a + CARD_STARS[c.rarity], 0)]));
  const kept = new Set(keep.filter((k) => Number.isInteger(k) && k >= 0 && k < pick.cards.length));
  const give = pick.cards.filter((_, k) => !kept.has(k)).sort((a, b) => CARD_STARS[b.rarity] - CARD_STARS[a.rarity]);
  pick.cards.forEach((c, k) => kept.has(k) && add[pick.by].push(c));
  for (const c of give) {
    if (!mates.length) {
      add[pick.by].push(c);
      continue;
    }
    const to = mates.reduce((a, i) => (got.get(i)! < got.get(a)! ? i : a), mates[0]);
    add[to].push(c);
    got.set(to, got.get(to)! + CARD_STARS[c.rarity]);
  }
  return add;
}
