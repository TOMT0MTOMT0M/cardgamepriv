/**
 * (30/11, demande de Tom) RÉCAP DE LA SAISON 0 — « Wrapped » montré une fois à chaque joueur à sa première visite après
 * la clôture de la saison 0 (minuit, 1er décembre), puis revu depuis son profil.
 *
 * Données pures, partagées serveur (convex/seasonRecap.ts : calcul une fois pour toutes à la clôture) et client
 * (src/game/views/recap.ts). Aucun import du catalogue (le serveur charge ce module dans ses fonctions).
 *
 * Jours joués : les boosters ouverts ne sont gardés que 2 jours (convex/migrations.ts, PACK_RETENTION_DAYS) ; on compte
 * donc les jours (de Paris) où le joueur a obtenu ou retiré une carte, d'après sa collection (`firstPulledAt` /
 * `lastPulledAt` de chaque ligne) — un jour joué sans aucune carte nouvelle ni retirée échappe au compte (rare).
 */
import { missionDay } from './parisTime';
import type { RarityId } from './rarity';

/** Une carte montrée dans le récap (6★ possédées, plus belle carte). */
export interface RecapCard {
  cardId: string;
  rarity: RarityId;
  mint?: number;
}

export interface SeasonRecap {
  /** saison (« 2026-11 » = saison 0) */
  key: string;
  name: string;
  avatarUrl?: string;
  /** classement final de la saison (1 = premier ; 0 = pas classé) et nombre de joueurs classés */
  rank: number;
  ranked: number;
  /** cartes différentes gagnées pendant la saison, boosters reçus en récompense, God pack */
  gained: number;
  reward: number;
  god: boolean;
  /** place au classement de complétion (cartes différentes) parmi `players` joueurs */
  overallRank: number;
  players: number;
  /** boosters ouverts depuis l'ouverture du club, et part des autres joueurs qui en ont ouvert moins (0..100) */
  packs: number;
  packsBeat: number;
  /** jours (de Paris) joués ; première carte ; plus grosse journée (cartes nouvelles) */
  days: number;
  firstAt: number;
  bestDay: { day: string; cards: number } | null;
  /** cartes différentes / possibles */
  uniques: number;
  total: number;
  /** 6★ (mythiques) possédées : nombre et les plus belles (affichées) ; 5★ ; Bébous secrets */
  sixes: number;
  sixCards: RecapCard[];
  fives: number;
  secrets: number;
  /** plus belle carte (étoile la plus haute, puis plus petit numéro) */
  best: RecapCard | null;
  /** thème où le joueur a le plus de cartes différentes (id du thème : monde, gaming, pop, sport) */
  topTheme: { id: string; uniques: number } | null;
  trades: number;
  burned: number;
  streak: number;
}

/** 6★ affichées au plus dans le récap (les autres : « + N ») */
export const RECAP_SIX_SHOWN = 12;

const RANK: Record<RarityId, number> = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4, mythic: 5, secret: 6 };

/** Une ligne de collection (champs utiles seulement). */
export interface InvLite {
  cardId: string;
  rarity: RarityId;
  bestMintNumber: number;
  firstPulledAt: number;
  lastPulledAt: number;
}

const finer = (a: RecapCard, b: RecapCard) => RANK[b.rarity] - RANK[a.rarity] || (a.mint ?? 1e9) - (b.mint ?? 1e9) || (a.cardId < b.cardId ? -1 : 1);

/** Ce que la collection dit de la saison (lignes obtenues avant `before`). */
export function invSummary(rows: InvLite[], before: number): Pick<SeasonRecap, 'days' | 'firstAt' | 'bestDay' | 'sixes' | 'sixCards' | 'fives' | 'secrets' | 'best'> {
  const days = new Set<string>();
  const fresh: Record<string, number> = {};
  let firstAt = 0;
  let fives = 0;
  let secrets = 0;
  let best: RecapCard | null = null;
  const six: RecapCard[] = [];
  for (const r of rows) {
    if (r.firstPulledAt >= before) continue;
    const d = missionDay(r.firstPulledAt);
    days.add(d);
    fresh[d] = (fresh[d] ?? 0) + 1;
    if (r.lastPulledAt && r.lastPulledAt < before) days.add(missionDay(r.lastPulledAt));
    if (!firstAt || r.firstPulledAt < firstAt) firstAt = r.firstPulledAt;
    const c: RecapCard = { cardId: r.cardId, rarity: r.rarity, mint: r.bestMintNumber };
    if (r.rarity === 'mythic') six.push(c);
    else if (r.rarity === 'legendary') fives++;
    else if (r.rarity === 'secret') secrets++;
    if (!best || finer(c, best) < 0) best = c;
  }
  const top = Object.entries(fresh).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1))[0];
  six.sort(finer);
  return { days: days.size, firstAt, bestDay: top ? { day: top[0], cards: top[1] } : null, sixes: six.length, sixCards: six.slice(0, RECAP_SIX_SHOWN), fives, secrets, best };
}

/** Thème le plus rempli d'après les compteurs du classement (PlayerStats). */
export function topThemeOf(s: { worldUniques?: number; gamingUniques?: number; popUniques?: number; sportUniques?: number } | null | undefined): SeasonRecap['topTheme'] {
  if (!s) return null;
  const all: [string, number][] = [
    ['monde', s.worldUniques ?? 0],
    ['gaming', s.gamingUniques ?? 0],
    ['pop', s.popUniques ?? 0],
    ['sport', s.sportUniques ?? 0],
  ];
  const t = all.sort((x, y) => y[1] - x[1])[0];
  return t[1] > 0 ? { id: t[0], uniques: t[1] } : null;
}

/** Part (0..100, arrondie) des AUTRES valeurs de `all` (qui contient la mienne) strictement plus petites que `mine`. */
export function beatPct(mine: number, all: number[]): number {
  if (all.length < 2) return 0;
  const below = all.filter((x) => x < mine).length;
  return Math.round((below / (all.length - 1)) * 100);
}

/** Rang (1 = premier, ex æquo au même rang) de `mine` parmi `all` (qui la contient), du plus grand au plus petit. */
export function rankIn(mine: number, all: number[]): number {
  return all.filter((x) => x > mine).length + 1;
}
