import type { RarityId } from '../core/rarity';
import type { PackRequest } from '../core/packRoll';
import { PACK_CAP, applyRegen, type RegenState } from '../core/packRegen';
import type { MissionsState } from '../core/missions';
import type { StreakState } from '../core/streak';
import type { CosmeticChoice, OpeningId, PlayerStats } from '../core/cosmetics';
import type { SeasonBoard } from '../core/seasons';
import type { SeasonRecap } from '../core/seasonRecap';
import type { EcoBackend } from './eco';
import type { ChatApi } from '../core/chat';
import { EVENT_CAP, eventRegen, type EventStore, type PackEvent } from '../core/events';
import { ONLINE_MS } from '../core/online';

/** Une ligne de collection : (carte, rareté) → nombre d'exemplaires. */
export interface PlayerCard {
  cardId: string;
  rarity: RarityId;
  count: number;
  bestMintNumber: number;
  /** date d'obtention du premier exemplaire (absent : ancienne sauvegarde) */
  firstPulledAt?: number;
}

/** Classeur perso : cartes dans l'ordre choisi, couverture, épinglé sur le profil. */
export interface Binder {
  id: string;
  name: string;
  cards: Array<{ cardId: string; rarity: RarityId }>;
  coverCardId?: string;
  pinned: boolean;
  createdAt: number;
}

export interface PackCard {
  cardId: string;
  cardName: string;
  rarity: RarityId;
  mintNumber: number;
  isNew: boolean;
  themeId?: string;
}

export interface SealedPack {
  id: string;
  packKind: 'theme' | 'bebou';
  themeId?: string;
  maxRarity: RarityId;
  cards: PackCard[];
  /** (08/11) god pack : 1 sur 1 000, que des 4★+ dont une 5★ et une 6★ — l'ouverture a son animation */
  god?: boolean;
  /** (11/11) booster du moment (src/core/events.ts) : l'événement et son nom au tirage */
  eventId?: string;
  eventName?: string;
}

export interface Friend {
  id: string;
  name: string;
  avatarUrl?: string;
  /** (14/11) cadre, titre, écriture du titre, couleur : ce que les listes montrent de son profil */
  cos?: { frame?: string; title?: string; titleStyle?: string; accent?: string };
  online: boolean;
  status?: string;
  packsOpened: number;
  /** ami robot du mode démo */
  bot?: boolean;
}

/**
 * AMIS (retours live 02, lot A2) : vrai lien d'amitié, à part de `friends` (= TOUS les joueurs, pour les échanges).
 * `id` = id de la demande / du lien (accepter, refuser, annuler, retirer) ; `userId` = le joueur.
 */
export interface FriendRequest {
  id: string;
  userId: string;
  name: string;
  avatarUrl?: string;
  createdAt: number;
}
export interface FriendLink {
  id: string;
  userId: string;
  name: string;
  avatarUrl?: string;
  /** amis depuis le… */
  since: number;
  /** dernier battement de cœur : « en ligne » si < ONLINE_MS (voir `isOnline`) */
  lastSeenAt: number;
  status?: string;
  packsOpened: number;
  lastActivity?: { kind: string; message: string; createdAt: number; msgKey?: string; msgParams?: MsgParams } | null;
  bot?: boolean;
}
export interface Social {
  /** premières données reçues (en ligne : abonnement Convex) */
  ready: boolean;
  friends: FriendLink[];
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
}
/** même fenêtre que le serveur (convex/users.ts) */
// (V3, piste 10) le serveur n'écrit « vu à » qu'au plus toutes les 10 min : fenêtre de 12 min (src/core/online.ts)
export { ONLINE_MS };
export const isOnline = (f: { lastSeenAt: number }, now = Date.now()) => now - f.lastSeenAt < ONLINE_MS;
/** Où j'en suis avec ce joueur : ami, demande envoyée / reçue, rien. */
export function friendState(s: Social, userId: string): { kind: 'friend'; link: FriendLink } | { kind: 'out' | 'in'; req: FriendRequest } | { kind: 'none' } {
  const link = s.friends.find((f) => f.userId === userId);
  if (link) return { kind: 'friend', link };
  const o = s.outgoing.find((r) => r.userId === userId);
  if (o) return { kind: 'out', req: o };
  const i = s.incoming.find((r) => r.userId === userId);
  if (i) return { kind: 'in', req: i };
  return { kind: 'none' };
}

export interface FeedItem {
  id: string;
  kind: string;
  message: string;
  /** (version anglaise, lot 4) code + paramètres du message (src/core/msgs.ts) */
  msgKey?: string;
  msgParams?: MsgParams;
  rarity?: RarityId;
  createdAt: number;
}

/** Un « gros tirage » (Légendaire, Mythique, Secrète) affiché en direct sur la page d'accueil. */
export interface BigPull {
  id: string;
  userId: string;
  userName: string;
  avatarUrl?: string;
  cardId: string;
  cardName: string;
  rarity: RarityId;
  mintNumber?: number;
  createdAt: number;
  /** tiré par moi */
  mine?: boolean;
  /** (16/12) gagnée en Battle : marque « BATTLE » */
  via?: 'battle';
}

