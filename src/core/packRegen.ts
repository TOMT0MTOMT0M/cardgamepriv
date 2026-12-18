/**
 * Recharge des boosters — logique pure, AUCUN import : partagée par le serveur Convex (convex/users.ts, packs.ts),
 * le mode démo et l'en-tête du jeu (compte à rebours).
 *
 * Règle du groupe (2 nov.) : **1 booster toutes les 5 minutes, jusqu'à 15 en réserve**. Remplace le « +2 toutes les 12 h ».
 * Calcul paresseux : on stocke la réserve et l'instant de départ du prochain booster (`regenAt`) ; la recharge
 * accumulée est appliquée au moment où on la lit ou la dépense. Réserve pleine : le minuteur est à l'arrêt et repart
 * quand on ouvre un booster. Une réserve au-dessus de 15 (cadeau, ancien solde) est gardée, sans recharge.
 */
export const PACK_REGEN_MS = 5 * 60 * 1000;
export const PACK_CAP = 15;

export interface RegenState {
  /** boosters disponibles maintenant */
  balance: number;
  /** départ du booster en cours de recharge (à stocker) */
  regenAt: number;
  /** instant où le prochain booster arrive (null : réserve pleine) */
  nextAt: number | null;
}

/**
 * (ouverture 07/11) BOOST DE RECHARGE ×2 : jusqu'à `boostUntil`, un booster arrive deux fois plus vite (2 min 30).
 * On raisonne en « temps effectif » : une milliseconde passée pendant le boost compte double. Sans boost (0 / absent),
 * le calcul est exactement l'ancien.
 */
export const BOOST_MS = 24 * 3600 * 1000;

/**
 * (18/12, Hugo) RECHARGE ×2 POUR TOUT LE MONDE sur des créneaux datés, réserve normale seulement (pas les événements) :
 * Nouvel An, du 31/12/2026 12 h au 01/01/2027 12 h, heure de Paris (UTC+1 en hiver). Rien à lancer : le calcul en tient
 * compte dès que l'heure arrive, côté serveur comme côté client.
 */
export const GLOBAL_BOOSTS: ReadonlyArray<readonly [number, number]> = [[Date.UTC(2026, 11, 31, 11), Date.UTC(2027, 0, 1, 11)]];
/** Créneau ×2 global en cours à `now` (fin), sinon 0 — pour la bulle « ×2 » de l'en-tête. */
export const globalBoostUntil = (now = Date.now()) => GLOBAL_BOOSTS.find(([a, b]) => now >= a && now < b)?.[1] ?? 0;

/** créneaux ×2 qui touchent [from, ∞) : le boost d'arrivée (jusqu'à `boostUntil`) et les créneaux globaux, fusionnés */
function boostSpans(from: number, boostUntil: number, global: boolean): Array<[number, number]> {
  const raw: Array<[number, number]> = [];
  if (boostUntil > from) raw.push([from, boostUntil]);
  if (global) for (const [a, b] of GLOBAL_BOOSTS) if (b > from) raw.push([Math.max(a, from), b]);
  raw.sort((x, y) => x[0] - y[0]);
  const out: Array<[number, number]> = [];
  for (const s of raw) {
    const last = out[out.length - 1];
    if (last && s[0] <= last[1]) last[1] = Math.max(last[1], s[1]);
    else out.push([s[0], s[1]]);
  }
  return out;
}
/** temps effectif écoulé de `from` à `to` (le temps sous boost compte double) */
const effSpan = (from: number, to: number, spans: Array<[number, number]>) => {
  let eff = to - from;
  for (const [a, b] of spans) eff += Math.max(0, Math.min(to, b) - Math.max(from, a));
  return eff;
};
/** instant réel où `eff` ms de temps effectif sont écoulées depuis `from` */
const realAt = (from: number, eff: number, spans: Array<[number, number]>) => {
  let t = from;
  let left = eff;
  for (const [a0, b] of spans) {
    const a = Math.max(a0, t);
    if (b <= a) continue;
    if (left <= a - t) return t + left;
    left -= a - t;
    if (left <= 2 * (b - a)) return a + left / 2;
    left -= 2 * (b - a);
    t = b;
  }
  return t + left;
};

/**
 * `cap` : réserve maximale du joueur (15 ; 20 pour un abonné — src/core/abo.ts, packCapOf). `period` : (V3, packs
 * événement) durée d'une recharge — 5 min pour la réserve normale, 1 h pour celle d'un événement (src/core/events.ts).
 */
export function applyRegen(balance: number, regenAt: number, now: number, boostUntil = 0, cap = PACK_CAP, period = PACK_REGEN_MS): RegenState {
  if (balance >= cap) return { balance, regenAt: now, nextAt: null };
  // créneaux ×2 globaux : réserve normale seulement (la réserve d'un événement a sa période d'1 h)
  const spans = boostSpans(regenAt, boostUntil, period === PACK_REGEN_MS);
  const gained = Math.max(0, Math.floor(effSpan(regenAt, now, spans) / period));
  const b = Math.min(cap, balance + gained);
  if (b >= cap) return { balance: b, regenAt: now, nextAt: null };
  const at = realAt(regenAt, gained * period, spans);
  return { balance: b, regenAt: at, nextAt: realAt(at, period, spans) };
}

/** Instant réel où la réserve sera PLEINE (null : déjà pleine) — notifications push « réserve pleine ». */
export function fullAt(balance: number, regenAt: number, now: number, boostUntil = 0, cap = PACK_CAP): number | null {
  const r = applyRegen(balance, regenAt, now, boostUntil, cap);
  if (r.balance >= cap) return null;
  return realAt(r.regenAt, (cap - r.balance) * PACK_REGEN_MS, boostSpans(r.regenAt, boostUntil, true));
}

/** Boost encore actif à `now` (pour l'affichage) : boost d'arrivée ou créneau ×2 global. */
export const boostLeft = (boostUntil: number | undefined, now = Date.now()) => Math.max(0, Math.max(boostUntil ?? 0, globalBoostUntil(now)) - now);

/** « 3:07 » */
export const fmtCountdown = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
