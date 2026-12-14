/**
 * ÉVÉNEMENTS LIMITÉS (V2, 11/11 — 1er vote du sondage des joueurs) : chaque arrivée de nouvelles cartes sort comme un
 * « booster du moment », ouvrable seulement entre son début et sa fin. Logique pure, partagée par le serveur
 * (convex/events.ts, convex/packs.ts), le mode démo (localBackend.ts), la boutique et le dashboard admin.
 *
 * Contenu d'un événement = des sous-thèmes (ou groupes `group:<id>`, comme les missions) et/ou une liste de cartes.
 * Le tirage reste celui des autres boosters (packRoll.ts : mêmes poids par étoile, pity, god pack) sur ce pool.
 * Décisions (11/11) : pas de carte secrète dans un booster du moment (les Bébous restent au Bebou Pack) ; les cartes
 * de l'événement restent aussi dans les boosters normaux (pas d'exclusivité) ; un seul événement à la fois.
 */
import { lang, t as tr } from './i18n';
import { msgRef, str } from './msgRefs';
import { subActive } from './abo';
import { applyRegen, type RegenState } from './packRegen';
import { ALL_THEMES, catalogEntry, catalogInstalled, inSubthemeScope, scopeLabel, type CatalogEntry } from './sets/themes';

export interface EventContent {
  /** sous-thèmes (`pokemon-gen1`…) ou groupes (`group:valorant`) */
  subthemes?: string[];
  /** cartes une à une */
  cards?: string[];
}

/** Un événement tel que le jeu le voit (requête `events:current`, démo). */
export interface PackEvent extends EventContent {
  id: string;
  name: string;
  /** phrase courte sous le nom (fiche, bandeau) */
  blurb?: string;
  /** (version anglaise, lot 4) nom et phrase en anglais, remplis dans le dashboard (facultatifs) */
  nameEn?: string;
  blurbEn?: string;
  startAt: number;
  endAt: number;
  /** couleur du sachet et des filets (#rrggbb) */
  accent: string;
}

/** Clé du booster du moment dans la boutique et la scène d'ouverture (un seul à la fois). */
export const EVENT_KEY = 'event';

/** Limites (dashboard + serveur) */
export const EVENT_LIMITS = { name: 28, blurb: 90, subthemes: 40, cards: 400, maxDays: 60 } as const;

/**
 * (27/11, V3 — sachets « Autocollant », décision de Tom et Hugo) THÈMES du booster du moment : la couleur du sachet suit
 * le thème de l'événement (Télé gris, Noël rouge…). `label` = nom court (labo 047), `logo` = dessin du sticker
 * (packCartoon / packSticker). Données pures : le serveur et le dashboard les lisent aussi.
 */
export const EVENT_THEMES = {
  tele: { fr: 'Télé', en: 'TV', label: 'Télé', tint: '#8d919b', logo: 'tele' }, // i18n-ok
  noel: { fr: 'Noël', en: 'Xmas', label: 'Noël', tint: '#c8232c', logo: 'noel' }, // i18n-ok
  cinema: { fr: 'Cinéma', en: 'Movies', label: 'Ciné', tint: '#8c1d3f', logo: 'pop' }, // i18n-ok
  jeux: { fr: 'Jeux vidéo', en: 'Video games', label: 'Jeux', tint: '#3b3fd8', logo: 'gaming' }, // i18n-ok
  foot: { fr: 'Foot', en: 'Football', label: 'Foot', tint: '#1f5fd0', logo: 'sport' }, // i18n-ok
  voyage: { fr: 'Voyage', en: 'Travel', label: 'Voyage', tint: '#ff5a4d', logo: 'monde' }, // i18n-ok
} as const satisfies Record<string, { fr: string; en: string; label: string; tint: string; logo: 'tele' | 'noel' | 'pop' | 'gaming' | 'sport' | 'monde' }>;
export type EventThemeId = keyof typeof EVENT_THEMES;

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
/**
 * Le thème d'un événement : d'abord sa teinte (choisie dans la palette du dashboard), sinon son nom (« Noël 2026 »,
 * « Soirée télé »). `null` : teinte libre, le sachet prend la teinte telle quelle avec un logo neutre.
 */
export function eventThemeOf(e: { name: string; accent: string }): EventThemeId | null {
  const ids = Object.keys(EVENT_THEMES) as EventThemeId[];
  const byTint = ids.find((id) => EVENT_THEMES[id].tint === e.accent.toLowerCase());
  if (byTint) return byTint;
  const words = fold(e.name).split(/[^a-z0-9]+/);
  return ids.find((id) => [EVENT_THEMES[id].fr, EVENT_THEMES[id].en, EVENT_THEMES[id].label].some((w) => words.includes(fold(w)))) ?? null;
}

/**
 * Teintes proposées dans le dashboard : celles des thèmes ci-dessus (27/11 : violet, fuchsia, pétrole et cuivre
 * retirés — un événement déjà enregistré garde sa teinte, le serveur accepte toujours n'importe quel #rrggbb).
 */
export const EVENT_ACCENTS: Array<[string, string]> = Object.values(EVENT_THEMES).map((t) => [t.tint, t.fr]);