/** Raretés qui comptent comme « gros tirage » (5★ et plus). */
export const BIG_PULL_RARITIES: RarityId[] = ['legendary', 'mythic', 'secret'];

export interface TradeItem {
  cardId: string;
  rarity: RarityId;
  count: number;
}

/** (v1.0.9) « Chercher un propriétaire » : un joueur qui possède la carte */
export interface CardOwner {
  id: string;
  name: string;
  avatarUrl?: string;
  online: boolean;
  rarity: RarityId;
  count: number;
  /** exemplaires pas engagés dans un échange en attente ou une annonce */
  free: number;
}

export interface TradeView {
  id: string;
  fromId: string;
  toId: string;
  fromName: string;
  toName: string;
  offered: TradeItem[];
  requested: TradeItem[];
  note?: string;
  createdAt: number;
  /** contre-proposition d'un échange précédent */
  counterOf?: string;
  /** (refonte 11/11) demande en un toucher : 1 contre 1, même étoile — « Choisir autre chose » possible */
  quick?: boolean;
}

/** Échange terminé (historique). */
export interface TradeHistoryItem extends TradeView {
  status: 'accepted' | 'declined' | 'cancelled' | 'countered';
  /** (14/12) fermée par le temps (7 jours sans réponse), pas par le joueur */
  expired?: boolean;
  resolvedAt: number;
}

/**
 * Cartes engagées dans mes propositions en attente (cardId:rarity → exemplaires) : ni brûlables en contrat, ni
 * reproposables ailleurs tant que l'autre n'a pas répondu.
 */
export function lockedCards(s: GameState): Map<string, number> {
  const out = new Map<string, number>();
  const lock = (it: TradeItem) => out.set(cardKey(it), (out.get(cardKey(it)) ?? 0) + it.count);
  for (const t of s.trades.outgoing) t.offered.forEach(lock);
  // TABLEAU D'OFFRES (retours live 02, lot T) : cartes de mes annonces ouvertes et de mes offres en cours
  const now = Date.now();
  for (const l of s.board.mine) if (listingLive(l, now)) l.items.forEach(lock);
  for (const o of s.board.offers) if ((o.status === 'pending' || o.status === 'countered') && o.listing && listingLive(o.listing, now)) o.offered.forEach(lock);
  return out;
}

// ─────────────────────────────── MARCHÉ (retours Hugo 10/11 — convex/market.ts, src/core/market.ts)
/** (v2.1.41) « Forge → vente » : mes ventes ouvertes, et pour chaque carte voulue les joueurs qui la veulent */
export interface MarketWanted {
  open: number;
  cards: Array<{ cardId: string; ids: string[] }>;
}
export interface MarketItem {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerAvatar?: string;
  cardId: string;
  rarity: RarityId;
  mintNumber: number;
  price: number;
  status: 'open' | 'sold' | 'cancelled';
  createdAt: number;
  resolvedAt?: number;
  buyerId?: string;
  /** (V3) type d'annonce : absent = prix fixe ; `auction` = enchère (module des enchères, views/market.ts `setMarketPlugin`) */
  kind?: 'fixed' | 'auction';
}
/** (V3, C bis) une alerte « une carte que tu veux est en vente » (convex/market.ts `alerts`) */
export interface WishSale {
  at: number;
  cardId: string;
  sellerId: string;
}
export interface MarketBoard {
  open: MarketItem[];
  /** mes ventes / achats des 7 derniers jours */
  sold: MarketItem[];
  bought: MarketItem[];
}
export const EMPTY_MARKET: MarketBoard = { open: [], sold: [], bought: [] };
/** (17/11, Hugo) une vente ou un achat terminé (historique du Marché) */
export interface MarketHistoryItem extends MarketItem {
  buyerName: string;
}

// ─────────────────────────────── ENCHÈRES (V3 — convex/auctions.ts, src/core/auctions.ts)
export interface AuctionItem {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerAvatar?: string;
  cardId: string;
  rarity: RarityId;
  mintNumber: number;
  startPrice: number;
  /** offre en tête (absente : aucune offre) */
  bid?: number;
  bids: number;
  bidderName?: string;
  /** je suis en tête (ou : j'ai gagné) */
  lead: boolean;
  status: 'open' | 'sold' | 'unsold' | 'cancelled';
  createdAt: number;
  /** fin réelle (prolongée par une offre des 5 dernières minutes) */
  endsAt: number;
  extended?: boolean;
  resolvedAt?: number;
}
export interface AuctionBoard {
  open: AuctionItem[];
  /** mes résultats des 7 derniers jours (vendues, sans offre, gagnées) */
  recent: AuctionItem[];
}
export const EMPTY_AUCTIONS: AuctionBoard = { open: [], recent: [] };
// ─────────────────────────────── fin ENCHÈRES

// ─────────────────────────────── TABLEAU D'OFFRES (retours live 02, lot T — convex/listings.ts)

