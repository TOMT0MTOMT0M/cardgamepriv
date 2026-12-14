import { t } from '../i18n';
import { ConvexClient } from 'convex/browser';
import type { SurveyAnswer } from '../survey';
import type { FunctionReference } from 'convex/server';
import { api } from '../../../convex/_generated/api';
import type { Doc, Id } from '../../../convex/_generated/dataModel';
import type { RarityId } from '../rarity';
import type { MissionsState } from '../missions';
import type { StreakState } from '../streak';
import { InvMirror, shouldRebase, type InvRow } from './invDiff';
import { ONLINE_MS } from '../online';
import { clearInv, invKeyOf, loadFriendInv, loadInv, saveFriendInv, saveInv, type InvWhy, type KeptInv } from './invStore';

/** réponse de `economy.state` */
export type EcoRaw = NonNullable<(typeof api.economy.state)['_returnType']>;

const LS_SESSION_TOKEN = 'cardlab.session_token';
/** page (hash compris) d'où l'on part se connecter : le serveur écrase le hash au retour de Discord */
const SS_RETURN_HASH = 'bebou.returnHash';
/** pas de première réponse du serveur au bout de… (ou WebSocket coupé depuis…) : « serveur injoignable » */
const SERVER_DOWN_MS = 8000;

/** Codes d'erreur du retour Discord (convex/http.ts) → phrases. */
const AUTH_ERRORS = (): Record<string, string> => ({
  not_in_discord_server: t('auth.notInServer'),
  token_exchange_failed: t('auth.tokenFailed'),
  user_fetch_failed: t('auth.userFailed'),
  guild_check_failed: t('auth.guildFailed'),
  missing_code: t('auth.cancelled'),
});
export const SESSION_EXPIRED = () => t('auth.expired');
/** (ouverture 07/11) la saison de test a été remise à zéro : l'ancien compte n'existe plus */
export const NEW_SEASON = () => t('auth.newSeason');
/** clés du stockage local liées à la progression : vidées après une remise à zéro (les réglages restent) */
const SEASON_KEYS = ['bebou.vues.v1', 'bebou.cosm.seen', 'bebou.roueVue', 'bebou.booster', 'bebou.qty'];
const LS_EPOCH = 'bebou.saison';

export interface MeProfile {
  _id: Id<'users'>;
  discordId: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  packBalance: number;
  totalPacksOpened: number;
  canClaimDaily: boolean;
  nextDailyClaimAt: number;
  /** recharge des boosters (src/core/packRegen.ts) : réserve stockée + départ du minuteur */
  packStored?: number;
  packRegenAt?: number;
  /** (20/11) réserve maximale : 15, ou 20 pour un abonné (src/core/abo.ts) */
  packCap?: number;
  /** (ouverture 07/11) recharge ×2 jusqu'à cet instant */
  boostUntil?: number;
  nextPackAt?: number | null;
  /** pity 6★ (src/core/pity.ts) */
  pityCount?: number;
  /** (V3, packs événement) réserve du booster d'événement enregistrée, et sa réserve maximale (3, 5 pour un abonné) */
  ev?: { id: string; n: number; at: number; ahead?: number };
  evCap?: number;
  marketCap?: number;
  /** envies (ids de cartes) */
  wishlist?: string[];
  wishFams?: string[];
  /** (refonte des échanges 11/11) cartes protégées */
  tradeProtected?: string[];
  /** série de connexion (src/core/streak.ts) */
  streak?: StreakState | null;
  streakClaimable?: boolean;
  /** pochettes de sous-thème épinglées (vue Albums) */
  covers?: Record<string, string>;
  /** (ouverture 07/11) équipe (admin / modérateur) : passe le compte à rebours */
  staff?: boolean;
  /** compte pseudo (sans Discord) */
  pwAccount?: boolean;
  /** (ouverture 07/11) visite guidée automatique déjà jouée */
  guideSeen?: boolean;
  /** (13/11) tour des nouveautés V2 déjà joué ; testeur du lien V2 */
  v2TourSeen?: boolean;
  /** (30/11) tour des nouveautés V3 déjà joué ; absent : serveur d'avant, on ne force rien */
  v3TourSeen?: boolean;
  tester?: boolean;
  /** (15/11) déjà amené d'office à « Personnaliser mon profil » ; absent : serveur d'avant, on ne force rien */
  atelierSeen?: boolean;
  /** (V2, bulles) derniers événements Jeux / parrainage (game/navDots.ts) */
  gamesNoticeAt?: number;
  referralNoticeAt?: number;
  /** (11/11) animation d'ouverture choisie ; absente : la déchirure */
  openingStyle?: string;
  /** (version anglaise) langue du compte ; `langSet` : choisie à la main (reprise sur un nouvel appareil) */
  lang?: 'fr' | 'en';
  langSet?: boolean;
}

/** (ouverture 07/11, convex/launch.ts) heure d'ouverture, dernière remise à zéro, code du club demandé à l'inscription */
export interface LaunchInfo {
  launchAt: number | null;
  resetAt: number | null;
  clubCode: boolean;
}

export interface FriendPresence {
  _id: Id<'users'>;
  displayName: string;
  username: string;
  avatarUrl?: string;
  /** (14/11) cadre, titre, écriture du titre, couleur du profil : version légère des listes (chat, amis) */
  cos?: { frame?: string; title?: string; titleStyle?: string; accent?: string };
  totalPacksOpened: number;
  online: boolean;
  statusText?: string;
  lastSeenAt: number;
  /** âge de la dernière visite à l'horloge du serveur, au moment du calcul (absent : serveur d'avant le 12/11) */
  seenAgo?: number;
}

export interface TradeItem {
  cardId: string;
  rarity: RarityId;
  count: number;
}

export type TradeDoc = Doc<'trades'> & { fromName: string; toName: string };

export interface PackRequestArgs {
  packKind: 'theme' | 'bebou';
  themeId?: string;
  /** (11/11) booster du moment */
  eventId?: Id<'packEvents'>;
}

/** (V3, piste Convex 9) sorte d'un booster (même clé que convex/packs.ts, sortKey) : un booster scellé d'avance par sorte */
function sortOf(p: { packKind?: 'theme' | 'bebou'; themeId?: string; eventId?: string } | undefined): string {
  if (p?.eventId) return `e:${p.eventId}`;
  return (p?.packKind ?? 'bebou') === 'theme' ? `t:${p?.themeId ?? ''}` : 'b';
}

export interface NetState {
  configured: boolean;
  /** vrai dès la première réponse du serveur (profil) */
  connected: boolean;
  /** aucune réponse depuis SERVER_DOWN_MS (démarrage) ou WebSocket coupé depuis autant : bandeau « serveur injoignable » */
  serverDown: boolean;
  authError: string | null;
  user: MeProfile | null;
  friends: FriendPresence[];
  collection: (typeof api.inventory.myCollection)['_returnType'];
  sealedPack: Doc<'packOpens'> | null;
  feed: Doc<'activityFeed'>[];
  /** gros tirages (Légendaire+) ; `null` = requête pas encore déployée sur le serveur → on les tire du fil */
  /** (v2.1.32) lignes réduites aux champs lus (convex/feed.ts, `BigRow`) */
  bigPulls: Array<Pick<Doc<'activityFeed'>, '_id' | 'userId' | 'displayName' | 'avatarUrl' | 'cardId' | 'cardName' | 'rarity' | 'mintNumber' | 'createdAt'>> | null;
  trades: { incoming: TradeDoc[]; outgoing: TradeDoc[] };
  /** missions du jour (+ instant du prochain tirage) */
  missions: (MissionsState & { resetAt: number }) | null;
  /** classeurs perso */
  binders: Doc<'binders'>[];
  /** TABLEAU D'OFFRES (lot T, convex/listings.ts) : mes annonces et mes offres (verrouillage, pastille) */
  board: BoardMine;
  /** AMIS (lot A2, convex/friends.ts) : `null` tant que rien n'est arrivé (ou pas connecté) */
  social: FriendsMine | null;
  /** (ouverture 07/11) compte à rebours : `null` tant que le serveur n'a pas répondu (ou ancienne version du serveur) */
  launch: LaunchInfo | null;
}

/** Réponse de `listings.mine` (tableau d'offres : mes annonces + mes offres). */
export type BoardMine = (typeof api.listings.mine)['_returnType'];

/** Réponse de `friends.mine` (amis acceptés + demandes reçues / envoyées). */
export type FriendsMine = NonNullable<(typeof api.friends.mine)['_returnType']>;
/** Amis sans `lastSeenAt` des amis (change à chaque battement) : seulement en ligne / hors ligne, pour décider d'émettre. */
const socialSig = (s: FriendsMine | null) =>
  !s
    ? ''
    : JSON.stringify([
        s.incoming.map((r) => [r.friendshipId, r.name, r.avatarUrl ?? '']),
        s.outgoing.map((r) => [r.friendshipId, r.name, r.avatarUrl ?? '']),
        s.friends.map((f) => [f.friendshipId, f.name, f.avatarUrl ?? '', f.statusText ?? '', f.packsOpened, Date.now() - f.lastSeenAt < 90_000, f.lastActivity?.createdAt ?? 0]),
      ]);