export const isHex = (s: string) => /^#[0-9a-f]{6}$/i.test(s);

/** En cours à `now` ? (début inclus, fin exclue) */
export const eventLive = (e: Pick<PackEvent, 'startAt' | 'endAt'>, now = Date.now()) => e.startAt <= now && now < e.endAt;

/** L'événement en cours (le premier s'il y en avait plusieurs) */
export function liveEvent<T extends Pick<PackEvent, 'startAt' | 'endAt'>>(list: readonly T[] | undefined | null, now = Date.now()): T | null {
  return (list ?? []).filter((e) => eventLive(e, now)).sort((a, b) => a.startAt - b.startAt)[0] ?? null;
}

/**
 * (V3, packs événement — décision de Tom et Hugo, 24/11) RÉSERVE PROPRE au booster d'un événement, à côté de la réserve
 * normale : 1 booster offert par heure, 3 en réserve au plus (5 pour un abonné), achat à 10 × le prix d'un booster
 * (`EVENT_PACK_PRICE`, src/core/economy.ts). Ouvrir un booster d'événement ne prend plus un booster normal.
 * Décidé (« booster de lancement ») : la réserve d'un événement démarre à 1 booster à son début et se recharge depuis
 * ce début (un joueur qui arrive 2 h après en trouve 3). Stockage paresseux comme la réserve normale : `{ id, n, at }`
 * n'est écrit qu'à l'ouverture ou à l'achat ; un autre id (nouvel événement) repart de zéro.
 */
export const EVENT_REGEN_MS = 3_600_000;
export const EVENT_CAP = 3;
/** boosters d'événement de réserve en plus pour un abonné (texte `ab.p5`) */
export const SUB_EXTRA_EVENT_PACKS = 2;
/** booster de lancement : la réserve d'un événement démarre à 1 */
export const EVENT_LAUNCH_PACKS = 1;

/** réserve d'événement enregistrée sur le joueur (convex/schema.ts `users.ev`) ; `ahead` : boosters scellés d'avance */
export interface EventStore {
  id: string;
  n: number;
  at: number;
  ahead?: number;
}

/** Réserve maximale d'événement (3, ou 5 pour un abonné et pour les 2 admins — Tom et Hugo, décision du 30/11). */
export const eventCapOf = (u: { subUntil?: number; isAdmin?: boolean } | null | undefined, now = Date.now()) =>
  EVENT_CAP + (subActive(u, now) || u?.isAdmin ? SUB_EXTRA_EVENT_PACKS : 0);

/**
 * Réserve d'événement à `now` (recharge comprise, arrêtée à la fin de l'événement). `stored` d'un autre événement (ou
 * absent) : réserve neuve (booster de lancement, recharge depuis le début).
 */
export function eventRegen(stored: EventStore | null | undefined, e: Pick<PackEvent, 'id' | 'startAt' | 'endAt'>, now: number, cap: number): RegenState & { ahead: number } {
  const s = stored && stored.id === e.id ? stored : { n: EVENT_LAUNCH_PACKS, at: e.startAt, ahead: 0 };
  const t = Math.max(Math.min(now, e.endAt), s.at);
  const r = applyRegen(s.n, s.at, t, 0, cap, EVENT_REGEN_MS);
  return { ...r, nextAt: r.nextAt !== null && r.nextAt < e.endAt ? r.nextAt : null, ahead: s.ahead ?? 0 };
}

/** Signature du contenu (clé de cache du pool de tirage) */
export const contentSig = (c: EventContent) => `${[...(c.subthemes ?? [])].sort().join(',')}|${[...(c.cards ?? [])].sort().join(',')}`;

const poolCache = new Map<string, CatalogEntry[]>();

/**
 * Cartes d'un événement (ordre du catalogue, sans doublon) : jamais de secrète ni de carte du thème secret (Bébous).
 * Ids inconnus ignorés (carte retirée du catalogue depuis).
 */
export function eventCards(c: EventContent): CatalogEntry[] {
  const key = contentSig(c);
  const hit = poolCache.get(key);
  if (hit) return hit;
  const out: CatalogEntry[] = [];
  const seen = new Set<string>();
  const scopes = c.subthemes ?? [];
  if (scopes.length)
    for (const t of ALL_THEMES) {
      if (t.secret) continue;
      // par sous-thème (quelques centaines), pas par carte (37 000) : le serveur le calcule à froid
      for (const st of t.subthemes) {
        const all = scopes.some((s) => inSubthemeScope(s, st.id));
        // (14/12) événement créé sur un ancien petit album de jeux vidéo : ses cartes sont maintenant dans un gros album
        if (!all && !st.licences?.some((l) => scopes.includes(l.id))) continue;
        for (const e of st.cards)
          if ((all || scopes.includes(e.licence ?? '')) && e.rarity !== 'secret' && !seen.has(e.id)) {
            seen.add(e.id);
            out.push(e);
          }
      }
    }
  for (const id of c.cards ?? []) {
    const e = catalogEntry(id);
    if (!e || e.rarity === 'secret' || e.themeId === 'bebous' || seen.has(e.id)) continue;
    seen.add(e.id);
    out.push(e);
  }
  // (client : le catalogue complet arrive pendant le démarrage — on ne fige pas un pool calculé trop tôt)
  if (catalogInstalled()) poolCache.set(key, out);
  return out;
}