/** Offre faite sur une annonce : les cartes de l'offrant contre celles de l'annonce (ou une contre-offre de l'auteur). */
export interface ListingOfferView {
  id: string;
  listingId: string;
  fromId: string;
  fromName: string;
  offered: TradeItem[];
  note?: string;
  status: 'pending' | 'countered' | 'accepted' | 'declined' | 'withdrawn' | 'closed';
  /** contre-offre de l'auteur : `give` = ce qu'il donne (de l'annonce), `want` = ce qu'il demande à l'offrant */
  counter?: { give: TradeItem[]; want: TradeItem[]; note?: string; at: number };
  createdAt: number;
  resolvedAt?: number;
}
/** Annonce : cartes proposées (verrouillées tant qu'elle est ouverte), cartes recherchées (indicatives), petit mot. */
export interface ListingView {
  id: string;
  userId: string;
  userName: string;
  avatarUrl?: string;
  items: TradeItem[];
  wanted: Array<{ cardId: string; rarity: RarityId }>;
  note?: string;
  status: 'open' | 'closed' | 'cancelled' | 'expired';
  createdAt: number;
  expiresAt: number;
  resolvedAt?: number;
  /** offres en cours (tableau) */
  offerCount: number;
  /** mes annonces : les offres reçues (en cours ; l'offre acceptée si close) */
  offers?: ListingOfferView[];
  /** tableau : mon offre en cours sur cette annonce */
  myOffer?: ListingOfferView | null;
}
/** Mes annonces (ouvertes + terminées depuis < 48 h) et mes offres (en cours + terminées depuis < 48 h). */
export interface BoardState {
  mine: ListingView[];
  offers: Array<ListingOfferView & { listing: ListingView | null }>;
}
export const BOARD_HOURS = [24, 48] as const;
/** mêmes plafonds que le serveur (convex/listings.ts) */
export const BOARD_MAX_OPEN = 5;
export const BOARD_MAX_ITEMS = 12;
export const listingLive = (l: Pick<ListingView, 'status' | 'expiresAt'>, now = Date.now()) => l.status === 'open' && l.expiresAt > now;
/** À traiter sur le tableau (pastille) : offres reçues sur mes annonces ouvertes + contre-offres reçues sur mes offres. */
export function boardAttention(s: GameState): number {
  const now = Date.now();
  let n = 0;
  for (const l of s.board.mine) if (listingLive(l, now)) n += (l.offers ?? []).filter((o) => o.status === 'pending').length;
  for (const o of s.board.offers) if (o.status === 'countered' && o.listing && listingLive(o.listing, now)) n++;
  return n;
}

export interface Me {
  id: string;
  name: string;
  avatarUrl?: string;
  /** boosters disponibles (au moment de la dernière mise à jour ; `liveRegen()` pour l'instant présent) */
  packBalance: number;
  /** réserve stockée et départ du minuteur de recharge (1 booster / 5 min, 15 max) */
  packStored: number;
  packRegenAt: number;
  /** (20/11) réserve maximale : 15, ou 20 pour un abonné (src/core/abo.ts) ; absent = 15 */
  packCap?: number;
  /** (ouverture 07/11) recharge ×2 jusqu'à cet instant */
  boostUntil?: number;
  /** (V3, packs événement) réserve du booster d'événement enregistrée (`liveEventRegen()` pour l'instant présent) */
  ev?: EventStore;
  /** (V3) réserve maximale d'événement : 3, ou 5 pour un abonné ; absent = 3 */
  evCap?: number;
  /** places de vente au marché (30 ; 50 abonné / admin) */
  marketCap?: number;
  totalPacksOpened: number;
  /** pity 6★ : boosters d'affilée sans Mythique (src/core/pity.ts) */
  pityCount: number;
  /** série de connexion (src/core/streak.ts) — telle qu'enregistrée côté serveur */
  streak?: StreakState;
  /** (ouverture 07/11) équipe (admin / modérateur) : passe le compte à rebours */
  staff?: boolean;
  /** (ouverture 07/11) visite guidée automatique déjà jouée (une fois par compte) */
  guideSeen?: boolean;
  /** (13/11) tour des nouveautés V2 déjà joué (une fois par compte) */
  v2TourSeen?: boolean;
  /** (30/11) tour des nouveautés V3 déjà joué (une fois par compte) ; absent = inconnu (serveur d'avant), on ne force rien */
  v3TourSeen?: boolean;
  /** (15/11) déjà amené d'office à « Personnaliser mon profil » (une fois par compte) ; absent = inconnu, on ne force rien */
  atelierSeen?: boolean;
  /** (13/11) testeur du lien V2 (pas l'équipe) : passe l'écran « Réservé à l'équipe » */
  tester?: boolean;
  /** (V2, bulles) dernier événement Jeux (défi reçu, partie jouée, tirage où j'avais misé) — game/navDots.ts */
  gamesNoticeAt?: number;
  /** (V2, bulles) dernier événement de parrainage (filleul inscrit, parrainage payé) */
  referralNoticeAt?: number;
  /** (11/11) animation d'ouverture choisie (src/core/cosmetics.ts, OPENINGS) ; absente : la déchirure */
  openingStyle?: OpeningId;
}

