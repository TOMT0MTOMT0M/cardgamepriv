/**
 * (26/11, coût Convex) STATISTIQUES DE COLLECTION TENUES PAR DIFFÉRENCE pour le classement (convex/profiles.ts).
 *
 * AVANT : dès qu'un joueur ouvrait un booster, le cron du classement relisait sa collection ENTIÈRE (jusqu'à 17 700
 * lignes, 5,9 Mo lus pour un seul joueur), et le filet de 24 h relisait les 33 collections chaque jour : ≈ 37 % de la
 * Database I/O de la prod (mesure du 26/11, journaux de fonctions).
 * MAINTENANT : on garde, par joueur (table `rankInc`), les compteurs dont dépendent les statistiques (`statsFrom`) et
 * l'instant du calcul ; la fois suivante, on ne relit que les lignes écrites ou supprimées depuis (index `by_user_rev`
 * d'`inventory` et d'`invGone`, posés par convex/invRev.ts) et, pour une carte apparue ou disparue, ses autres lignes
 * (une petite lecture d'index). Relecture complète : pas encore de compteurs, catalogue changé, trop de changements
 * d'un coup (migration), trace de suppression sans date de naissance, ou une fois par semaine (filet).
 *
 * Seule la PRÉSENCE d'une ligne (carte, étoile) compte pour les statistiques (pas le nombre d'exemplaires). Pour savoir
 * si une ligne relue était déjà là au calcul précédent (instant T, lecture S) :
 *  - `win` : les lignes présentes à S écrites depuis T − MARGE (une mutation partie avant T peut se valider après S :
 *    son `rev`, l'horloge de son départ, est alors ≥ T − MARGE, et on la relit de toute façon) ;
 *  - une ligne relue, hors `win` et née avant T − MARGE/2, était là (et écrite avant T − MARGE) ; née après, non ;
 *  - une suppression relue, absente de `gw` (traces déjà vues à S) : faite après S ; la ligne était là si elle est née
 *    avant T − MARGE/2 (`invGone.born`).
 * Hypothèses (tenues par le code serveur) : une seule ligne par (joueur, carte, étoile) ; jamais de carte ni d'étoile
 * changée sur place (resyncRarities supprime et recrée) ; toute écriture pose `rev`, toute suppression passe par
 * `dropInv` ; une mutation dure bien moins que MARGE.
 */
import type { Doc, Id } from './_generated/dataModel';
import type { MutationCtx, QueryCtx } from './_generated/server';
import { catalogEntry, LICENCES, SUBTHEMES } from '../src/core/sets/themes';
import { CATALOG_CARDS } from './cardsCatalog';
import { UNIQUE_TITLES } from '../src/core/uniqueTitles';
import { RACE_KEY } from './titleRace';

/** même marge que le suivi par différence du client (src/core/net/invDiff.ts) */
export const INC_MARGIN_MS = 30_000;
/** au-delà de ce nombre de lignes (ou de traces) changées depuis le dernier calcul : relecture complète */
export const INC_CAP = 600;
/** filet : relecture complète au moins une fois par semaine */
export const INC_FULL_EVERY_MS = 7 * 24 * 3600_000;
const INC_V = 1;

export interface RankInc {
  v: number;
  /** signature du catalogue (cartes, thèmes, sous-thèmes) : changée → relecture complète */
  cat: string;
  /** instant du calcul (horloge de la requête) */
  at: number;
  /** instant de la dernière relecture complète */
  full: number;
  /** clés `carte|étoile` des lignes présentes écrites depuis `at − INC_MARGIN_MS` */
  win: string[];
  /** ids des traces de suppression (`invGone`) déjà vues depuis `at − INC_MARGIN_MS` */
  gw: string[];
  uniques: number;
  mythics: number;
  legendaries: number;
  secrets: number;
  /** cartes différentes (hors secrètes) par thème */
  th: Record<string, number>;
  /** cartes différentes (hors secrètes) par sous-thème, dans l'ordre de ALBUMS() */
  sub: number[];
}