type Listener = (state: NetState) => void;

/** Profil sans les champs qui changent à chaque battement de cœur sans rien changer à l'écran. */
const userSig = (u: MeProfile | null) => (u ? JSON.stringify({ ...u, nextDailyClaimAt: 0 }) : '');
/** Amis sans `lastSeenAt` (change à chaque battement) ni l'ordre qui en découle. */
/** « en ligne » = vu depuis moins de 12 min (V3, même fenêtre que le serveur : src/core/online.ts) */
const ONLINE_WINDOW_MS = ONLINE_MS;
const friendsSig = (fs: FriendPresence[]) =>
  fs
    .map((f) => JSON.stringify([f._id, f.displayName, f.username, f.avatarUrl ?? '', f.totalPacksOpened, f.online, f.statusText ?? '', f.cos ?? null]))
    .sort()
    .join('|');

/**
 * Singleton reactive WebSocket client for Convex (`convex/browser`).
 * Keeps collection, friend presence, live pull feed, and pre-rolled ("sealed")
 * boosters in local memory so the Three.js WebGPU loop runs with 0ms network wait.
 */
/** nombre d'émissions réellement faites (mesure : `window.__netEmits()` avec ?diag) */
let emitCount = 0;
if (typeof window !== 'undefined') (window as unknown as { __netEmits?: () => number }).__netEmits = () => emitCount;

class GameNetClient {
  private client: ConvexClient | null = null;
  /** démo : adresse du serveur, client créé seulement au premier envoi de diagnostic */
  private lazyUrl: string | null = null;
  private sessionToken: string | null = null;
  private unsubscribers: Array<() => void> = [];
  /** fil d'activité complet (`feed.recent`) : demandé par le HUD du labo ; le jeu lit `feed.bigPulls` (repli : le fil) */
  private feedWanted = false;
  /** abonné au fil dans la série d'abonnements en cours (remise à zéro par setupSubscriptions) */
  private feedOn = false;
  /**
   * (V2 fluidité, lot 5) liste du club (`users.friends`) : la requête la plus souvent relancée (elle relit tous les
   * joueurs à chaque écriture sur n'importe lequel). Suivie en temps réel seulement sur les pages qui l'affichent
   * (`watchMembers`) ; ailleurs, une lecture simple au démarrage suffit.
   */
  private membersWanted = false;
  private membersOn = false;
  /** abonnements coupés parce que l'onglet est caché depuis un moment (repris au retour) */
  private paused = false;
  private pauseTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private listeners = new Set<Listener>();
  /** ce qui compte pour l'affichage dans `user` / `friends` (comparé avant d'émettre) */
  private userSig = '';
  private friendsSig = '';
  private socialSig = '';

  public state: NetState = {
    configured: false,
    connected: false,
    serverDown: false,
    authError: null,
    user: null,
    friends: [],
    collection: [],
    sealedPack: null,
    feed: [],
    bigPulls: null,
    trades: { incoming: [], outgoing: [] },
    missions: null,
    binders: [],
    social: null,
    board: { listings: [], offers: [] },
    launch: null,
  };
  /** remise à zéro vue pendant cette visite : la session disparue s'explique par la nouvelle saison */
  private seasonChanged = false;

  constructor() {
    this.captureHashAuth();
    this.sessionToken = this.loadStoredToken();

    const convexUrl = (import.meta.env.VITE_CONVEX_URL as string | undefined)?.trim();
    if (!convexUrl) {
      return;
    }
    // (audit perf 28/11) démo (`?demo`, backend local) : ce module est chargé quand même (diagnostic) — plus de
    // WebSocket ni d'abonnements pour rien (3 à 5 exécutions serveur par démo lancée, table `presence` lue en entier) ;
    // le client n'est créé qu'au premier envoi de diagnostic (`pushLabFeedback`)
    if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo')) {
      this.lazyUrl = convexUrl;
      return;
    }