/** Réserve de boosters à l'instant présent (le compte à rebours de l'en-tête l'appelle chaque seconde). */
export const liveRegen = (u: Me, now = Date.now()): RegenState => applyRegen(u.packStored, u.packRegenAt, now, u.boostUntil, u.packCap);
/** Réserve maximale du joueur (15 ; 20 pour un abonné). */
export const packCapOfMe = (u: Me | null | undefined): number => u?.packCap ?? PACK_CAP;
/** (V3, packs événement) réserve du booster de l'événement `e` à l'instant présent (1 / h, 3 max ou 5 pour un abonné) */
export const liveEventRegen = (u: Me, e: Pick<PackEvent, 'id' | 'startAt' | 'endAt'>, now = Date.now()): RegenState => eventRegen(u.ev, e, now, u.evCap ?? EVENT_CAP);
/** Réserve à l'instant présent pour un booster : celle de l'événement pour le booster d'un événement, sinon la normale. */
export const liveReserve = (u: Me, e: Pick<PackEvent, 'id' | 'startAt' | 'endAt'> | null | undefined, now = Date.now()): RegenState => (e ? liveEventRegen(u, e, now) : liveRegen(u, now));

export interface GameState {
  /** `online` : serveur Convex + Discord · `demo` : tout dans ce navigateur, amis robots */
  mode: 'online' | 'demo';
  /** premières données reçues */
  ready: boolean;
  user: Me | null;
  /** (ouverture 07/11, convex/launch.ts) heure d'ouverture (compte à rebours) — absent en démo */
  launch?: { launchAt: number | null; resetAt: number | null; clubCode: boolean } | null;
  authError: string | null;
  collection: PlayerCard[];
  friends: Friend[];
  feed: FeedItem[];
  /** gros tirages de tout le monde, du plus récent au plus ancien */
  bigPulls: BigPull[];
  sealed: SealedPack | null;
  trades: { incoming: TradeView[]; outgoing: TradeView[] };
  /** missions du jour (null : pas connecté) ; `resetAt` = prochain tirage */
  missions: (MissionsState & { resetAt: number }) | null;
  /** « envies » : ids de cartes marquées (ordre d'ajout) */
  wishlist: string[];
  /** (v2.1) familles voulues : `s:<sous-thème>` / `g:<groupe>` (src/core/wishFams.ts) */
  wishFams: string[];
  /** (refonte des échanges 11/11) cartes protégées : leurs doublons ne sont jamais proposés (src/core/deals.ts) */
  tradeProtected: string[];
  /** classeurs perso (épinglé en premier) */
  binders: Binder[];
  /** pochettes de sous-thème épinglées (vue Albums) : sous-thème → carte */
  covers: Record<string, string>;
  /** AMIS (lot A2) : amis acceptés, demandes reçues / envoyées */
  social: Social;
  /** TABLEAU D'OFFRES (lot T) : mes annonces et mes offres */
  board: BoardState;
}

/** Profil public (vitrine, devise, cosmétiques, statistiques enrichies). */
export interface Profile {
  id: string;
  name: string;
  avatarUrl?: string;
  /** photo / bannière importées par le joueur (GIF animé ou image ; URL ou data URL en démo) — prioritaires sur l'avatar Discord et la bannière cosmétique */
  avatarMedia?: string;
  bannerMedia?: string;
  bio?: string;
  /** (05/12) l'album qu'il cherche (« Je cherche ») */
  seekSub?: string;
  /** cartes choisies pour la vitrine (vide = les meilleures, automatiquement) */
  showcase: Array<{ cardId: string; rarity: RarityId }>;
  packsOpened: number;
  joinedAt?: number;
  /** classeur épinglé (visible des potes) — le premier de `pinnedBinders`, gardé pour un serveur pas encore à jour */
  pinnedBinder?: { id: string; name: string; cards: Array<{ cardId: string; rarity: RarityId }>; coverCardId?: string } | null;
  /** classeurs épinglés, 3 au plus (sondage 11/11) */
  pinnedBinders?: Array<{ id: string; name: string; cards: Array<{ cardId: string; rarity: RarityId }>; coverCardId?: string }>;
  /** bannière, cadre, titre, badges (déjà filtrés : seulement du débloqué) */
  cosmetics?: CosmeticChoice;
  stats?: PlayerStats;
  /** jour de la série dans le cycle (1..7) */
  streakDay?: number;
  bestDrop?: { cardId: string; rarity: RarityId; mintNumber: number } | null;
  themes?: Array<{ id: string; have: number; total: number }>;
  /** succès atteints / total */
  achievements?: { done: number; total: number };
}