/** partie « collection » des statistiques (src/core/cosmetics.ts, statsFrom) */
export interface CollStats {
  uniques: number;
  mythics: number;
  legendaries: number;
  secrets: number;
  fullSubthemes: number;
  worldUniques: number;
  gamingUniques: number;
  popUniques: number;
  sportUniques: number;
}

/** albums comptés : les vrais, puis les anciens petits albums de jeux vidéo (14/12, mêmes règles que `statsFrom`) */
const ALBUMS = () => [...SUBTHEMES, ...LICENCES];

const key = (c: { cardId: string; rarity: string }) => `${c.cardId}|${c.rarity}`;

const fnv = (parts: Iterable<string>): string => {
  let h = 0x811c9dc5;
  let n = 0;
  for (const p of parts) {
    for (let i = 0; i < p.length; i++) h = Math.imul(h ^ p.charCodeAt(i), 0x01000193) >>> 0;
    h = Math.imul(h ^ 0x7c, 0x01000193) >>> 0;
    n++;
  }
  return `${n}-${h.toString(36)}`;
};

// index du catalogue, calculés au premier usage (jamais au chargement du module)
let subIdx: Map<string, number[]> | null = null;
let subSize: number[] | null = null;
let catSig: string | null = null;
function index() {
  if (subIdx && subSize) return { subIdx, subSize };
  const idx = new Map<string, number[]>();
  const size: number[] = [];
  ALBUMS().forEach((st, i) => {
    const ids = new Set(st.cards.map((c) => c.id));
    size.push(ids.size);
    for (const id of ids) {
      const l = idx.get(id);
      if (l) l.push(i);
      else idx.set(id, [i]);
    }
  });
  subIdx = idx;
  subSize = size;
  return { subIdx, subSize };
}
export function incCatalogSig(): string {
  return (catSig ??= fnv([
    `v${INC_V}`,
    ...ALBUMS().map((st) => `${st.id}:${st.cards.map((c) => c.id).join(',')}`),
    ...CATALOG_CARDS.map((c) => `${c.id}:${catalogEntry(c.id)?.themeId ?? ''}`),
  ]));
}

/** compteurs d'UNE carte à partir des étoiles possédées (ajout = +1, retrait = −1) */
function apply(inc: Pick<RankInc, 'uniques' | 'mythics' | 'legendaries' | 'secrets' | 'th' | 'sub'>, cardId: string, rs: Set<string>, sign: 1 | -1) {
  const e = catalogEntry(cardId);
  if (!e || !rs.size) return;
  if ([...rs].some((r) => r !== 'secret')) {
    inc.uniques += sign;
    inc.th[e.themeId] = (inc.th[e.themeId] ?? 0) + sign;
    for (const i of index().subIdx.get(cardId) ?? []) inc.sub[i] = (inc.sub[i] ?? 0) + sign;
  }
  if (rs.has('mythic')) inc.mythics += sign;
  if (rs.has('legendary')) inc.legendaries += sign;
  if (rs.has('secret')) inc.secrets += sign;
}

/** Compteurs complets à partir de la collection entière (`gone` : traces de suppression récentes du joueur). */
export function incFromRows(rows: Array<Pick<Doc<'inventory'>, 'cardId' | 'rarity' | 'rev' | '_creationTime'>>, gone: Array<Pick<Doc<'invGone'>, '_id' | 'rev'>>, now: number): RankInc | null {
  const lo = now - INC_MARGIN_MS;
  // (tableau plein : Convex refuse `undefined` dans un tableau)
  const inc: RankInc = { v: INC_V, cat: incCatalogSig(), at: now, full: now, win: [], gw: [], uniques: 0, mythics: 0, legendaries: 0, secrets: 0, th: {}, sub: new Array<number>(index().subSize.length).fill(0) };
  const byCard = new Map<string, Set<string>>();
  for (const r of rows) {
    let s = byCard.get(r.cardId);
    if (!s) byCard.set(r.cardId, (s = new Set()));
    s.add(r.rarity);
    // (ligne sans `rev` : d'avant le suivi par différence — sa date de création en tient lieu, par prudence)
    if ((r.rev ?? r._creationTime) >= lo) inc.win.push(key(r));
  }
  for (const [cardId, rs] of byCard) apply(inc, cardId, rs, 1);
  inc.gw = gone.filter((g) => g.rev >= lo).map((g) => g._id as string);
  // fenêtre trop chargée (une migration vient de passer) : pas de compteurs, la prochaine fois relira tout
  if (inc.win.length > INC_CAP || inc.gw.length > INC_CAP) return null;
  return inc;
}

