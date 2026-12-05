import { fe } from './errors';
import { missionDay } from './missions';

/**
 * SÉRIE DE CONNEXION — logique partagée serveur (convex/users.ts), mode démo et interface.
 *
 * Chaque jour (heure de Paris) où le joueur ouvre le jeu, la série avance d'un cran ; un jour sauté la remet à 1.
 * Le compteur ne s'arrête pas à 7 : le jour 8 est le jour 1 d'un nouveau cycle (« 3/7 »), la série totale reste
 * visible sur le profil.
 *
 * (05/12, Hugo : « elle n'offre rien avant le dernier jour ») un cadeau CHAQUE jour : des pièces les jours 1 à 6
 * (`STREAK_DAILY`), les 10 boosters le jour 7. Et plus rien ne se perd :
 *  - les pièces du jour se réclament tant que le jour dure (jour suivant : celles du nouveau jour) ;
 *  - les boosters d'un cycle fini restent dus tant qu'ils ne sont pas pris (jour 8, 9… et même après une série cassée,
 *    `owed`) — un cycle au plus : pas de rattrapage des semaines d'avant la règle.
 */
export const STREAK_CYCLE = 7;
/** Boosters offerts à chaque semaine (cycle de 7 jours) de connexion d'affilée — au-dessus du plafond de réserve.
 * (retours live 04) 10 boosters, au lieu de 5. */
export const STREAK_REWARD = 10;
/** (05/12) pièces des jours 1 à 6 du cycle (700 par semaine) */
export const STREAK_DAILY = [50, 75, 100, 125, 150, 200] as const;

export interface StreakState {
  /** jours d'affilée (≥ 1 dès la première visite) */
  count: number;
  /** dernier jour compté (« 2026-11-03 ») */
  day: string;
  /** valeur de `count` à laquelle la dernière récompense en boosters a été réclamée (0 : jamais) */
  rewardedAt: number;
  /** (05/12) jour dont les pièces quotidiennes ont été réclamées */
  coinDay?: string;
  /** (05/12) boosters d'un cycle fini mais pas réclamé avant que la série casse */
  owed?: number;
}

const dayAfter = (day: string): string => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
};

/** dernier cycle terminé (multiple de 7 ≤ count) */
const cycleEnd = (s: StreakState) => s.count - (s.count % STREAK_CYCLE);
/** boosters dus : le dernier cycle fini s'il n'est pas réclamé, plus ceux gardés d'une série cassée */
export const streakPacksDue = (s: StreakState | undefined): number =>
  !s ? 0 : Math.max(0, s.owed ?? 0) + (cycleEnd(s) >= STREAK_CYCLE && s.rewardedAt < cycleEnd(s) ? STREAK_REWARD : 0);
/** pièces dues aujourd'hui (jours 1 à 6, une fois par jour) ; `s` est la série déjà touchée aujourd'hui */
export const streakCoinsDue = (s: StreakState | undefined): number => {
  if (!s || s.coinDay === s.day) return 0;
  const d = streakDay(s);
  return d >= 1 && d < STREAK_CYCLE ? STREAK_DAILY[d - 1] : 0;
};

/** Visite d'aujourd'hui : avance la série (ou la relance). Renvoie `null` si rien ne change. */
export function touchStreak(s: StreakState | undefined, now: number): StreakState | null {
  const today = missionDay(now);
  if (s && s.day === today) return null;
  if (s && dayAfter(s.day) === today) return { ...s, count: s.count + 1, day: today };
  // série cassée : les boosters d'un cycle fini non réclamés sont gardés
  const owed = streakPacksDue(s);
  return { count: 1, day: today, rewardedAt: 0, ...(owed ? { owed } : {}) };
}

/** Jour affiché dans le cycle : 1..7. */
export const streakDay = (s: StreakState | undefined): number => (s ? ((s.count - 1) % STREAK_CYCLE) + 1 : 0);

/** Quelque chose à réclamer (pièces du jour, boosters dus). */
export const streakClaimable = (s: StreakState | undefined): boolean => streakCoinsDue(s) > 0 || streakPacksDue(s) > 0;

/** État après réclamation et ce qu'elle rapporte (ou message d'erreur). `s` : série touchée aujourd'hui. */
export function claimStreak(s: StreakState | undefined): { state: StreakState; coins: number; packs: number } | string {
  if (!s || !streakClaimable(s)) return fe('streak.1');
  const coins = streakCoinsDue(s);
  const packs = streakPacksDue(s);
  const end = cycleEnd(s);
  const { owed: _o, ...rest } = s;
  return { state: { ...rest, rewardedAt: packs ? Math.max(s.rewardedAt, end) : s.rewardedAt, ...(coins ? { coinDay: s.day } : {}) }, coins, packs };
}