/** Ligne du classement entre nous. */
export interface LeaderRow {
  id: string;
  name: string;
  avatarUrl?: string;
  cosmetics: CosmeticChoice;
  uniques: number;
  total: number;
  pct: number;
  mythics: number;
  secrets: number;
  packsOpened: number;
  tradesDone: number;
  streak: number;
  /** succès atteints */
  achievements?: number;
  /** (01/12) albums à 100 %, batailles gagnées + pots de roulette, pièces gagnées depuis le début (absents : ligne d'avant) */
  albums?: number;
  wins?: number;
  earned?: number;
  /** (05/12) cartes différentes par thème (gaming, pop, sport, monde) — classement « Par thème » */
  th?: Record<string, number>;
  /** (18/12) chance : 6★ / 5★ tirées contre promises depuis la v3.0.37 (src/core/luck.ts) — absente : pas encore comptée */
  luck?: import('../core/luck').Luck;
}

/** Entrée du fil d'activité d'un joueur. */
export interface ActivityItem {
  id: string;
  kind: string;
  message: string;
  msgKey?: string;
  msgParams?: MsgParams;
  cardId?: string;
  cardName?: string;
  rarity?: RarityId;
  mintNumber?: number;
  createdAt: number;
}

/** Parrainage : mon code, les clics sur mon lien, mes filleuls (boosters ouverts sur 10, parrain payé ?). */
export interface ReferralInfo {
  code: string;
  clicks: number;
  referrals: Array<{ userId: string; name: string; avatarUrl?: string; packsOpened: number; paid: boolean; at: number }>;
  /** mon parrain (nom affiché), si j'en ai un */
  myReferrer?: string;
  /** compte encore assez neuf pour déclarer un parrain (lien ou pseudo collé dans l'onglet Amis) */
  canClaim?: boolean;
}

export interface PushStatus {
  configured: boolean;
  devices: number;
  thisDevice: boolean;
  prefs: string[];
}
export interface PushApi {
  status(endpoint?: string): Promise<PushStatus>;
  publicKey(): Promise<string | null>;
  subscribe(sub: { endpoint: string; keys: { p256dh: string; auth: string } }): Promise<void>;
  unsubscribe(endpoint: string): Promise<void>;
  setPrefs(prefs: string[]): Promise<void>;
  test(): Promise<{ devices: number }>;
}