/** Statistiques « collection » rendues par les compteurs — mêmes valeurs que `statsFrom` sur la collection. */
export function collStats(inc: RankInc): CollStats {
  const { subSize: size } = index();
  let fullSubthemes = 0;
  for (let i = 0; i < size.length; i++) if (size[i] > 0 && (inc.sub[i] ?? 0) === size[i]) fullSubthemes++;
  return {
    uniques: inc.uniques,
    mythics: inc.mythics,
    legendaries: inc.legendaries,
    secrets: inc.secrets,
    fullSubthemes,
    worldUniques: inc.th.monde ?? 0,
    gamingUniques: inc.th.gaming ?? 0,
    popUniques: inc.th.pop ?? 0,
    sportUniques: inc.th.sport ?? 0,
  };
}

/** les compteurs gardés sont-ils encore utilisables ? */
export function incUsable(prev: unknown, now: number): prev is RankInc {
  const p = prev as RankInc | null | undefined;
  return !!p && p.v === INC_V && p.cat === incCatalogSig() && p.at <= now && now - p.full < INC_FULL_EVERY_MS && Array.isArray(p.win) && Array.isArray(p.gw) && Array.isArray(p.sub);
}

/**
 * Compteurs mis à jour par différence depuis `prev`, ou null si une relecture complète est nécessaire.
 * Lit : les lignes et traces écrites depuis `prev.at − MARGE`, et les autres lignes des cartes apparues / disparues.
 */
export async function incDelta(ctx: QueryCtx | MutationCtx, userId: Id<'users'>, prev: RankInc, now: number): Promise<RankInc | null> {
  const lo = prev.at - INC_MARGIN_MS;
  const born = prev.at - INC_MARGIN_MS / 2;
  const [rows, gone] = await Promise.all([
    ctx.db.query('inventory').withIndex('by_user_rev', (q) => q.eq('userId', userId).gte('rev', lo)).take(INC_CAP + 1),
    ctx.db.query('invGone').withIndex('by_user_rev', (q) => q.eq('userId', userId).gte('rev', lo)).take(INC_CAP + 1),
  ]);
  if (rows.length > INC_CAP || gone.length > INC_CAP) return null;
  const win = new Set(prev.win);
  const gw = new Set(prev.gw);
  /** présence au calcul précédent des clés relues (ligne présente maintenant, ou supprimée depuis) */
  const before = new Map<string, boolean>();
  const present = new Map<string, boolean>();
  for (const r of rows) {
    const k = key(r);
    present.set(k, true);
    if (win.has(k) || r._creationTime < born) before.set(k, true);
    else if (!before.has(k)) before.set(k, false);
  }
  for (const g of gone) {
    const k = key(g);
    if (!present.has(k)) present.set(k, false);
    if (win.has(k)) {
      before.set(k, true);
      continue;
    }
    if (gw.has(g._id as string)) {
      if (!before.has(k)) before.set(k, false);
      continue;
    }
    // suppression faite après le calcul précédent : la ligne était-elle déjà là ?
    if (g.born === undefined) return null; // (trace d'avant le 26/11) : on ne sait pas, relecture complète
    if (g.born < born) before.set(k, true);
    else if (!before.has(k)) before.set(k, false);
  }
  // cartes dont une ligne est apparue ou a disparu : les autres étoiles de la carte (inchangées) comptent aussi
  const moved = new Set<string>();
  for (const [k, b] of before) if (b !== present.get(k)) moved.add(k.slice(0, k.lastIndexOf('|')));
  const inc: RankInc = { ...prev, at: now, th: { ...prev.th }, sub: [...prev.sub], win: [], gw: [] };
  for (const cardId of moved) {
    const cur = await ctx.db.query('inventory').withIndex('by_user_card_rarity', (q) => q.eq('userId', userId).eq('cardId', cardId)).take(16);
    const after = new Set(cur.map((r) => r.rarity as string));
    const was = new Set<string>();
    for (const r of after) if (!before.has(`${cardId}|${r}`)) was.add(r); // ligne inchangée : là avant comme maintenant
    for (const [k, b] of before) if (b && k.slice(0, k.lastIndexOf('|')) === cardId) was.add(k.slice(k.lastIndexOf('|') + 1));
    apply(inc, cardId, was, -1);
    apply(inc, cardId, after, 1);
  }
  const lo2 = now - INC_MARGIN_MS;
  inc.win = rows.filter((r) => (r.rev ?? -Infinity) >= lo2).map(key);
  inc.gw = gone.filter((g) => g.rev >= lo2).map((g) => g._id as string);
  return inc;
}