/** « Valorant · Pokémon · 12 cartes à part » (dashboard, fiche) */
export function contentLabel(c: EventContent): string {
  const parts = (c.subthemes ?? []).map((s) => scopeLabel(s));
  const n = c.cards?.length ?? 0;
  if (n) parts.push(tr('ev.cardsApart', { n }));
  return parts.join(' · ');
}

/** Contrôle d'un événement avant enregistrement : message d'erreur en français, ou null. */
export function checkEvent(e: { name: string; startAt: number; endAt: number; accent: string; blurb?: string } & EventContent): string | null {
  const name = e.name.trim();
  if (name.length < 2) return 'Donne un nom à l’événement (2 lettres au moins).'; // i18n-ok
  if (name.length > EVENT_LIMITS.name) return `Nom trop long (${EVENT_LIMITS.name} caractères au plus : il est moulé sur le sachet).`; // i18n-ok
  if ((e.blurb ?? '').length > EVENT_LIMITS.blurb) return `Phrase trop longue (${EVENT_LIMITS.blurb} caractères au plus).`; // i18n-ok
  if (!Number.isFinite(e.startAt) || !Number.isFinite(e.endAt)) return 'Dates invalides.'; // i18n-ok
  if (e.endAt <= e.startAt) return 'La fin doit venir après le début.'; // i18n-ok
  if (e.endAt - e.startAt > EVENT_LIMITS.maxDays * 86_400_000) return `${EVENT_LIMITS.maxDays} jours au plus.`; // i18n-ok
  if (!isHex(e.accent)) return 'Couleur invalide (#rrggbb).'; // i18n-ok
  if ((e.subthemes?.length ?? 0) > EVENT_LIMITS.subthemes) return `${EVENT_LIMITS.subthemes} sous-thèmes au plus.`; // i18n-ok
  if ((e.cards?.length ?? 0) > EVENT_LIMITS.cards) return `${EVENT_LIMITS.cards} cartes à part au plus (sinon, choisis un sous-thème).`; // i18n-ok
  // (30/11, Tom : « mets tout en place mais avec un booster vide pour le moment ») un événement SANS cartes est
  // accepté : sa réserve se remplit, la boutique le montre « BIENTÔT » (shop.ts, `eventPack`), le serveur refuse de
  // l'ouvrir (packRoll.ts `isValidPackRequest`) et l'annonce aux joueurs attend les cartes (convex/events.ts `tick`).
  return null;
}

/** Temps restant, court : « 2 j 4 h », « 3 h 12 min », « 12 min », « 40 s » */
export function fmtLeft(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  // (version anglaise) « 2 j 4 h » → « 2d 4h » (le serveur, pour les notifications, passe aussi par lang() : inLang)
  if (lang() === 'en') {
    if (d > 0) return h ? `${d}d ${h}h` : `${d}d`;
    if (h > 0) return m ? `${h}h ${String(m).padStart(2, '0')}m` : `${h}h`;
  }
  if (d > 0) return h ? `${d} j ${h} h` : `${d} j`;
  if (h > 0) return m ? `${h} h ${String(m).padStart(2, '0')} min` : `${h} h`;
  if (m > 0) return `${m} min`;
  return `${s} s`;
}

/**
 * Mode démo et localBackend : un événement d'exemple, toujours en cours (commencé il y a 2 h, encore 2 j 6 h),
 * sur les armes Valorant (catalogue de base : présent même avant les gros sets).
 */
export function demoEvent(now = Date.now()): PackEvent {
  const h = 3_600_000;
  const start = Math.floor(now / h) * h - 2 * h;
  return { id: 'demo-valorant', name: 'Valorant', blurb: tr('ev.demoBlurb'), startAt: start, endAt: start + 56 * h, accent: EVENT_THEMES.jeux.tint, subthemes: ['group:valorant'] };
}

/**
 * (version anglaise, lot 4) Événement reçu du serveur : `name` et `blurb` suivent la langue active (l'anglais s'il a été
 * rempli dans le dashboard, sinon le français).
 */
export function localEvent(e: PackEvent): PackEvent {
  const { name, blurb, ...rest } = e;
  return Object.defineProperties({ ...rest } as PackEvent, {
    name: { get: () => (lang() === 'en' && e.nameEn) || name, enumerable: true },
    blurb: { get: () => (lang() === 'en' && e.blurbEn) || blurb, enumerable: true },
  });
}
// (messages stockés : nom et phrase de l'événement, et durée restante, dans la langue active)
msgRef('event', (p) => (lang() === 'en' ? str(p.eventEn) : undefined));
msgRef('blurb', (p) => (lang() === 'en' ? str(p.blurbEn) : undefined));
msgRef('left', (p) => (typeof p.leftMs === 'number' ? fmtLeft(p.leftMs).replace(/ /g, '\u00a0') : undefined));