export interface GameBackend {
  readonly state: GameState;
  /** pièces, sources de pièces et espace Jeux (eco.ts) */
  readonly eco: EcoBackend;
  onChange(fn: (s: GameState) => void): () => void;
  login(): void;
  /** (ouverture 07/11) la visite guidée a démarré : ne plus la proposer (absent en démo) */
  markGuideSeen?(): Promise<void>;
  /** (13/11) le tour des nouveautés V2 a démarré : ne plus le proposer (absent en démo) */
  markV2TourSeen?(): Promise<void>;
  /** (30/11) le tour des nouveautés V3 a démarré : ne plus le proposer (absent en démo) */
  markV3TourSeen?(): Promise<void>;
  /** (15/11) le joueur vient d'être amené à « Personnaliser mon profil » : ne plus le refaire (absent en démo) */
  markAtelierSeen?(): Promise<void>;
  logout(): Promise<void>;
  /** Tire (ou rend, s'il y en a un non ouvert) un booster scellé. */
  preparePack(req: PackRequest): Promise<SealedPack>;
  /**
   * (11/11) BOOSTER DU MOMENT : l'événement en cours (0 ou 1 en pratique ; vide quand il n'y en a pas). En ligne :
   * abonnement léger à `events:current` ; démo : un événement d'exemple (src/core/events.ts, demoEvent).
   */
  watchEvents?(cb: (events: PackEvent[]) => void): () => void;
  /** (V3, packs événement) acheter un booster de l'événement en cours (EVENT_PACK_PRICE pièces) : il rejoint sa réserve */
  buyEventPack?(eventId: string): Promise<void>;
  /** ouverture en série : `count` boosters scellés d'un coup (les déjà scellés d'abord ; moins si la réserve manque) */
  preparePacks(req: PackRequest, count: number): Promise<SealedPack[]>;
  /** « Tout passer » : crédite plusieurs boosters montrés en un seul appel ; renvoie les ids crédités */
  revealPacks(ids: string[]): Promise<string[]>;
  /** Fin de l'ouverture : crédite la collection, annonce les belles cartes. */
  revealPack(id: string): Promise<void>;
  friendCollection(friendId: string): Promise<PlayerCard[]>;
  /** (v1.0.9) qui possède cette carte (hors moi) — doublons et exemplaires libres d'abord */
  cardOwners(cardId: string): Promise<CardOwner[]>;
  proposeTrade(toId: string, offered: TradeItem[], requested: TradeItem[], note?: string): Promise<void>;
  respondTrade(id: string, accept: boolean): Promise<void>;
  cancelTrade(id: string): Promise<void>;
  /** Contre-proposition : modifie un échange reçu (ce que je donne / ce que je demande) et le renvoie. */
  counterTrade(id: string, offered: TradeItem[], requested: TradeItem[], note?: string): Promise<void>;
  /** Échanges terminés, les plus récents d'abord. */
  tradeHistory(): Promise<TradeHistoryItem[]>;
  /** (17/11, Hugo) mes ventes et mes achats terminés, les plus récents d'abord (onglet « Historique » du Marché) */
  marketHistory(): Promise<MarketHistoryItem[]>;
  /** Envies d'un ami (ids de cartes). */
  friendWishlist(friendId: string): Promise<string[]>;
  /** (14/12) toutes ses envies : cartes de sa liste ET albums / familles voulus (core/wishFams.ts) */
  friendWishes(friendId: string): Promise<{ cards: string[]; fams: string[] }>;
  // ── REFONTE DES ÉCHANGES (11/11, convex/deals.ts, règles src/core/deals.ts)
  /** sous une carte : qui l'a, qui la vend et à quel prix, qui la veut */
  cardPanel(cardId: string): Promise<CardPanel>;
  /** recoupement à la demande : échanges prêts + « ils cherchent tes doublons » */
  forYou(): Promise<ForYou>;
  /** « Demander » en un toucher (1 contre 1, même étoile) : le côté absent est choisi par le serveur */
  quickTrade(toId: string, get?: DealCard, give?: DealCard): Promise<{ get: DealCard; give: DealCard; /** (v2.1.38) ce que je donne est dans ses envies */ theyWant?: boolean; /** ce que je reçois est dans les miennes */ iWant?: boolean }>;
  /** « Demander » : les doublons que je peux donner à ce joueur contre `get` (ses envies d'abord) */
  giveOptions(toId: string, get: DealCard): Promise<GiveOption[]>;
  /** « Proposer » : les doublons de ce joueur que je peux recevoir contre `give` (mes envies d'abord) */
  getOptions(toId: string, give: DealCard): Promise<DealCard[]>;
  /** le demandeur change sa contrepartie tant que l'autre n'a pas répondu */
  swapTradeGive(tradeId: string, cardId: string): Promise<void>;
  /** « Choisir autre chose » : les doublons proposables du demandeur, même étoile */
  tradePickOptions(tradeId: string): Promise<PickOption[]>;
  /** le destinataire choisit une autre carte et l'échange est conclu */
  acceptTradePick(tradeId: string, cardId: string): Promise<{ changed: boolean }>;
  /** protéger (jamais proposée) / proposer de nouveau une carte */
  setTradeProtect(cardId: string, on: boolean): Promise<void>;
  claimMission(id: string): Promise<number>;
  claimMissionBonus(): Promise<number>;
  rerollMission(id: string): Promise<void>;
  /** profil d'un joueur (moi : state.user.id) */
  profile(userId: string): Promise<Profile | null>;
  /** Profil d'un autre joueur ET sa collection, en une seule lecture. */
  friendProfile(userId: string): Promise<{ profile: Profile | null; cards: PlayerCard[] }>;
  setShowcase(cards: Array<{ cardId: string; rarity: RarityId }>): Promise<void>;
  setBio(bio: string): Promise<void>;
  /** Cosmétiques du profil (seulement du débloqué : le serveur filtre) ; renvoie le choix retenu. */
  setCosmetics(choice: CosmeticChoice): Promise<CosmeticChoice>;
  /** (11/11) animation d'ouverture des boosters (refusée si pas débloquée : Error au message clair) */
  setOpening(style: OpeningId): Promise<void>;
  /** Photo de profil / bannière importées (GIF ≤ 2 Mo ; démo ≤ 700 Ko) ; `null` = retirer. Renvoie l'adresse à afficher. Refus : Error au message clair. */
  setProfileMedia(kind: 'avatar' | 'banner', file: Blob | null): Promise<string | undefined>;
  /** Suggestions (onglet) : envoyer (capture / image facultative), les miennes, la file admin, changer un statut. */
  submitSuggestion(o: SuggestionInput, file: Blob | null): Promise<void>;
  /** notifications push (V2, en ligne seulement) : absent en démo */
  push?: PushApi;
  /** chat (V2, 10/11) : le Club et les privés (src/game/chat.ts) */
  chat?: ChatApi;
  mySuggestions(): Promise<SuggestionView[]>;
  adminSuggestions(status?: SuggestionStatus): Promise<{ items: SuggestionView[]; counts: Record<SuggestionStatus, number> }>;
  setSuggestionStatus(id: string, status: SuggestionStatus, adminNote?: string): Promise<void>;
  /** Sondage « prochaines mises à jour » (v1.0.10) : déjà répondu ?, répondre, résultats (modérateurs). */
  surveyAnswered(surveyId: string): Promise<boolean>;
  submitSurvey(surveyId: string, answer: SurveyAnswer): Promise<void>;
  surveyResults(surveyId: string): Promise<SurveyResults>;
  /** Classement entre nous. `onFresh` : rappelé si ma ligne vient d'être recalculée (le premier retour n'attend pas). */
  leaderboard(onFresh?: (rows: LeaderRow[]) => void): Promise<LeaderRow[]>;
  /** (11/11) saisons mensuelles du classement : la saison en cours (points de départ) et les saisons passées */
  seasonBoard(): Promise<SeasonBoard>;
  /** (30/11) récap de la saison 0 (« Wrapped ») : null tant qu'il n'est pas calculé (minuit le 1er décembre) */
  seasonRecap(): Promise<{ data: SeasonRecap; seen: boolean } | null>;
  /** le récap a été montré d'office : plus jamais tout seul (il reste dans le profil) */
  markRecapSeen(): Promise<void>;
  /** Fil d'activité d'un joueur. */
  activity(userId: string): Promise<ActivityItem[]>;
  /** Envies : marque / retire une carte (state.wishlist suit). */
  toggleWish(cardId: string): Promise<void>;
  /** (v2.1) Envies : marque / retire une famille entière (state.wishFams suit). */
  toggleWishFam(key: string): Promise<void>;
  /** Récompense de la série de connexion : (05/12) pièces des jours 1 à 6, boosters du jour 7. */
  claimStreak(): Promise<{ packs: number; coins: number }>;
  /** Pochette d'un sous-thème (vue Albums) : une carte possédée, ou rien = automatique. */
  setSubthemeCover(subthemeId: string, cardId?: string): Promise<void>;
  // classeurs perso
  createBinder(name: string, cards?: Array<{ cardId: string; rarity: RarityId }>): Promise<string>;
  renameBinder(id: string, name: string): Promise<void>;
  deleteBinder(id: string): Promise<void>;
  setBinderCards(id: string, cards: Array<{ cardId: string; rarity: RarityId }>): Promise<void>;
  /** ajoute, ou retire si déjà dedans ; renvoie vrai si ajoutée */
  toggleBinderCard(id: string, card: { cardId: string; rarity: RarityId }): Promise<boolean>;
  setBinderCover(id: string, cardId?: string): Promise<void>;
  pinBinder(id: string, on: boolean): Promise<void>;
  // amis (lot A2) — les échanges restent ouverts à tous
  /** Demande en ami (par id, ou par pseudo exact) ; `accepted` s'il m'avait déjà demandé. */
  requestFriend(to: { userId?: string; name?: string }): Promise<{ status: 'pending' | 'accepted'; name: string }>;
  acceptFriend(id: string): Promise<void>;
  declineFriend(id: string): Promise<void>;
  cancelFriend(id: string): Promise<void>;
  removeFriend(id: string): Promise<void>;
  // parrainage (retours live 02, §10)
  /** mon lien d'invitation (créé à la première demande), clics, filleuls */
  referral(): Promise<ReferralInfo>;
  /** un lien `?ref=` a été ouvert sur cet appareil (compté une fois par appareil) */
  referralClick(code: string): Promise<void>;
  /** je suis arrivé par ce lien (ou je colle le lien / le pseudo de mon parrain) : je deviens filleul, si mon compte est neuf */
  referralClaim(code: string): Promise<{ status: 'ok' | 'already' | 'invalid' | 'self' | 'tooLate'; packs?: number; referrer?: string }>;
  // tableau d'offres (lot T) — ouvert à tous les joueurs
  /** (lot fluidité 5) la page à l'écran affiche la liste du club → suivie en temps réel ; sinon non. Absent en démo. */
  watchMembers?(on: boolean, who?: string): void;
  /** Annonces ouvertes de tout le monde (temps réel) ; renvoie de quoi se désabonner. */
  watchBoard(cb: (listings: ListingView[]) => void): () => void;
  /** MARCHÉ (retours Hugo 10/11) : cartes à prix fixe, en pièces (temps réel) */
  watchMarket(cb: (b: MarketBoard) => void): () => void;
  /** met UNE carte en vente (elle quitte la collection jusqu'à la vente ou au retrait) */
  marketSell(cardId: string, rarity: RarityId, price: number): Promise<void>;
  /** (v2.1.41) au moment de forger : qui veut ces cartes ? (lecture ponctuelle, pas d'abonnement) */
  marketWanted(cards: Array<{ cardId: string; rarity: RarityId }>): Promise<MarketWanted>;
  /** (v2.1.41) met ces exemplaires en vente au prix conseillé ; les joueurs qui les veulent sont prévenus (une fois chacun) */
  marketQuickSell(items: Array<{ cardId: string; rarity: RarityId; count: number }>): Promise<{ listed: number }>;
  marketCancel(id: string): Promise<void>;
  /** (05/12) changer le prix de ma vente sans la retirer */
  marketReprice?(id: string, price: number): Promise<void>;
  /** `price` : le prix affiché (refusé s'il a changé entre-temps) */
  marketBuy(id: string, price: number): Promise<void>;
  /** (v3.0.24) panier du marché en un appel : dans l'ordre, arrêt au premier refus (`err` : sa raison) */
  marketBuyMany(items: Array<{ id: string; price: number }>): Promise<{ got: number; err: string | null }>;
  // ── (V3) ENCHÈRES (convex/auctions.ts) : abonnement seulement quand la pastille « Enchères » est à l'écran
  watchAuctions(cb: (b: AuctionBoard) => void): () => void;
  /** met UNE carte aux enchères (elle quitte la collection jusqu'à la clôture ou au retrait) ; `days` : 1, 2 ou 3 */
  auctionCreate(cardId: string, rarity: RarityId, startPrice: number, days: number): Promise<void>;
  /** offre : les pièces sont prises tout de suite, rendues si quelqu'un surenchérit */
  auctionBid(id: string, amount: number): Promise<void>;
  /** retrait, seulement sans offre */
  auctionCancel(id: string): Promise<void>;
  // ── fin enchères
  /** (V3, C bis) mes alertes « une carte que tu veux est en vente » (pastille du Marché) ; absent en démo */
  watchWishSales?(cb: (l: WishSale[]) => void): () => void;
  createListing(items: TradeItem[], wanted: Array<{ cardId: string; rarity: RarityId }>, note: string | undefined, hours: number): Promise<void>;
  cancelListing(id: string): Promise<void>;
  /** (05/12) prolonger mon annonce de 48 h (moins de 6 h restantes) */
  extendListing?(id: string): Promise<void>;
  /** (05/12) je viens de finir cet album : le serveur revérifie et l'annonce dans le fil (une fois) */
  albumDone?(subId: string): Promise<void>;
  /** (05/12) « Je cherche cet album » sur mon profil (absent = retirer) */
  setSeek?(subId?: string): Promise<void>;
  /** (05/12) album ouvert : qui a en double les cartes qui me manquent (60 au plus) */
  albumDups?(cardIds: string[]): Promise<{ cards: Array<{ cardId: string; rarity: RarityId; owners: Array<{ userId: string; name: string; online: boolean; count: number }> }> }>;
  /** (v3.0.23) récap d'ouverture : qui cherche (et n'a pas) ces cartes tirées — 3 joueurs au plus par carte */
  pullWanters?(cards: Array<{ cardId: string; rarity: RarityId }>): Promise<{ cards: Array<{ cardId: string; rarity: RarityId; userIds: string[] }> }>;
  /** (v3.0.23) « Échanger avec… » : par joueur, combien de ces envies il a en double */
  wishOwners?(cardIds: string[]): Promise<{ users: Array<{ userId: string; n: number }> }>;
  /** Faire (ou refaire : remplace la précédente) une offre sur l'annonce d'un autre. */
  makeOffer(listingId: string, offered: TradeItem[], note?: string): Promise<void>;
  withdrawOffer(id: string): Promise<void>;
  acceptOffer(id: string): Promise<void>;
  declineOffer(id: string): Promise<void>;
  counterOffer(id: string, give: TradeItem[], want: TradeItem[], note?: string): Promise<void>;
  /** L'offrant répond à la contre-offre de l'auteur. */
  respondCounter(id: string, accept: boolean): Promise<void>;
}