/** compteurs gardés d'un joueur */
export async function incOf(ctx: QueryCtx | MutationCtx, userId: Id<'users'>): Promise<Doc<'rankInc'> | null> {
  return await ctx.db.query('rankInc').withIndex('by_user', (q) => q.eq('userId', userId)).first();
}

/** enregistre les compteurs (le plus récent gagne : un calcul plus ancien n'écrase pas un plus récent) */
export async function saveInc(ctx: MutationCtx, userId: Id<'users'>, inc: RankInc | null | undefined) {
  if (!inc) return;
  const old = await incOf(ctx, userId);
  if (old && old.at >= inc.at) return;
  if (old) await ctx.db.replace(old._id, { userId, inc, at: inc.at });
  else await ctx.db.insert('rankInc', { userId, inc, at: inc.at });
}

// ───────────────────────────────────────────── (V3, 30/11) course aux titres uniques
/*
 * (retours Hugo) Pour chaque titre unique encore libre, qui en est le plus près parmi TOUS les joueurs (page Succès,
 * onglet « Succès d'albums » : « en tête : X · 87 % »). Lecture : convex/titleRace.ts (`race`, sans catalogue).
 * Ici, dans le module des compteurs (qui charge déjà le catalogue : pas un module de plus qui l'évalue, cf.
 * catalogImports.test.ts).
 *
 * COÛT (forfait Convex serré) : aucune collection relue pour ça. Le cron du classement (profiles.ts, `saveRanks`) et
 * `refreshMyRank` viennent de calculer les compteurs d'un joueur (cartes différentes par sous-thème, `sub`) ; on en
 * tire ses cartes par album de titre et on tient UN document (`titleRace`, clé 'lead', ≈ 8 Ko) avec le meneur de
 * chaque titre. Mise à jour sans rien relire d'autre que ce document : un joueur qui dépasse le meneur prend sa place ;
 * seul le cas « le meneur a PERDU des cartes » (échange, vente) ou « le meneur a quitté le classement » (banni) relit
 * les compteurs de tout le monde (`rankInc` + `rankMeta`, ≈ 45 lignes chacune) — rare.
 *
 * Précision : ces compteurs ne comptent pas une carte possédée SEULEMENT en secrète ; le meneur peut donc avoir une ou
 * deux cartes de plus qu'affiché. Mon propre avancement, lui, est exact (calculé chez moi).
 */