    this.state.configured = true;
    this.client = new ConvexClient(convexUrl);
    this.setupSubscriptions();
    this.startHeartbeat();
    this.watchConnection();
    this.watchVisibility();
  }

  private downTimer: number | null = null;
  /**
   * Serveur injoignable ≠ joueur déconnecté : sans première réponse au bout de 8 s, ou si le WebSocket reste coupé
   * 8 s, `serverDown` passe à vrai (bandeau dans le jeu) ; il retombe à la reconnexion.
   */
  private watchConnection() {
    const arm = () => {
      if (this.downTimer !== null || this.state.serverDown) return;
      this.downTimer = window.setTimeout(() => {
        this.downTimer = null;
        this.state.serverDown = true;
        this.emit();
      }, SERVER_DOWN_MS);
    };
    arm(); // on attend la première réponse
    const c = this.client as ConvexClient & { subscribeToConnectionState?: (cb: (s: { isWebSocketConnected: boolean }) => void) => () => void };
    c.subscribeToConnectionState?.((cs) => {
      if (!cs.isWebSocketConnected) arm();
      else if (this.state.connected) this.serverUp();
    });
  }
  private serverUp() {
    if (this.downTimer !== null) clearTimeout(this.downTimer);
    this.downTimer = null;
    if (this.state.serverDown) {
      this.state.serverDown = false;
      this.emit();
    }
  }

  private get convexSiteUrl(): string | null {
    const explicit = (import.meta.env.VITE_CONVEX_SITE_URL as string | undefined)?.trim();
    if (explicit) return explicit.replace(/\/$/, '');
    const cloudUrl = (import.meta.env.VITE_CONVEX_URL as string | undefined)?.trim();
    if (!cloudUrl) return null;
    return cloudUrl.replace(/\.convex\.cloud\/?$/, '.convex.site');
  }

  private loadStoredToken(): string | null {
    try {
      return localStorage.getItem(LS_SESSION_TOKEN);
    } catch {
      return null;
    }
  }

  private saveStoredToken(token: string | null) {
    if (token !== this.sessionToken) {
      this.tokenEpoch++;
      // (E1-08) plus rien de l'économie de l'ancien compte pour un abonné qui arriverait avant la réponse du nouveau
      this.ecoRaw = null;
      this.ecoKnown = false;
    }
    this.sessionToken = token;
    try {
      if (token) localStorage.setItem(LS_SESSION_TOKEN, token);
      else localStorage.removeItem(LS_SESSION_TOKEN);
    } catch {
      /* ignore */
    }
  }

  /**
   * Captures `#auth_token=...` or `#auth_error=...` from Discord OAuth callback redirect
   * and restores the clean hash URL.
   */
  private captureHashAuth() {
    const hash = window.location.hash;
    if (!hash.startsWith('#auth_token=') && !hash.startsWith('#auth_error=')) return;
    // retour sur la page d'où l'on était parti (« #/echanges »…), gardée avant de partir chez Discord
    let back = '';
    try {
      back = sessionStorage.getItem(SS_RETURN_HASH) ?? '';
      sessionStorage.removeItem(SS_RETURN_HASH);
    } catch {
      /* ignore */
    }
    if (!/^#\/[\w/-]*$/.test(back)) back = '';
    if (hash.startsWith('#auth_token=')) {
      const token = decodeURIComponent(hash.slice('#auth_token='.length));
      this.saveStoredToken(token);
    } else {
      const err = decodeURIComponent(hash.slice('#auth_error='.length));
      // code technique → phrase (le code inconnu reste visible entre parenthèses, pour nous aider)
      this.state.authError = AUTH_ERRORS()[err] ?? t('auth.failed', { err: err.slice(0, 60) });
    }
    history.replaceState(null, '', window.location.pathname + window.location.search + back);
  }

  private setupSubscriptions() {
    if (!this.client) return;

    for (const unsub of this.unsubscribers) unsub();
    this.unsubscribers = [];
    this.feedOn = false;
    this.membersOn = false;
    const resuming = this.paused;
    this.paused = false;

    const tokenArg: { sessionToken?: string } = this.sessionToken ? { sessionToken: this.sessionToken } : {};

    // 1. Le joueur, son économie et ses missions — (audit 12/11, E1-08) UNE requête (`session.get`) au lieu de trois
    // abonnements qui lisaient le même document joueur et repartaient tous les trois à chaque écriture dessus.
    // Serveur sans cette requête (pas encore redéployé) : les trois anciennes, comme avant.
    const gen = ++this.subGen;
    const live = () => gen === this.subGen;
    const onMe = (me: (typeof api.users.me)['_returnType']) => {
      const first = !this.state.connected;
      this.state.connected = true;
      this.serverUp();
      // jeton gardé mais le serveur ne le reconnaît plus (session de 30 jours expirée, déconnexion ailleurs) :
      // on l'oublie, on le dit, et on se réabonne sans lui
      let expired = false;
      if (!me && tokenArg.sessionToken && this.sessionToken === tokenArg.sessionToken) {
        expired = true;
        this.saveStoredToken(null);
        this.state.authError = this.seasonChanged ? NEW_SEASON() : SESSION_EXPIRED();
        queueMicrotask(() => this.setupSubscriptions());
      }
      const before = this.userSig;
      this.state.user = me ?? null;
      // (v2.1.31) à qui est cette session : la copie de la collection gardée sur l'appareil la suit d'une session à l'autre
      this.meOf = { token: tokenArg.sessionToken, id: me?._id ?? null };
      for (const w of [...this.meWait]) w();
      this.userSig = userSig(this.state.user);
      // (propre battement de cœur : le document utilisateur change, `nextDailyClaimAt` = maintenant quand la réserve est
      // pleine, mais rien de ce qu'on affiche → état tenu à jour sans réveiller tout le jeu, audit PERF2-08)
      if (first || expired || this.userSig !== before) this.emit();
    };
    // (la requête fusionnée répond dès que l'une des trois parties change : chaque partie n'est publiée que si ELLE a
    // changé, comme quand chacune avait son abonnement — sinon tout le jeu se réveillait pour rien)
    let missionsSig: string | null = null;
    const onMissions = (m: (typeof api.missions.mine)['_returnType'], merged = false) => {
      if (merged) {
        const sig = JSON.stringify(m ?? null);
        if (sig === missionsSig) return;
        missionsSig = sig;
      }
      this.state.missions = (m as NetState['missions']) ?? null;
      this.emit();
    };
    let ecoSig: string | null = null;
    const onEco = (e: EcoRaw | null | undefined, merged = false) => {
      if (merged) {
        const sig = JSON.stringify(e ?? null);
        if (this.ecoKnown && sig === ecoSig) return;
        ecoSig = sig;
      }
      this.ecoRaw = e ?? null;
      this.ecoKnown = true;
      this.ecoCbs.forEach((cb) => cb(this.ecoRaw));
    };
    const hasToken = !!tokenArg.sessionToken;
    const three = () => {
      if (!live() || !this.client) return;
      this.unsubscribers.push(this.client.onUpdate(api.users.me, tokenArg, onMe));
      if (hasToken) this.unsubscribers.push(this.client.onUpdate(api.missions.mine, tokenArg, onMissions));
      this.unsubscribers.push(this.client.onUpdate(api.economy.state, tokenArg, onEco));
    };
    {
      const u = this.client.onUpdate(
        api.session.get,
        tokenArg,
        (x) => {
          if (!live()) return;
          onMe(x?.me ?? null);
          onMissions(x?.missions ?? null, true);
          onEco(x?.eco ?? null, true);
        },
        () => {
          u();
          three();
        },
      );
      this.unsubscribers.push(u);
    }

    // 2. Pre-rolled sealed booster (0ms tear/light-leak ready in RAM) — (V3, piste Convex 9) lus UNE fois (plus
    // d'abonnement : il se relançait deux fois par booster) ; ensuite, chaque mutation des boosters dit ce qui est scellé
    if (hasToken) void this.loadSealed(tokenArg);

    // 2 bis. (ouverture 07/11) compte à rebours + remise à zéro (aussi sans être connecté) ; un serveur qui n'a pas
    // encore cette requête répond par une erreur : on reste sans compte à rebours
    this.unsubscribers.push(
      this.client.onUpdate(
        api.launch.status,
        {},
        (l) => {
          this.state.launch = l ?? null;
          this.newSeason(l?.resetAt ?? null);
          this.emit();
        },
        () => undefined,
      ),
    );

    // 3. Collection du joueur — (V2 fluidité) lue en entier une fois, puis suivie PAR DIFFÉRENCE (inventory.mineSince) :
    // après un booster, ~5 lignes reçues au lieu de toute la collection. Reprise après pause : on repart de la copie.
    this.subscribeInventory(tokenArg, resuming);

    // 4. Liste du club : en temps réel seulement si une page l'affiche, sinon une lecture simple (lot 5)
    if (this.membersWanted) this.subscribeMembers();
    else void this.client.query(api.users.friends, {}).then((f) => !this.membersOn && this.applyMembers(f), () => undefined);

    // 5. Échanges en attente (reçus / envoyés)
    this.unsubscribers.push(
      this.client.onUpdate(api.trades.myTrades, tokenArg, (trades) => {
        this.state.trades = (trades as NetState['trades']) ?? { incoming: [], outgoing: [] };
        this.emit();
      }),
    );

    // 6 bis. Missions du jour : arrivent avec `session.get` (voir 1.)

    // 6 quater. Amis (lot A2) : battement de cœur d'un ami = `lastSeenAt` gardé à jour SANS émettre (la page Amis relit
    // l'état toutes les 30 s) ; on n'émet que si une demande, un ami ou un statut en ligne / hors ligne change
    // (reprise après une pause onglet caché : on garde l'affichage en place, la réponse le rafraîchit)
    if (!resuming) {
      this.state.social = null;
      this.socialSig = '';
    }
    if (this.sessionToken)
      this.unsubscribers.push(
        this.client.onUpdate(
          api.friends.mine,
          tokenArg,
          (s) => {
            this.state.social = s ?? null;
            const sig = socialSig(this.state.social);
            if (sig === this.socialSig && sig) return;
            this.socialSig = sig;
            this.emit();
          },
          () => {
            // (serveur pas encore redéployé : liste vide, rien de cassé)
            this.state.social = { friends: [], incoming: [], outgoing: [] };
            this.emit();
          },
        ),
      );

    // 6 ter. Classeurs perso
    if (this.sessionToken)
      this.unsubscribers.push(
        this.client.onUpdate(api.binders.mine, tokenArg, (b) => {
          this.state.binders = b ?? [];
          this.emit();
        }),
      );

    // 6 quater. Tableau d'offres : mes annonces et mes offres (serveur pas encore redéployé → erreur → rien)
    if (this.sessionToken)
      this.unsubscribers.push(
        this.client.onUpdate(
          api.listings.mine,
          tokenArg,
          (b) => {
            this.state.board = b ?? { listings: [], offers: [] };
            this.emit();
          },
          () => {},
        ),
      );

    // 6. Global real-time pull & trade feed — seulement si on le lit (HUD du labo) ou en repli des gros tirages (perf :
    // le jeu ne lit que `feed.bigPulls` ; avant, les deux requêtes étaient ré-exécutées et renvoyées à chaque tirage)
    if (this.feedWanted) this.subscribeFeed();

    // 7. Gros tirages (page d'accueil). Serveur pas encore redéployé → erreur → repli sur le fil ci-dessus.
    this.unsubscribers.push(
      this.client.onUpdate(
        api.feed.bigPulls,
        { limit: 30 },
        (rows) => {
          this.state.bigPulls = rows ?? [];
          this.emit();
        },
        () => {
          this.state.bigPulls = null;
          this.subscribeFeed();
          this.emit();
        },
      ),
    );
  }

  /** (audit 12/11, E1-13) liste du club telle que reçue, et l'instant local où chaque « en ligne » expire */
  private membersRaw: FriendPresence[] = [];
  private onlineUntil = new Map<string, number>();
  private onlineTimer: number | null = null;

  private applyMembers(friends: NetState['friends'] | null | undefined) {
    // (audit 12/11, E1-13) AVANT : « en ligne » était figé à l'heure de la dernière exécution de la requête côté serveur,
    // et ne retombait que si une écriture la relançait. MAINTENANT : le client le fait retomber lui-même, 6 min après
    // la dernière visite (même fenêtre que le serveur). L'âge vient de l'horloge du serveur (`seenAgo`) : un téléphone
    // mal réglé ne fausse rien.
    this.membersRaw = friends ?? [];
    const t0 = Date.now();
    this.onlineUntil.clear();
    for (const f of this.membersRaw) if (f.online) this.onlineUntil.set(f._id, t0 + Math.max(30_000, ONLINE_WINDOW_MS - (f.seenAgo ?? 0)));
    if (this.onlineTimer === null) this.onlineTimer = window.setInterval(() => this.membersRaw.length && this.refreshOnline(), 30_000);
    this.refreshOnline();
  }

  private refreshOnline() {
    const now = Date.now();
    this.state.friends = this.membersRaw.map((f) => (f.online && now >= (this.onlineUntil.get(f._id) ?? 0) ? { ...f, online: false } : f));
    // battement de cœur d'un ami : seuls `lastSeenAt` et l'ordre bougent → pas d'émission
    // (avant : tout l'état du jeu remappé et les signatures de collection recalculées ~toutes les 2 s à 20 amis)
    const sig = friendsSig(this.state.friends);
    if (sig === this.friendsSig) return;
    this.friendsSig = sig;
    this.emit();
  }

  /** série d'abonnements en cours (un repli demandé par une ancienne série est ignoré) */
  private subGen = 0;
  /** (audit 12/11, E1-08) économie reçue avec `session.get` (ou par `economy.state` en repli) */
  private ecoRaw: EcoRaw | null = null;
  private ecoKnown = false;
  private ecoCbs = new Set<(e: EcoRaw | null) => void>();
  /** Économie du joueur connecté (portefeuille, calendrier, missions de la semaine…), tenue à jour ; rend de quoi se désabonner. */
  public watchEco(cb: (e: EcoRaw | null) => void): () => void {
    this.ecoCbs.add(cb);
    if (this.ecoKnown) cb(this.ecoRaw);
    return () => void this.ecoCbs.delete(cb);
  }

  /** (V2 fluidité) copie locale de la collection, tenue par différence */
  private inv = new InvMirror();
  private invToken: string | undefined = undefined;
  private invUnsub: (() => void) | null = null;
  /** série d'abonnements en cours (une réponse d'une ancienne série est ignorée) */
  private invGen = 0;
  private invSaveT: ReturnType<typeof setTimeout> | undefined = undefined;
  /** date de la dernière lecture complète de la collection (celle de la copie, quand elle vient de l'appareil) */
  private invFullAt = 0;
  /** (v2.1.31) joueur d'une session, d'après `session.get` (null : session inconnue du serveur) */
  private meOf: { token: string | undefined; id: string | null } | null = null;
  private meWait = new Set<() => void>();
  /** joueur de la copie reprise de l'appareil (gardé tant que `session.get` n'a pas répondu) */
  private invUid: string | undefined = undefined;

  /** joueur de cette session dès que `session.get` le dit (undefined au-delà de 4 s) */
  private meFor(token: string | undefined): Promise<string | null | undefined> {
    return new Promise((done) => {
      const known = () => (this.meOf && this.meOf.token === token ? this.meOf : null);
      if (known()) return done(known()!.id);
      const t = setTimeout(() => (this.meWait.delete(w), done(undefined)), 4000);
      const w = () => {
        const k = known();
        if (!k) return;
        clearTimeout(t);
        this.meWait.delete(w);
        done(k.id);
      };
      this.meWait.add(w);
    });
  }

  /**
   * (v2.1.31) Remise à zéro (convex/launch.ts) : l'inventaire ET ses traces de suppression sont vidés, et les comptes
   * gardés (Tom, Hugo) gardent leur session. La copie de l'appareil est effacée ; celle déjà reprise en mémoire (IndexedDB
   * répond avant le serveur) est relue en entier — sinon des cartes fantômes jusqu'au filet de 30 jours.
   */
  private dropInvCopy(reload: boolean) {
    clearTimeout(this.invSaveT);
    if (reload) {
      this.invGen++;
      this.invUnsub?.();
      this.invUnsub = null;
      this.inv = new InvMirror();
    }
    const gen = this.invGen;
    void clearInv().then(() => {
      // (l'effacement passe avant la relecture de la copie : transactions IndexedDB dans l'ordre de création)
      if (reload && gen === this.invGen && this.client && !this.paused) this.subscribeInventory(this.sessionToken ? { sessionToken: this.sessionToken } : {}, false);
    });
  }

  private subscribeInventory(tokenArg: { sessionToken?: string }, resuming: boolean) {
    const client = this.client!;
    const gen = ++this.invGen;
    const live = () => gen === this.invGen && !this.paused;
    // abonnement unique, remplaçable (nouvelle révision de départ) sans toucher aux autres
    this.invUnsub = null;
    this.unsubscribers.push(() => {
      this.invGen++;
      this.invUnsub?.();
      this.invUnsub = null;
    });
    if (this.invToken !== tokenArg.sessionToken) {
      this.inv = new InvMirror();
      this.invToken = tokenArg.sessionToken;
      this.invUid = undefined;
    }
    // (audit 12/11, S15 / A6-07) copie gardée sur l'appareil (invStore.ts) : écrite 3 s après le dernier changement
    const invKey = invKeyOf(tokenArg.sessionToken);
    const uidNow = () => {
      const m = this.meOf;
      return m && m.token === tokenArg.sessionToken ? (m.id ?? undefined) : this.invUid;
    };
    const keep = () => {
      if (!tokenArg.sessionToken) return;
      clearTimeout(this.invSaveT);
      this.invSaveT = setTimeout(() => live() && this.inv.loaded && void saveInv(invKey, uidNow(), this.inv.dump(), this.invFullAt), 3000);
    };
    const publish = () => {
      if (this.state.collection === this.inv.cards) return;
      this.state.collection = this.inv.cards as NetState['collection'];
      keep();
      this.emit();
    };
    // repli : serveur sans le suivi par différence (pas encore redéployé) → l'ancien abonnement complet
    const legacy = () => {
      if (!live()) return;
      this.invUnsub?.();
      this.invUnsub = client.onUpdate(api.inventory.myCollection, tokenArg, (cards) => {
        this.state.collection = cards ?? [];
        this.emit();
      });
    };
    let afterFull = false;
    const follow = (since: number) => {
      if (!live()) return;
      this.invUnsub?.();
      this.invUnsub = client.onUpdate(
        api.inventory.mineSince,
        { ...tokenArg, since },
        (d) => {
          if (!live()) return;
          if (!d) {
            // pas (ou plus) connecté
            this.inv = new InvMirror();
            this.state.collection = [];
            this.emit();
            return;
          }
          // trop de changements pour une différence : lecture complète — une seule fois de suite (plus de 300 lignes
          // écrites dans la même demi-minute, par une migration : la différence resterait trop grosse, en boucle)
          if (d.more) return void queueMicrotask(() => (afterFull ? legacy() : full('trop-de-changements')));
          afterFull = false;
          if (this.inv.apply(d)) publish();
          // la réponse grossit à chaque booster : on repart d'une révision récente dès que ça rapporte (invDiff.ts)
          // (hors du rappel : l'abonnement en cours est remplacé une fois son rappel terminé)
          if (shouldRebase(d, this.inv.since())) queueMicrotask(() => follow(this.inv.since()));
        },
        () => legacy(),
      );
    };
    // (v2.1.31) `why` : raison de la relecture, écrite dans les journaux Convex (2,5 à 6 Mo chacune)
    const full = (why: InvWhy) => {
      if (!live()) return;
      client.query(api.inventory.collectionFull, { ...tokenArg, parts: true, why }).then(
        (r) => {
          if (!live()) return;
          // (v2.0.5) en tranches : un tableau Convex ne dépasse pas 8 192 éléments
          const rows = r && 'parts' in r ? r.parts.flat() : r;
          this.inv.reset(rows ?? []);
          this.invFullAt = Date.now();
          publish();
          keep();
          afterFull = true;
          follow(this.inv.since());
        },
        () => legacy(),
      );
    };
    if (resuming && this.inv.loaded) follow(this.inv.since());
    else if (!tokenArg.sessionToken) full('sans-jeton');
    else {
      // copie de ce joueur, de moins de 30 jours : on repart de sa révision au lieu de tout relire
      const mirror = this.inv;
      const ours = () => live() && this.inv === mirror;
      const use = (kept: KeptInv) => {
        if (!ours()) return;
        if (mirror.loaded) return follow(mirror.since()); // (déjà chargé par une série précédente : on suit)
        mirror.reset(kept.rows);
        this.invFullAt = kept.at; // (la copie garde la date de SA lecture complète : au plus 30 jours sans tout relire)
        this.invUid = kept.uid;
        publish();
        follow(mirror.since());
      };
      void loadInv().then(
        (kept) => {
          if (!ours()) return;
          if (mirror.loaded) return follow(mirror.since());
          if (!('rows' in kept)) return full(kept.why);
          if (kept.key === invKey) return use(kept);
          // (v2.1.31) autre session (reconnexion, session de 30 jours expirée) : la copie reste bonne si c'est le même joueur
          if (!kept.uid) return full('autre-compte');
          void this.meFor(tokenArg.sessionToken).then((id) => {
            if (!ours() || mirror.loaded) return ours() && follow(mirror.since());
            if (id && id === kept.uid) use(kept);
            else full('autre-compte');
          });
        },
        () => ours() && !mirror.loaded && full('illisible'),
      );
    }
  }

  private subscribeMembers() {
    if (this.membersOn || !this.client || this.paused) return;
    this.membersOn = true;
    const unsub = this.client.onUpdate(api.users.friends, {}, (f) => this.applyMembers(f));
    this.membersUnsub = unsub;
    this.unsubscribers.push(unsub);
  }
  private membersUnsub: (() => void) | null = null;
  private membersBy = new Set<string>();

  /** Une page qui affiche la liste du club (Jeux, Échanges, Amis, Profil, Classement) est à l'écran, ou ne l'est plus. */
  public watchMembers(on: boolean, who = 'page') {
    // (plusieurs demandeurs : la page à l'écran, le chat ouvert — suivie tant qu'il en reste un)
    if (on) this.membersBy.add(who);
    else this.membersBy.delete(who);
    on = this.membersBy.size > 0;
    if (this.membersWanted === on) return;
    this.membersWanted = on;
    if (on) return this.subscribeMembers();
    if (!this.membersOn) return;
    this.membersOn = false;
    const u = this.membersUnsub;
    this.membersUnsub = null;
    if (u) {
      u();
      this.unsubscribers = this.unsubscribers.filter((x) => x !== u);
    }
  }

  /**
   * (V2 fluidité, lot 5) onglet caché depuis 60 s : tous les abonnements permanents sont coupés — un onglet oublié en
   * arrière-plan ne fait plus tourner aucune requête. Au retour, ils reprennent tout de suite (l'état affiché reste
   * en place en attendant la réponse). Les notifications passent par le push : elles n'en dépendent pas.
   */
  private watchVisibility() {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        if (this.pauseTimer === null && !this.paused)
          this.pauseTimer = window.setTimeout(() => {
            this.pauseTimer = null;
            if (document.visibilityState !== 'hidden') return;
            for (const unsub of this.unsubscribers) unsub();
            this.unsubscribers = [];
            this.feedOn = this.membersOn = false;
            this.membersUnsub = null;
            this.paused = true;
          }, 60_000);
        return;
      }
      if (this.pauseTimer !== null) clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
      if (this.paused) this.setupSubscriptions();
    });
  }

  /** Abonnement au fil d'activité (`feed.recent`, 20 derniers), une fois par série d'abonnements. */
  private subscribeFeed() {
    if (this.feedOn || !this.client) return;
    this.feedOn = true;
    this.unsubscribers.push(
      this.client.onUpdate(api.feed.recent, { limit: 20 }, (feed) => {
        this.state.feed = feed ?? [];
        this.emit();
      }),
    );
  }

  /** Le fil d'activité complet est affiché (HUD du club, labo) : on s'y abonne. */
  public watchFeed() {
    this.feedWanted = true;
    this.subscribeFeed();
  }

  /** (audit 12/11, A5-01) change à chaque connexion / déconnexion : les abonnements posés hors de ce fichier
   *  (`watch`) gardent le jeton du moment où ils ont été créés ; ils se reposent quand ce compteur bouge. */
  public tokenEpoch = 0;
  private beatNow: (() => void) | null = null;

  private startHeartbeat() {
    if (this.heartbeatTimer !== null) clearInterval(this.heartbeatTimer);
    let lastBeat = 0;
    const beat = () => {
      if (this.client && this.sessionToken && document.visibilityState === 'visible') {
        lastBeat = Date.now();
        void this.client.mutation(api.users.heartbeat, { sessionToken: this.sessionToken, deviceId: deviceId() }).catch(() => {});
      }
    };
    // tout de suite (la série de connexion compte la visite du jour), puis toutes les 110 s.
    // (V2 fluidité, lot 4) avant : toutes les 35 s, alors que le serveur n'écrit `lastSeenAt` qu'au plus toutes les
    // 4 min (convex/users.ts, SEEN_EVERY_MS) — 6 appels sur 7 ne servaient à rien. « En ligne » = vu depuis moins de
    // 6 min : il faut un battement au plus toutes les 6 − 4 = 2 min pour qu'un joueur actif ne paraisse jamais
    // hors ligne (une ouverture de booster décale l'écriture suivante) → 110 s, 3 fois moins d'appels.
    // (V3, piste 10) écriture au plus toutes les 10 min, fenêtre de 12 min (src/core/online.ts) : même écart de 2 min.
    beat();
    this.beatNow = beat;
    this.heartbeatTimer = window.setInterval(beat, 110_000);
    // retour sur l'onglet après minuit : la série avance sans attendre le prochain battement
    // (audit 12/11, S11 / A5-08) pas plus d'un battement par demi-minute sur les retours d'onglet (avant : un appel à
    // chaque retour, même après 3 secondes)
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && Date.now() - lastBeat > 30_000 && beat());
  }

  public onChange(fn: Listener): () => void {
    this.listeners.add(fn);
    fn(this.state);
    return () => this.listeners.delete(fn);
  }

  /**
   * (audit 12/11, S10 / E2-05) ÉMISSIONS REGROUPÉES. Convex livre toutes les requêtes changées par une mutation dans
   * une seule tâche et appelle chaque abonnement à la suite : un booster révélé donnait 4 à 5 émissions, donc 4 à 5
   * passages dans tous les `onChange` du jeu (33 côté pages, 14 côté économie). L'état est écrit tout de suite ; les
   * écouteurs sont prévenus UNE fois, à la fin de la tâche en cours (micro-tâche : avant toute peinture, et avant la
   * suite de tout `await` déjà en attente).
   */
  private emitQueued = false;
  private emit() {
    if (this.emitQueued) return;
    this.emitQueued = true;
    queueMicrotask(() => {
      this.emitQueued = false;
      emitCount++;
      for (const fn of this.listeners) fn(this.state);
    });
  }

  /**
   * Redirects to the Convex HTTP Action `/auth/discord` which initiates Discord OAuth2.
   */
  public loginWithDiscord() {
    const siteUrl = this.convexSiteUrl;
    if (!siteUrl) {
      alert('Configure d’abord VITE_CONVEX_URL dans ton fichier .env.local'); // i18n-ok
      return;
    }
    // retour sur la page d'où l'on vient (le labo à la racine, ou le jeu dans /jeu/) ; le serveur remplace le hash,
    // on garde donc la page du jeu (« #/echanges ») de côté pour la retrouver au retour (captureHashAuth)
    const returnTo = window.location.origin + window.location.pathname + window.location.search;
    try {
      if (window.location.hash.startsWith('#/')) sessionStorage.setItem(SS_RETURN_HASH, window.location.hash);
    } catch {
      /* ignore */
    }
    window.location.href = `${siteUrl}/auth/discord?returnTo=${encodeURIComponent(returnTo)}`;
  }

  /** Remise à zéro côté serveur pas encore vue par ce navigateur : on oublie la progression gardée en local. */
  private newSeason(resetAt: number | null) {
    if (!resetAt) return;
    try {
      const seen = localStorage.getItem(LS_EPOCH);
      if (seen === String(resetAt)) return;
      for (const k of SEASON_KEYS) localStorage.removeItem(k);
      localStorage.setItem(LS_EPOCH, String(resetAt));
      this.dropInvCopy(seen !== null);
      if (seen !== null || this.sessionToken) this.seasonChanged = true;
    } catch {
      /* stockage indisponible */
    }
  }

  /** (ouverture 07/11) compte sans Discord : pseudo + mot de passe (convex/pwAuth.ts). */
  public async signupWithPassword(name: string, password: string, clubCode?: string) {
    if (!this.client) throw new Error('Serveur non configuré');
    const device = deviceId();
    const { token } = await this.client.action(api.pwAuth.signup, { name, password, ...(clubCode ? { clubCode } : {}), ...(device ? { device } : {}) });
    this.adoptToken(token);
  }
  public async loginWithPassword(name: string, password: string) {
    if (!this.client) throw new Error('Serveur non configuré');
    const { token } = await this.client.action(api.pwAuth.login, { name, password });
    this.adoptToken(token);
  }
  /** (ouverture 07/11) visite guidée lancée : plus jamais rejouée sur ce compte */
  public async markGuideSeen() {
    if (this.client && this.sessionToken) await this.client.mutation(api.users.markGuideSeen, { sessionToken: this.sessionToken }).catch(() => undefined);
  }
  /** (version anglaise) langue effective du joueur (push, messages privés Discord) ; `manual` : choisie par le joueur */
  public async setLang(lang: 'fr' | 'en', manual: boolean) {
    if (this.client && this.sessionToken) await this.client.mutation(api.users.setLang, { sessionToken: this.sessionToken, lang, manual }).catch(() => undefined);
  }
  /** (13/11) tour des nouveautés V2 lancé : plus jamais rejoué sur ce compte */
  public async markV2TourSeen() {
    if (this.client && this.sessionToken) await this.client.mutation(api.users.markV2TourSeen, { sessionToken: this.sessionToken }).catch(() => undefined);
  }
  /** (30/11) tour des nouveautés V3 lancé : plus jamais rejoué sur ce compte */
  public async markV3TourSeen() {
    if (this.client && this.sessionToken) await this.client.mutation(api.users.markV3TourSeen, { sessionToken: this.sessionToken }).catch(() => undefined);
  }
  /** (15/11) amené d'office à « Personnaliser mon profil » : plus jamais sur ce compte */
  public async markAtelierSeen() {
    if (this.client && this.sessionToken) await this.client.mutation(api.users.markAtelierSeen, { sessionToken: this.sessionToken }).catch(() => undefined);
  }

  private adoptToken(token: string) {
    this.saveStoredToken(token);
    this.state.authError = null;
    this.setupSubscriptions();
    // (audit 12/11, A5-09) premier battement utile tout de suite (série du jour, appareil) : celui du démarrage est parti sans jeton
    this.beatNow?.();
    this.emit();
  }

  public async logout() {
    if (this.client && this.sessionToken) {
      await this.client.mutation(api.auth.logout, { sessionToken: this.sessionToken }).catch(() => {});
    }
    this.saveStoredToken(null);
    this.state.user = null;
    this.state.collection = [];
    this.inv = new InvMirror();
    clearTimeout(this.invSaveT);
    void clearInv();
    this.state.sealedPack = null;
    this.ahead.clear();
    this.series.clear();
    this.setupSubscriptions();
    this.emit();
  }

  public async claimDailyBooster() {
    if (!this.client || !this.sessionToken) throw new Error('Non connecté');
    return await this.client.mutation(api.users.claimDailyBooster, {
      sessionToken: this.sessionToken,
    });
  }

  /**
   * Pre-rolls a 5-card booster on the server BEFORE the 3D tear animation begins.
   * If a sealed pack is already cached in `state.sealedPack`, returns it in 0ms.
   */
  public async preparePack(req?: PackRequestArgs): Promise<{
    packId: Id<'packOpens'>;
    maxRarity: RarityId;
    cards: Doc<'packOpens'>['cards'];
    packKind: 'theme' | 'bebou';
    themeId?: string;
    god?: boolean;
    eventId?: string;
    eventName?: string;
  }> {
    const shape = (p: Doc<'packOpens'>) => ({
      packId: p._id,
      maxRarity: p.maxRarity,
      cards: p.cards,
      packKind: p.packKind ?? ('bebou' as const),
      themeId: p.themeId,
      ...(p.god ? { god: true } : {}),
      ...(p.eventId ? { eventId: p.eventId as string, eventName: p.eventName } : {}),
    });
    // un pack scellé non ouvert est rendu tel quel (anti-reroll côté serveur aussi)
    if (this.state.sealedPack) return shape(this.state.sealedPack);
    // (V3, piste Convex 9) le booster de cette sorte scellé d'avance par l'ouverture précédente : aucun appel
    const k = sortOf(req);
    const ahead = this.ahead.get(k);
    if (ahead) {
      this.ahead.delete(k);
      this.state.sealedPack = ahead;
      this.emit();
      return shape(ahead);
    }
    if (!this.client || !this.sessionToken) {
      throw new Error('Non connecté');
    }
    const pack = await this.client.mutation(api.packs.preparePack, {
      sessionToken: this.sessionToken,
      ...(req ?? {}),
    });
    this.state.sealedPack = pack;
    this.emit();
    return shape(pack);
  }

  /** Série (retours de Tom, 4 nov.) : toute la série scellée en un appel (boosters déjà scellés d'abord). */
  public async preparePacks(req: PackRequestArgs | undefined, count: number): Promise<Doc<'packOpens'>[]> {
    if (!this.client || !this.sessionToken) throw new Error('Non connecté');
    const packs = await this.client.mutation(api.packs.preparePacks, { sessionToken: this.sessionToken, ...(req ?? {}), count });
    // (piste 9) le serveur range dans la série le booster d'avance de cette sorte : il n'est plus « d'avance »
    for (const p of packs) {
      this.series.add(p._id);
      for (const [k, a] of this.ahead) if (a._id === p._id) this.ahead.delete(k);
    }
    if (packs[0]) {
      this.state.sealedPack = packs[0];
      this.emit();
    }
    return packs;
  }

  /** « Tout passer » : plusieurs boosters crédités en un seul appel. */
  public async revealPacks(packIds: Id<'packOpens'>[]): Promise<string[]> {
    if (!this.client || !this.sessionToken) throw new Error('Non connecté');
    const done = await this.client.mutation(api.packs.revealPacks, { sessionToken: this.sessionToken, packIds });
    this.forgetSealed(done);
    this.emit();
    return done;
  }

  /**
   * Confirms the reveal at the end of the 3D pack opening animation,
   * crediting cards to the binder and broadcasting Rare+/Mythic pulls to friends.
   * (V3, piste Convex 9) par `openPack` : le crédit scelle aussi d'avance le booster suivant de la même sorte (sauf
   * pendant une série dont d'autres boosters attendent) ; serveur pas encore à jour : `revealPack`, comme avant.
   */
  public async revealPack(packId?: Id<'packOpens'>) {
    const targetId = packId ?? this.state.sealedPack?._id;
    if (!targetId || !this.client || !this.sessionToken) return null;
    this.series.delete(targetId);
    let revealed: Doc<'packOpens'>;
    if (this.openPackOk) {
      try {
        const r = await this.client.mutation(api.packs.openPack, { sessionToken: this.sessionToken, packId: targetId, next: this.series.size === 0 });
        revealed = r.pack;
        if (r.next && r.next.status === 'sealed') this.ahead.set(sortOf(r.next), r.next);
      } catch (e) {
        if (!/Could not find public function/i.test(String((e as Error)?.message ?? e))) throw e;
        this.openPackOk = false;
        revealed = await this.client.mutation(api.packs.revealPack, { sessionToken: this.sessionToken, packId: targetId });
      }
    } else revealed = await this.client.mutation(api.packs.revealPack, { sessionToken: this.sessionToken, packId: targetId });
    this.forgetSealed([targetId]);
    this.emit();
    return revealed;
  }

  /** (V3, packs événement) acheter un booster d'événement : il rejoint la réserve de l'événement */
  public async buyEventPack(eventId: Id<'packEvents'>): Promise<number> {
    if (!this.client || !this.sessionToken) throw new Error('Non connecté');
    return (await this.client.mutation(api.packs.buyEventPack, { sessionToken: this.sessionToken, eventId })).packs;
  }

  /** (V3, piste 9) boosters scellés au démarrage : abandonnés (rouverts d'abord) et scellés d'avance (un par sorte) */
  private async loadSealed(tokenArg: { sessionToken?: string }) {
    if (!this.client) return;
    let rows: Doc<'packOpens'>[];
    try {
      rows = await this.client.query(api.packs.sealedMine, tokenArg);
    } catch {
      // serveur pas encore à jour : l'ancienne requête, une fois
      rows = await this.client.query(api.packs.getSealedPack, tokenArg).then((p) => (p ? [p] : [])).catch(() => []);
    }
    if (this.sessionToken !== tokenArg.sessionToken) return;
    // (reconnexion pendant une ouverture : le booster en cours reste le booster en cours)
    const inUse = this.state.sealedPack && rows.some((p) => p._id === this.state.sealedPack!._id) ? this.state.sealedPack : null;
    this.ahead.clear();
    for (const p of rows) if (p.ahead && p._id !== inUse?._id && !this.ahead.has(sortOf(p))) this.ahead.set(sortOf(p), p);
    const next = inUse ?? rows.find((p) => !p.ahead) ?? null;
    if (this.state.sealedPack?._id !== next?._id) {
      this.state.sealedPack = next;
      this.emit();
    }
  }

  /**
   * Oublie le booster scellé s'il vient d'être crédité. Un autre booster de la série encore scellé (déjà reçu par
   * l'abonnement) reste connu : sans lui, le compteur pity bougerait avant que sa 6★ soit montrée.
   */
  private forgetSealed(ids: string[]) {
    if (this.state.sealedPack && ids.includes(this.state.sealedPack._id)) this.state.sealedPack = null;
    for (const id of ids) this.series.delete(id);
    for (const [k, a] of this.ahead) if (ids.includes(a._id)) this.ahead.delete(k);
  }
  /** (V3, piste Convex 9) boosters scellés d'avance, un par sorte (`sortOf`) ; boosters d'une série pas encore crédités */
  private ahead = new Map<string, Doc<'packOpens'>>();
  private series = new Set<string>();
  private openPackOk = true;

  // ─────────────────────────────── échanges
  private requireToken(): string {
    if (!this.client || !this.sessionToken) throw new Error('Non connecté');
    return this.sessionToken;
  }

  /** Collection d'un ami (pour composer un échange). */
  public async userCollection(userId: Id<'users'>): Promise<Array<{ cardId: string; rarity: RarityId; count: number; bestMintNumber: number }>> {
    if (!this.client) return [];
    type Out = Array<{ cardId: string; rarity: RarityId; count: number; bestMintNumber: number }>;
    const client = this.client;
    // (v2.1.32, coût Convex, piste 3) copie par ami suivie par différence ; (V3) gardée aussi sur l'appareil
    // (invStore.ts, 10 amis au plus) : rouvrir un profil un autre jour ne relit plus toute la collection (jusqu'à 6,5 Mo)
    try {
      const kept = this.friendInv.get(userId) ?? (await this.friendFromDevice(userId));
      if (kept) {
        const d = await client.query(api.inventory.userCollectionSince, { userId, since: kept.m.since() });
        if (!d.more) {
          const changed = kept.m.apply(d);
          this.keepFriend(userId, kept);
          void saveFriendInv(userId, kept.at, changed ? kept.m.dump() : undefined);
          return kept.m.cards as Out;
        }
      }
      const m = new InvMirror();
      m.reset(await this.friendFull(userId));
      const entry = { m, at: Date.now() };
      this.keepFriend(userId, entry);
      void saveFriendInv(userId, entry.at, m.dump());
      return m.cards as Out;
    } catch {
      // serveur d'avant v2.1.32 (mise en ligne en cours)
      const r = await this.client.query(api.inventory.userCollectionSlim, { userId, parts: true });
      return 'parts' in r ? r.parts.flat() : r;
    }
  }
  /** copies des collections d'amis ouvertes pendant la session (`at` : dernière lecture complète, filet de 30 jours) */
  private friendInv = new Map<string, { m: InvMirror; at: number }>();
  private keepFriend(userId: string, e: { m: InvMirror; at: number }) {
    this.friendInv.delete(userId);
    this.friendInv.set(userId, e);
    if (this.friendInv.size > 30) this.friendInv.delete(this.friendInv.keys().next().value!);
  }
  private async friendFromDevice(userId: string): Promise<{ m: InvMirror; at: number } | null> {
    const s = await loadFriendInv(userId);
    if (!s) return null;
    const m = new InvMirror();
    m.reset(s.rows);
    return { m, at: s.at };
  }
  /**
   * Collection entière d'un ami : (V3) par pages (`cursor`, convex/inventory.ts USER_PAGE), remises dans l'ordre de
   * création ; serveur d'avant la V3 (argument inconnu) : en un appel, comme avant.
   */
  private async friendFull(userId: Id<'users'>): Promise<InvRow[]> {
    const client = this.client!;
    let first;
    try {
      first = await client.query(api.inventory.userCollectionSince, { userId, cursor: null });
    } catch {
      return ((await client.query(api.inventory.userCollectionSince, { userId })).full ?? []).flat();
    }
    const got: Array<InvRow & { t?: number }> = [...(first.page ?? [])];
    let cursor = first.cursor;
    let done = first.done ?? true;
    for (let i = 0; !done && cursor && i < 50; i++) {
      const p = await client.query(api.inventory.userCollectionSince, { userId, cursor });
      got.push(...(p.page ?? []));
      cursor = p.cursor;
      done = p.done ?? true;
    }
    got.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
    return got.map(({ t: _t, ...r }) => r);
  }

  /** (v1.0.9) « Chercher un propriétaire » : joueurs qui possèdent la carte (hors moi). */
  public async cardOwners(cardId: string) {
    if (!this.client) return [];
    return await this.client.query(api.trades.owners, { sessionToken: this.sessionToken ?? undefined, cardId });
  }

  public async proposeTrade(toUserId: Id<'users'>, offered: TradeItem[], requested: TradeItem[], note?: string) {
    return await this.client!.mutation(api.trades.propose, { sessionToken: this.requireToken(), toUserId, offered, requested, note });
  }

  public async respondTrade(tradeId: Id<'trades'>, accept: boolean) {
    return await this.client!.mutation(api.trades.respond, { sessionToken: this.requireToken(), tradeId, accept });
  }

  public async cancelTrade(tradeId: Id<'trades'>) {
    return await this.client!.mutation(api.trades.cancel, { sessionToken: this.requireToken(), tradeId });
  }
  /** Contre-proposition : modifie l'échange reçu et le renvoie. */
  public async counterTrade(tradeId: Id<'trades'>, offered: TradeItem[], requested: TradeItem[], note?: string) {
    return await this.client!.mutation(api.trades.counter, { sessionToken: this.requireToken(), tradeId, offered, requested, note });
  }
  public async tradeHistory(limit = 30): Promise<TradeDoc[]> {
    if (!this.client || !this.sessionToken) return [];
    return (await this.client.query(api.trades.history, { sessionToken: this.sessionToken, limit })) as TradeDoc[];
  }
  /** Envies d'un ami (badges croisés des échanges). */
  public async wishlistOf(userId: Id<'users'>): Promise<string[]> {
    if (!this.client) return [];
    return await this.client.query(api.trades.wishlistOf, { userId });
  }
  /** (14/12) sa liste et ses albums voulus */
  public async wishesOf(userId: Id<'users'>): Promise<{ cards: string[]; fams: string[] }> {
    if (!this.client) return { cards: [], fams: [] };
    return await this.client.query(api.trades.wishesOf, { userId });
  }

  // ─────────────────────────────── missions & profils
  public async claimMission(missionId: string) {
    return await this.client!.mutation(api.missions.claim, { sessionToken: this.requireToken(), missionId });
  }
  public async claimMissionBonus() {
    return await this.client!.mutation(api.missions.claimBonus, { sessionToken: this.requireToken() });
  }
  public async rerollMission(missionId: string) {
    return await this.client!.mutation(api.missions.reroll, { sessionToken: this.requireToken(), missionId });
  }
  public async profile(userId: Id<'users'>, withCollection = false) {
    if (!this.client) return null;
    const p = await this.client.query(api.profiles.profile, withCollection ? { userId, withCollection, parts: true } : { userId });
    // (v2.0.5) collection reçue en tranches (`collectionParts`), remise à plat ici
    if (!p || !p.collectionParts) return p;
    const { collectionParts, ...rest } = p;
    return { ...rest, collection: collectionParts.flat() };
  }
  public async setShowcase(cards: Array<{ cardId: string; rarity: RarityId }>) {
    return await this.client!.mutation(api.profiles.setShowcase, { sessionToken: this.requireToken(), cards });
  }
  public async setBio(bio: string) {
    return await this.client!.mutation(api.profiles.setBio, { sessionToken: this.requireToken(), bio });
  }
  public async setCosmetics(c: { banner?: string; frame?: string; title?: string; badges?: string[]; accent?: string; vitrine?: string; vitrineColor?: string; background?: string; titleStyle?: string; pfx?: string; nameColor?: string; avatarPos?: string; bannerPos?: string }) {
    // (14/11) fond et style de titre : envoyés seulement s'ils sont choisis (un serveur pas encore à jour refuserait un champ inconnu)
    // (v2.1.13) idem pour l'animation de profil
    const { background, titleStyle, pfx, ...rest } = c;
    return await this.client!.mutation(api.profiles.setCosmetics, { sessionToken: this.requireToken(), ...rest, ...(background ? { background } : {}), ...(titleStyle ? { titleStyle } : {}), pfx: pfx ?? 'none', nameColor: c.nameColor ?? 'none', avatarPos: c.avatarPos ?? 'none', bannerPos: c.bannerPos ?? 'none' }); // « none » explicite : un pfx absent = vieux client, le serveur garde alors l'animation
  }
  /** (11/11) animation d'ouverture des boosters (refusée si verrouillée) */
  public async setOpening(style: string) {
    return await this.client!.mutation(api.profiles.setOpening, { sessionToken: this.requireToken(), style });
  }
  /** Photo / bannière importées (GIF, retours live 02) : envoi au stockage Convex puis enregistrement ; `null` = retirer. */
  public async setProfileMedia(kind: 'avatar' | 'banner', file: Blob | null): Promise<string | undefined> {
    const sessionToken = this.requireToken();
    let storageId: Id<'_storage'> | undefined;
    if (file) {
      const url = await this.client!.mutation(api.profiles.generateMediaUploadUrl, { sessionToken });
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
      if (!res.ok) throw new Error('L’envoi du fichier a échoué : réessaie.');
      storageId = ((await res.json()) as { storageId: Id<'_storage'> }).storageId;
    }
    const r = await this.client!.mutation(api.profiles.setProfileMedia, { sessionToken, kind, storageId });
    if (r.error) throw new Error(r.error);
    return r.url;
  }
  /** (V2, 08/11) drop 6★ / secrète : la carte peinte de face part sur Discord (convex/dropShots.ts). */
  public async sendDropShot(cardId: string, mintNumber: number, image: Blob) {
    const sessionToken = this.requireToken();
    const url = await this.client!.mutation(api.dropShots.uploadUrl, { sessionToken });
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': image.type }, body: image });
    if (!res.ok) throw new Error(`envoi de l'image : ${res.status}`);
    const { storageId } = (await res.json()) as { storageId: Id<'_storage'> };
    return await this.client!.mutation(api.dropShots.attach, { sessionToken, cardId, mintNumber, storageId });
  }
  // ─── suggestions des joueurs (onglet Suggestions) ───
  public async submitSuggestion(o: { kind: 'bug' | 'design' | 'ajout' | 'autre'; text: string; cardId?: string; imageUrl?: string; category?: string; page?: string; shown?: string }, file: Blob | null) {
    const sessionToken = this.requireToken();
    let screenshot: Id<'_storage'> | undefined;
    if (file) {
      const url = await this.client!.mutation(api.suggestions.generateUploadUrl, { sessionToken });
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
      if (!res.ok) throw new Error('L’envoi de l’image a échoué : réessaie.');
      screenshot = ((await res.json()) as { storageId: Id<'_storage'> }).storageId;
    }
    const { page, ...rest } = o;
    await this.client!.mutation(api.suggestions.submit, { sessionToken, ...rest, screenshot, meta: { page, ua: navigator.userAgent } });
  }
  // ─── notifications push (V2) ───
  public async pushStatus(endpoint?: string) {
    return await this.client!.query(api.push.status, { sessionToken: this.requireToken(), endpoint });
  }
  public async pushPublicKey(): Promise<string | null> {
    return (await this.client!.query(api.push.vapidPublicKey, {})) ?? null;
  }
  public async pushSubscribe(sub: { endpoint: string; keys: { p256dh: string; auth: string } }) {
    await this.client!.mutation(api.push.subscribe, { sessionToken: this.requireToken(), ...sub, ua: navigator.userAgent });
  }
  public async pushUnsubscribe(endpoint: string) {
    await this.client!.mutation(api.push.unsubscribe, { sessionToken: this.requireToken(), endpoint });
  }
  public async pushSetPrefs(prefs: string[]) {
    // (V3) `full` : ces réglages montrent tous les types, la liste fait foi pour les nouveaux (convex/push.ts, PREFS_V3)
    await this.client!.mutation(api.push.setPrefs, { sessionToken: this.requireToken(), prefs: prefs as never, full: true, mk: true });
  }
  public async pushTest() {
    return await this.client!.mutation(api.push.sendTest, { sessionToken: this.requireToken() });
  }
  public async mySuggestions() {
    return await this.client!.query(api.suggestions.mine, { sessionToken: this.requireToken() });
  }
  public async adminSuggestions(status?: 'nouvelle' | 'vue' | 'acceptee' | 'refusee' | 'traitee') {
    return await this.client!.query(api.suggestions.adminList, { sessionToken: this.requireToken(), status });
  }
  public async surveyAnswered(surveyId: string) {
    return await this.client!.query(api.survey.answered, { sessionToken: this.requireToken(), surveyId });
  }
  public async submitSurvey(surveyId: string, answer: SurveyAnswer) {
    await this.client!.mutation(api.survey.submit, { sessionToken: this.requireToken(), surveyId, answer });
  }
  public async surveyResults(surveyId: string) {
    return await this.client!.query(api.survey.results, { sessionToken: this.requireToken(), surveyId });
  }
  public async setSuggestionStatus(id: string, status: 'nouvelle' | 'vue' | 'acceptee' | 'refusee' | 'traitee', adminNote?: string) {
    await this.client!.mutation(api.suggestions.setStatus, { sessionToken: this.requireToken(), id: id as Id<'suggestions'>, status, adminNote });
  }
  public async leaderboard(onFresh?: (rows: Awaited<ReturnType<GameNetClient['leaderboardRows']>>) => void) {
    if (!this.client) return [];
    // (v1.0.11) ma ligne recalculée (les autres le sont toutes les 5 min côté serveur) : je m'y vois à jour.
    // (audit 12/11, S05 / A6-03) le classement s'affiche SANS attendre ce recalcul (p95 5 s en prod) ; il n'est relu
    // que si ma ligne a réellement bougé.
    const refresh = this.sessionToken ? this.client.mutation(api.profiles.refreshMyRank, { sessionToken: this.sessionToken }).catch(() => undefined) : Promise.resolve(undefined);
    if (!onFresh) await refresh;
    else void refresh.then(async (r) => r?.changed && onFresh(await this.leaderboardRows())).catch(() => undefined);
    return await this.leaderboardRows();
  }
  public async leaderboardRows() {
    return await this.client!.query(api.profiles.leaderboard, {});
  }
  /** (11/11) saisons du classement */
  public async seasonBoard() {
    if (!this.client) return { current: null, past: [] };
    return await this.client.query(api.seasons.board, {});
  }
  /** (30/11) récap de la saison 0 (« Wrapped ») : lecture ponctuelle, et « vu » une fois montré d'office */
  public async seasonRecap() {
    if (!this.client || !this.sessionToken) return null;
    return await this.client.query(api.seasonRecap.mine, { sessionToken: this.sessionToken });
  }
  public async markRecapSeen() {
    if (!this.client || !this.sessionToken) return;
    await this.client.mutation(api.seasonRecap.markSeen, { sessionToken: this.sessionToken });
  }
  public async activity(userId: Id<'users'>) {
    if (!this.client) return [];
    return await this.client.query(api.profiles.activity, { userId, limit: 40 });
  }
  /** Envies : marque / retire une carte. */
  public async toggleWishFam(key: string) {
    return await this.client!.mutation(api.users.toggleWishFam, { sessionToken: this.requireToken(), key });
  }
  public async toggleWish(cardId: string) {
    return await this.client!.mutation(api.users.toggleWish, { sessionToken: this.requireToken(), cardId });
  }
  /** Récompense de la série de connexion (pièces des jours 1 à 6, boosters du jour 7). */
  public async claimStreak() {
    return await this.client!.mutation(api.users.claimStreak, { sessionToken: this.requireToken() });
  }
  /** Pochette d'un sous-thème (vue Albums). */
  public async setSubthemeCover(subthemeId: string, cardId?: string) {
    return await this.client!.mutation(api.users.setSubthemeCover, { sessionToken: this.requireToken(), subthemeId, cardId });
  }
  // ─────────────────────────────── classeurs
  public async createBinder(name: string, cards?: Array<{ cardId: string; rarity: RarityId }>) {
    return await this.client!.mutation(api.binders.create, { sessionToken: this.requireToken(), name, cards });
  }
  public async renameBinder(binderId: Id<'binders'>, name: string) {
    return await this.client!.mutation(api.binders.rename, { sessionToken: this.requireToken(), binderId, name });
  }
  public async deleteBinder(binderId: Id<'binders'>) {
    return await this.client!.mutation(api.binders.remove, { sessionToken: this.requireToken(), binderId });
  }
  public async setBinderCards(binderId: Id<'binders'>, cards: Array<{ cardId: string; rarity: RarityId }>) {
    return await this.client!.mutation(api.binders.setCards, { sessionToken: this.requireToken(), binderId, cards });
  }
  public async toggleBinderCard(binderId: Id<'binders'>, card: { cardId: string; rarity: RarityId }) {
    return await this.client!.mutation(api.binders.toggleCard, { sessionToken: this.requireToken(), binderId, card });
  }
  public async setBinderCover(binderId: Id<'binders'>, cardId?: string) {
    return await this.client!.mutation(api.binders.setCover, { sessionToken: this.requireToken(), binderId, cardId });
  }
  // ─────────────────────────────── amis (lot A2)
  public async requestFriend(to: { userId?: Id<'users'>; name?: string }) {
    return await this.client!.mutation(api.friends.request, { sessionToken: this.requireToken(), ...to });
  }
  public async friendAction(kind: 'accept' | 'decline' | 'cancel' | 'remove', friendshipId: Id<'friendships'>) {
    return await this.client!.mutation(api.friends[kind], { sessionToken: this.requireToken(), friendshipId });
  }
  public async pinBinder(binderId: Id<'binders'>, on: boolean) {
    return await this.client!.mutation(api.binders.pin, { sessionToken: this.requireToken(), binderId, on });
  }

  /** Retours du labo → serveur (une ligne par navigateur, mise à jour à chaque envoi). */
  public async pushLabFeedback(args: {
    clientId: string;
    tester: string;
    entries: Array<{ id: string; title: string; category: string; vote: number; note: string; updatedAt?: string | null }>;
    meta: { backend?: string; userAgent?: string; quality?: string; dpr?: number };
  }) {
    // (adresse relue dans import.meta.env, constante au build : sans serveur — comparateur /miroir/ — ce code et la
    // bibliothèque Convex disparaissent du build)
    const url = (import.meta.env.VITE_CONVEX_URL as string | undefined)?.trim();
    if (!url) throw new Error('Serveur non configuré (VITE_CONVEX_URL)');
    if (!this.client && this.lazyUrl) this.client = new ConvexClient(url);
    if (!this.client) throw new Error('Serveur non configuré (VITE_CONVEX_URL)');
    return await this.client.mutation(api.labFeedback.submit, { ...args, sessionToken: this.sessionToken ?? undefined });
  }

  public get loggedIn(): boolean {
    return !!this.sessionToken && !!this.state.user;
  }

  // ─────────────────────────────── accès génériques (économie, jeux : src/game/ecoOnline.ts)
  /** Mutation avec le jeton de session ajouté. */
  public async call<F extends FunctionReference<'mutation'>>(fn: F, args: Omit<F['_args'], 'sessionToken'>): Promise<F['_returnType']> {
    return await this.client!.mutation(fn, { ...args, sessionToken: this.requireToken() } as F['_args']);
  }

  /** Mutation publique (sans session) : clic sur un lien d'invitation. */
  public async publicCall<F extends FunctionReference<'mutation'>>(fn: F, args: F['_args']): Promise<F['_returnType']> {
    if (!this.client) throw new Error('Serveur non configuré');
    return await this.client.mutation(fn, args);
  }

  /** Lecture ponctuelle (jeton ajouté s'il y en a un). */
  public async ask<F extends FunctionReference<'query'>>(fn: F, args: Omit<F['_args'], 'sessionToken'>, withToken = true): Promise<F['_returnType']> {
    if (!this.client) throw new Error('Serveur non configuré');
    return await this.client.query(fn, (withToken && this.sessionToken ? { ...args, sessionToken: this.sessionToken } : args) as F['_args']);
  }

  /** Abonnement temps réel ; renvoie de quoi se désabonner. */
  public watch<F extends FunctionReference<'query'>>(fn: F, args: Omit<F['_args'], 'sessionToken'>, cb: (v: F['_returnType']) => void, withToken = true, onError?: (e: Error) => void): () => void {
    if (!this.client) return () => {};
    const a = (withToken && this.sessionToken ? { ...args, sessionToken: this.sessionToken } : args) as F['_args'];
    return this.client.onUpdate(fn, a, cb, onError);
  }
}

/** Id d'appareil (tiré une fois, gardé dans le navigateur) : signal anti-abus « deux comptes sur le même appareil ». */
export function deviceId(): string | undefined {
  try {
    let id = localStorage.getItem('bebou.device');
    if (!id) {
      id = (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`).toLowerCase();
      localStorage.setItem('bebou.device', id);
    }
    return id;
  } catch {
    return undefined;
  }
}

export const net = new GameNetClient();