import type { SurveyAnswer, SurveyResults } from '../core/survey';
import type { CardPanel, DealCard, ForYou, PickOption, GiveOption } from '../core/deals';
import type { MsgParams } from '../core/msgRefs';

/** Suggestions des joueurs (onglet Suggestions, convex/suggestions.ts) */
export type SuggestionKind = 'bug' | 'design' | 'ajout' | 'autre';
export type SuggestionStatus = 'nouvelle' | 'vue' | 'acceptee' | 'refusee' | 'traitee';
export interface SuggestionInput {
  kind: SuggestionKind;
  text: string;
  cardId?: string;
  imageUrl?: string;
  category?: string;
  page?: string;
  /** (30/11) signalement d'image : fichier que le joueur voyait (réparateur automatique, convex/imageAgent.ts) */
  shown?: string;
}
export interface SuggestionView {
  id: string;
  kind: SuggestionKind;
  text: string;
  cardId?: string;
  imageUrl?: string;
  screenshotUrl?: string;
  category?: string;
  status: SuggestionStatus;
  adminNote?: string;
  page?: string;
  ua?: string;
  author?: string;
  createdAt: number;
  updatedAt: number;
}

export const cardKey = (c: { cardId: string; rarity: string }) => `${c.cardId}:${c.rarity}`;

const SIGS = new WeakMap<readonly PlayerCard[], string>();
/**
 * Empreinte de la collection : les vues ne se redessinent que si elle change (en ligne, le serveur pousse aussi les
 * présences des amis, le fil… : sans ce garde-fou, la grille entière serait refaite à chaque petite mise à jour).
 * Mémorisée par tableau (audit PERF2-08) : les deux backends remplacent `state.collection` quand la collection change,
 * et seulement dans ce cas — elle n'est plus recalculée 4 à 5 fois sur toute la collection à chaque mise à jour.
 */
export function collectionSig(s: GameState): string {
  const hit = SIGS.get(s.collection);
  if (hit !== undefined) return hit;
  let n = 0;
  let h = 0;
  for (const c of s.collection) {
    n += c.count;
    const k = `${c.cardId}:${c.rarity}:${c.count}`;
    for (let i = 0; i < k.length; i++) h = (Math.imul(h, 31) + k.charCodeAt(i)) | 0;
  }
  const sig = `${s.collection.length}/${n}/${h}`;
  SIGS.set(s.collection, sig);
  return sig;
}