/** où lire les cartes d'un titre dans les compteurs : ses sous-thèmes (index de SUBTHEMES, comme `RankInc.sub`) */
let RACE_SLOTS: Map<string, { subs: number[]; total: number }> | null = null;
function raceSlots() {
  if (RACE_SLOTS) return RACE_SLOTS;
  const { subSize: size } = index();
  const out = new Map<string, { subs: number[]; total: number }>();
  for (const ut of UNIQUE_TITLES) {
    const cut = ut.setId.indexOf(':');
    const [kind, id] = [ut.setId.slice(0, cut), ut.setId.slice(cut + 1)];
    const subs: number[] = [];
    SUBTHEMES.forEach((st, i) => {
      // (15/12) `theme:` = tout le thème (Légende du Gaming, Maître du Monde)
      if ((kind === 'sub' && st.id === id) || (kind === 'grp' && st.group?.id === id) || (kind === 'theme' && st.themeId === id)) subs.push(i);
    });
    const total = subs.reduce((a, i) => a + size[i], 0);
    if (total > 0) out.set(ut.id, { subs, total });
  }
  return (RACE_SLOTS = out);
}

/** cartes de chaque album de titre, tirées des compteurs */
export function raceCounts(inc: RankInc): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [t, s] of raceSlots()) {
    let h = 0;
    for (const i of s.subs) h += inc.sub[i] ?? 0;
    out[t] = Math.max(0, Math.min(h, s.total));
  }
  return out;
}
const raceTotal = (t: string) => raceSlots().get(t)?.total ?? 0;

/** une ligne du document des meneurs (schema.ts, `titleRace`) */
export interface RaceRow {
  t: string;
  u: Id<'users'>;
  n: string;
  h: number;
  of: number;
}

/**
 * Applique les compteurs d'UN joueur au tableau des meneurs (pur). `dirty` : titres où ce joueur menait et a perdu
 * des cartes — un autre est peut-être devant, à recalculer sur tout le monde. Égalité : le meneur en place le reste.
 */
export function raceApply(rows: readonly RaceRow[], p: { u: Id<'users'>; n: string; counts: Record<string, number> }): { rows: RaceRow[]; dirty: string[] } {
  const by = new Map(rows.map((r) => [r.t, r]));
  const dirty: string[] = [];
  for (const [t, h] of Object.entries(p.counts)) {
    const cur = by.get(t);
    const of = raceTotal(t);
    if (cur && cur.u === p.u) {
      if (h < cur.h) dirty.push(t);
      else if (h !== cur.h || cur.n !== p.n || cur.of !== of) by.set(t, { t, u: p.u, n: p.n, h, of });
    } else if (h > 0 && (!cur || h > cur.h)) by.set(t, { t, u: p.u, n: p.n, h, of });
  }
  return { rows: raceOrdered(by), dirty };
}

/** meneur de chaque titre `titles` parmi `players` (pur) ; égalité : `keep` (meneur en place) d'abord, puis le premier */
export function raceLead(players: ReadonlyArray<{ u: Id<'users'>; counts: Record<string, number> }>, titles: Iterable<string>, keep?: ReadonlyMap<string, Id<'users'>>): Map<string, { u: Id<'users'>; h: number }> {
  const out = new Map<string, { u: Id<'users'>; h: number }>();
  for (const t of titles) {
    let best: { u: Id<'users'>; h: number } | null = null;
    for (const p of players) {
      const h = p.counts[t] ?? 0;
      if (h <= 0) continue;
      if (!best || h > best.h || (h === best.h && keep?.get(t) === p.u)) best = { u: p.u, h };
    }
    if (best) out.set(t, best);
  }
  return out;
}

const raceOrdered = (by: Map<string, RaceRow>): RaceRow[] => UNIQUE_TITLES.flatMap((ut) => by.get(ut.id) ?? []);
const raceSame = (a: readonly RaceRow[], b: readonly RaceRow[]) =>
  a.length === b.length && a.every((r, i) => r.t === b[i].t && r.u === b[i].u && r.n === b[i].n && r.h === b[i].h && r.of === b[i].of);

/**
 * Met à jour le document des meneurs avec les compteurs que l'appelant vient de calculer (`players`) ; `gone` :
 * joueurs retirés du classement (bannis, supprimés). À appeler APRÈS l'écriture de leurs lignes (`rankMeta`, `rankInc`).
 * N'écrit que si quelque chose change.
 */
export async function updateRace(ctx: MutationCtx, players: ReadonlyArray<{ userId: Id<'users'>; name: string; inc: RankInc | null | undefined }>, gone: ReadonlyArray<Id<'users'>> = []): Promise<void> {
  const live = players.filter((p): p is { userId: Id<'users'>; name: string; inc: RankInc } => !!p.inc);
  if (!live.length && !gone.length) return;
  const doc = await ctx.db.query('titleRace').withIndex('by_key', (q) => q.eq('key', RACE_KEY)).first();
  const before = doc?.rows ?? [];
  let rows: RaceRow[] = before.filter((r) => raceSlots().has(r.t));
  const dirty = new Set<string>(rows.filter((r) => gone.includes(r.u)).map((r) => r.t));
  // (30/11, retour Hugo : « Sois le premier » partout) PREMIER PASSAGE : le document ne prenait que les joueurs recalculés
  // depuis la mise en ligne. Sans document, tous les titres sont recalculés sur les compteurs déjà tenus de TOUS les
  // joueurs classés (`raceRecompute` : rankInc + rankMeta, ≈ 45 lignes chacune) — une seule fois.
  if (!doc) for (const t of raceSlots().keys()) dirty.add(t);
  const fresh = new Map<string, Record<string, number>>();
  for (const p of live) {
    const counts = raceCounts(p.inc);
    fresh.set(p.userId, counts);
    const r = raceApply(rows, { u: p.userId, n: p.name, counts });
    rows = r.rows;
    for (const t of r.dirty) dirty.add(t);
  }
  if (dirty.size) rows = await raceRecompute(ctx, rows, dirty, fresh, live);
  if (doc && raceSame(before, rows)) return;
  if (doc) await ctx.db.patch(doc._id, { rows, at: Date.now() });
  else if (rows.length) await ctx.db.insert('titleRace', { key: RACE_KEY, rows, at: Date.now() });
}

/** cas rare : les titres `dirty` recalculés sur les compteurs de tous les joueurs encore classés */
async function raceRecompute(ctx: MutationCtx, rows: RaceRow[], dirty: Set<string>, fresh: Map<string, Record<string, number>>, live: ReadonlyArray<{ userId: Id<'users'>; name: string }>): Promise<RaceRow[]> {
  const now = Date.now();
  const ranked = new Set((await ctx.db.query('rankMeta').collect()).map((m) => m.userId as string));
  const players: Array<{ u: Id<'users'>; counts: Record<string, number> }> = [];
  for (const r of await ctx.db.query('rankInc').collect()) {
    if (!ranked.has(r.userId)) continue;
    const counts = fresh.get(r.userId) ?? (incUsable(r.inc, now) ? raceCounts(r.inc) : null);
    if (counts) players.push({ u: r.userId, counts });
  }
  for (const [u, counts] of fresh) if (ranked.has(u) && !players.some((p) => p.u === u)) players.push({ u: u as Id<'users'>, counts });
  const by = new Map(rows.map((r) => [r.t, r]));
  const lead = raceLead(players, dirty, new Map(rows.map((r) => [r.t, r.u])));
  const names = new Map<string, string>([...rows.map((r) => [r.u as string, r.n] as const), ...live.map((p) => [p.userId as string, p.name] as const)]);
  for (const t of dirty) {
    const b = lead.get(t);
    if (!b) {
      by.delete(t);
      continue;
    }
    let n = names.get(b.u);
    if (n === undefined) {
      n = (await ctx.db.get(b.u))?.displayName ?? '';
      names.set(b.u, n);
    }
    by.set(t, { t, u: b.u, n, h: b.h, of: raceTotal(t) });
  }
  return raceOrdered(by);
}
