import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';
// (audit perf V3 n°10) pas './cardsCatalog' : il charge tout le catalogue, et `schema` est importé par d'autres modules
import { packKindValidator, rarityValidator } from './cardRarity';

export const rolledCardValidator = v.object({
  cardId: v.string(),
  cardName: v.string(),
  rarity: rarityValidator,
  foilSeed: v.number(),
  mintNumber: v.number(),
  isNew: v.boolean(),
  /** thème de la carte (absent sur les packs ouverts avant les boosters par thème) */
  themeId: v.optional(v.string()),
  /** sous-thème de la carte (pokemon, lol, mcu…) */
  subthemeId: v.optional(v.string()),
});

export const missionsValidator = v.object({
  day: v.string(),
  rerolled: v.boolean(),
  bonusClaimed: v.boolean(),
  list: v.array(
    v.object({
      id: v.string(),
      kind: v.string(),
      param: v.optional(v.string()),
      target: v.number(),
      progress: v.number(),
      reward: v.number(),
      claimed: v.boolean(),
    }),
  ),
});

/** Cartes misées (side pot, roulette) : (carte, rareté) × exemplaires, avec le meilleur n° d'impression du joueur. */
export const stakeCardValidator = v.object({ cardId: v.string(), rarity: rarityValidator, count: v.number() });
export const stakeValidator = v.object({ coins: v.number(), cards: v.array(stakeCardValidator) });
export const packChoiceValidator = v.object({ kind: v.union(v.literal('theme'), v.literal('bebou')), themeId: v.optional(v.string()) });
/** (version anglaise, lot 4) paramètres d'un message stocké (src/core/msgs.ts) */
export const msgParamsValidator = v.record(v.string(), v.union(v.string(), v.number(), v.array(v.string())));
/** Carte tirée dans un jeu (Pack Battle, Battle Royale) ou offerte par le site (roulette). */
export const gameCardValidator = v.object({ cardId: v.string(), cardName: v.string(), rarity: rarityValidator, mintNumber: v.number(), foilSeed: v.number() });

export const econValidator = v.object({
  earned: v.number(),
  burned: v.number(),
  gamesPlayed: v.number(),
  gamesWon: v.number(),
  rouletteWins: v.number(),
  calendarDay: v.optional(v.string()),
  shopDay: v.optional(v.string()),
  shopBought: v.optional(v.number()),
  /** (v2.1.39) Forge dégressive : jour (Paris) et valeur de Forge + pièces d'ouverture comptées ce jour-là */
  forgeDay: v.optional(v.string()),
  forgeRaw: v.optional(v.number()),
  completions: v.array(v.string()),
  achievements: v.array(v.string()),
});

export const weeklyValidator = v.object({
  week: v.string(),
  list: v.array(v.object({ id: v.string(), kind: v.string(), target: v.number(), progress: v.number(), reward: v.number(), claimed: v.boolean() })),
});

export default defineSchema({
  /**
   * 20-friend user accounts (authenticated via Discord OAuth2).
   */
  users: defineTable({
    discordId: v.string(),
    username: v.string(),
    displayName: v.string(),
    avatarUrl: v.optional(v.string()),
    packBalance: v.number(),
    lastDailyClaimAt: v.number(),
    /** départ du booster en cours de recharge (1 toutes les 5 min, 15 max — src/core/packRegen.ts). Absent = lastSeenAt. */
    packRegenAt: v.optional(v.number()),
    totalPacksOpened: v.number(),
    lastSeenAt: v.number(),
    statusText: v.optional(v.string()),
    /** missions du jour (src/core/missions.ts) — absent tant que le joueur n'a pas progressé aujourd'hui */
    missions: v.optional(missionsValidator),
    /** vitrine du profil : jusqu'à 6 cartes choisies (vide = ses meilleures cartes, automatiquement) */
    showcase: v.optional(v.array(v.object({ cardId: v.string(), rarity: rarityValidator }))),
    /** (version anglaise) langue EFFECTIVE du joueur, envoyée par le client : push et messages privés Discord. Absente = français */
    lang: v.optional(v.union(v.literal('fr'), v.literal('en'))),
    /** (version anglaise) cette langue est un choix manuel : ses autres appareils la reprennent */
    langSet: v.optional(v.boolean()),
    /** notifications push (V2) : types voulus (absent = tout), et le job programmé « réserve pleine » (pour l'annuler) */
    notifPrefs: v.optional(v.array(v.string())),
    notifFullJob: v.optional(v.id('_scheduled_functions')),
    /** (audit 12/11, S11) ce que vise ce job (« instant:réserve:départ ») : identique → on ne le reprogramme pas */
    notifFullKey: v.optional(v.string()),
    /** petite devise affichée sur le profil */
    bio: v.optional(v.string()),
    /** (05/12, Hugo) « Je cherche » : UN album (sous-thème) affiché sur le profil */
    seekSub: v.optional(v.string()),
    /** pity 6★ : boosters d'affilée sans Mythique (src/core/pity.ts) — absent = 0 */
    pityCount: v.optional(v.number()),
    /**
     * (V3, piste Convex 9) pity AFFICHÉ tant qu'un booster scellé d'avance n'est pas ouvert : `raw` = pityCount juste
     * après ce scellage ; tant que pityCount vaut `raw`, le joueur voit `shown` (anti-spoil : une 6★ d'avance ne se devine pas)
     */
    pityHold: v.optional(v.object({ raw: v.number(), shown: v.number() })),
    /** (V3, piste Convex 9) boosters de la réserve normale déjà scellés d'avance (réservés, débités à leur ouverture) */
    packAhead: v.optional(v.number()),
    /**
     * (V3, packs événement) réserve propre du booster d'événement (src/core/events.ts, eventRegen) : événement, réserve
     * stockée, départ de la recharge (1 / h), boosters scellés d'avance. Absent ou autre id : réserve neuve.
     */
    ev: v.optional(v.object({ id: v.id('packEvents'), n: v.number(), at: v.number(), ahead: v.optional(v.number()) })),
    /** « envies » : ids de cartes marquées (fiche booster, échanges) */
    wishlist: v.optional(v.array(v.string())),
    /** (v2.1) familles voulues : `s:<sous-thème>` ou `g:<groupe>` (src/core/wishFams.ts), 10 au plus */
    wishFams: v.optional(v.array(v.string())),
    /** (refonte des échanges 11/11, convex/deals.ts) cartes PROTÉGÉES : leurs doublons ne sont jamais proposés (absent = aucune) */
    tradeProtected: v.optional(v.array(v.string())),
    /** série de connexion (src/core/streak.ts) */
    // (05/12) `coinDay` : pièces du jour réclamées ; `owed` : boosters d'un cycle fini gardés après une série cassée
    streak: v.optional(v.object({ count: v.number(), day: v.string(), rewardedAt: v.number(), coinDay: v.optional(v.string()), owed: v.optional(v.number()) })),
    /** pochettes de sous-thème choisies à la main (vue Albums) : sous-thème → carte épinglée */
    covers: v.optional(v.record(v.string(), v.string())),
    /** cosmétiques du profil (src/core/cosmetics.ts) : bannière, cadre d'avatar, titre, badges — tout se débloque en jouant */
    cosmetics: v.optional(v.object({ nameColor: v.optional(v.string()), avatarPos: v.optional(v.string()), bannerPos: v.optional(v.string()), banner: v.optional(v.string()), frame: v.optional(v.string()), title: v.optional(v.string()), badges: v.optional(v.array(v.string())), accent: v.optional(v.string()), vitrine: v.optional(v.string()), vitrineColor: v.optional(v.string()),
      /** (14/11, refonte de la personnalisation) fond du profil et style d'écriture du titre (src/core/cosmetics.ts : BACKGROUNDS, TITLE_STYLES) */
      background: v.optional(v.string()), titleStyle: v.optional(v.string()),
      /** (11/11, chantier ouvertures-saisons) animation d'ouverture choisie (src/core/cosmetics.ts, OPENINGS) — absente : la déchirure */
      opening: v.optional(v.string()),
      /** (v2.1.13) animation de profil (src/core/cosmetics.ts, PROFILE_FX) — absente : aucune */
      pfx: v.optional(v.string()) })),
    /** photo de profil / bannière importées par le joueur (GIF animé ou image, ≤ 2 Mo, convex/profiles.ts) — sinon l'avatar Discord */
    avatarMedia: v.optional(v.id('_storage')),
    /** (v2.1.18) quand une photo est importée, `avatarUrl` (lu par tous les écrans) porte son adresse ; la photo Discord attend ici */
    avatarDiscord: v.optional(v.string()),
    bannerMedia: v.optional(v.id('_storage')),
    /** compteurs (classement, déblocages) */
    totalTrades: v.optional(v.number()),
    totalContracts: v.optional(v.number()),
    /** ÉCONOMIE (src/core/economy.ts) : pièces — 100 % virtuelles, jamais échangeables contre des cartes */
    coins: v.optional(v.number()),
    /** compteurs de l'économie : gains, brûlages, parties, primes de complétion et succès déjà payés, calendrier */
    econ: v.optional(econValidator),
    /** missions de la semaine (src/core/weekly.ts) */
    weekly: v.optional(weeklyValidator),
    /** panneau admin (alertes anti-abus) : `npx convex run admin:setAdmin '{"name":"tom"}'` */
    isAdmin: v.optional(v.boolean()),
    /** modérateur des suggestions (retours 06/11 : Hugo et Tom) — reçoit et traite la file, sans les autres droits admin */
    isModerator: v.optional(v.boolean()),
    /** (retours live 6, C15) a déjà été n°1 du classement (complétion) : débloque le titre « Numéro un » */
    wasTop: v.optional(v.boolean()),
    /** (11/11, chantier ouvertures-saisons — convex/seasons.ts) saisons finies dans les 3 premiers / à la 1re place */
    seasonPodiums: v.optional(v.number()),
    seasonWins: v.optional(v.number()),
    /** (25/11) saison 0 : 1 = fini dans le top 3 / au moins 100 boosters ouverts pendant la saison (titres) */
    season0Top: v.optional(v.number()),
    season0Player: v.optional(v.number()),
    /** appareils vus (id tiré au hasard et gardé dans le navigateur) : signal « deux comptes sur le même appareil » */
    devices: v.optional(v.array(v.string())),
    /** PARRAINAGE (retours live 02, §10 — convex/referrals.ts) : mon code d'invitation (lien `?ref=CODE`) */
    refCode: v.optional(v.string()),
    /** mon parrain (le joueur dont j'ai suivi le lien) */
    referredBy: v.optional(v.id('users')),
    referredAt: v.optional(v.number()),
    /** appareil depuis lequel j'ai rejoint via le lien (alerte admin si c'est celui du parrain) */
    referredDevice: v.optional(v.string()),
    /** le parrain a reçu ses 10 boosters (mes 10 premiers boosters ouverts) */
    referralPaid: v.optional(v.boolean()),
    /**
     * COMPTE SANS DISCORD (ouverture 07/11, convex/pwAuth.ts) : `discordId` vaut alors « pw:<pseudo en minuscules> » ;
     * mot de passe haché (scrypt, sel propre au compte), jamais en clair. Essais ratés : verrou de 10 min après 8.
     */
    pwHash: v.optional(v.string()),
    pwFails: v.optional(v.number()),
    pwLockUntil: v.optional(v.number()),
    /** (ouverture 07/11) recharge des boosters ×2 jusqu'à cet instant (24 h après l'arrivée — src/core/packRegen.ts) */
    regenBoostUntil: v.optional(v.number()),
    /** (V2, bulles) dernier événement de l'espace Jeux pour ce joueur (défi reçu, partie jouée, tirage de roulette) :
     *  le client compare à sa dernière visite de #/jeux (pastille de l'onglet). Écrit avec ce qui touche déjà le joueur. */
    gamesNoticeAt: v.optional(v.number()),
    /** (V2, bulles) dernier événement de parrainage (filleul inscrit, parrainage payé) : pastille de l'onglet Amis */
    referralNoticeAt: v.optional(v.number()),
    /** (ouverture 07/11) BANNI (admin:ban) : sessions fermées, reconnexion refusée, caché des listes, place libérée */
    bannedAt: v.optional(v.number()),
    banReason: v.optional(v.string()),
    /** (ouverture 07/11) visite guidée automatique déjà jouée (une seule fois par compte — views/guide.ts) */
    guideSeenAt: v.optional(v.number()),
    /** (13/11) tour des nouveautés V2 déjà joué (joueurs d'avant la V2 — views/guide.ts, armV2Tour) */
    v2TourSeenAt: v.optional(v.number()),
    /** (30/11) tour des nouveautés V3 déjà joué (views/guide.ts, armV3Tour) */
    v3TourSeenAt: v.optional(v.number()),
    /** (15/11) amené d'office, une fois, à « Personnaliser mon profil » (src/game/atelierOnce.ts) ; absent = pas encore */
    atelierSeenAt: v.optional(v.number()),
    /** (20/11, convex/avent.ts) CALENDRIER DE L'AVENT : cases ouvertes, par année (« 2026 » → [1, 2, 5]) ; absent = aucune */
    advent: v.optional(v.record(v.string(), v.array(v.number()))),
    /** (20/11) GOD PACKS offerts en attente (case 24 de l'Avent) : le prochain booster scellé en est un (convex/packs.ts) */
    godPacks: v.optional(v.number()),
    /** (18/12) God pack du Nouvel An déjà reçu : année (2027) — le premier booster ouvert de l'année en est un (convex/packs.ts) */
    nyGod: v.optional(v.number()),
    /**
     * (18/12, Hugo) CHANCE, comptée depuis le patch v3.0.37 : boosters comptés `p`, 6★ / 5★ réellement tirées (`n6`, `n5`)
     * et celles que les vrais taux promettaient (`e6`, `e5`, src/core/luck.ts). Tenue au dévoilement d'un booster
     * (convex/packs.ts, revealOne) ; classement « Chance » des Succès (ligne de classement, convex/profiles.ts).
     */
    luck: v.optional(v.object({ p: v.number(), n6: v.number(), e6: v.number(), n5: v.number(), e5: v.number() })),
    /**
     * (20/11, convex/abo.ts) ABONNEMENT : actif jusqu'à `subUntil` (activé à la main par l'équipe après un paiement Wero) ;
     * `subSince` : premier mois ; `subAskAt` : le joueur a déclaré avoir payé (en attente d'activation) ; `subRemindJob` :
     * le rappel programmé 5 jours avant la fin (pour l'annuler quand la date change).
     */
    subUntil: v.optional(v.number()),
    /** (25/11, V3) jour de Paris (AAAA-MM-JJ) de la dernière mise gratuite à la roulette d'un abonné (convex/games.ts) */
    rouletteFreeDay: v.optional(v.string()),
    subSince: v.optional(v.number()),
    subAskAt: v.optional(v.number()),
    subRemindJob: v.optional(v.id('_scheduled_functions')),
    /** MP de bienvenue du bot Discord (lien de parrainage) déjà tenté : une seule fois, à la première connexion */
    welcomeDmAt: v.optional(v.number()),
  })
    .index('by_discordId', ['discordId'])
    .index('by_lastSeenAt', ['lastSeenAt'])
    .index('by_refCode', ['refCode'])
    .index('by_referredBy', ['referredBy']),

  /**
   * Réglages du site (ouverture 07/11, convex/launch.ts) — une ligne par clé : `launch` = heure d'ouverture (compte à
   * rebours), dernière remise à zéro (le site nettoie alors son stockage local) et bilan de la remise à zéro.
   */
  appConfig: defineTable({
    key: v.string(),
    launchAt: v.optional(v.number()),
    resetAt: v.optional(v.number()),
    lastReset: v.optional(v.any()),
    /** (20/11) clé `abo` : à qui envoyer le paiement Wero (numéro ou nom, saisi dans le dashboard — jamais dans le code) */
    weroTo: v.optional(v.string()),
  }).index('by_key', ['key']),

  /** Clics sur les liens d'invitation : un par appareil et par code (le compteur « X personnes ont cliqué »). */
  referralClicks: defineTable({
    code: v.string(),
    referrerId: v.id('users'),
    device: v.string(),
    at: v.number(),
  })
    .index('by_code_device', ['code', 'device'])
    .index('by_referrer', ['referrerId']),

  /**
   * Fichiers importés pour le profil (photo / bannière, convex/profiles.ts) : à qui appartient chaque fichier stocké —
   * un joueur ne peut ni afficher ni faire supprimer le fichier d'un autre en recopiant son identifiant.
   */
  profileMedia: defineTable({
    storageId: v.id('_storage'),
    userId: v.id('users'),
    kind: v.union(v.literal('avatar'), v.literal('banner')),
    createdAt: v.number(),
  }).index('by_storage', ['storageId']),

  /**
   * Lightweight session tokens issued by Convex Discord OAuth callback.
   */
  sessions: defineTable({
    token: v.string(),
    userId: v.id('users'),
    expiresAt: v.number(),
    createdAt: v.number(),
  })
    .index('by_token', ['token'])
    .index('by_userId', ['userId']),

  /**
   * Pre-rolled ("sealed") and opened ("revealed") boosters.
   * Rolling happens as soon as the booster is placed on the 3D stage so
   * tearing (002), light leak (003), and fan flip (013) run at 0ms GPU latency,
   * while friends only see the pull once status flips to "revealed".
   */
  packOpens: defineTable({
    userId: v.id('users'),
    status: v.union(v.literal('sealed'), v.literal('revealed')),
    maxRarity: rarityValidator,
    cards: v.array(rolledCardValidator),
    /** booster d'un thème ou bébou pack (absent = ancien pack, traité comme un bébou pack) */
    packKind: v.optional(packKindValidator),
    /** thème du booster (packKind 'theme') */
    themeId: v.optional(v.string()),
    /** pièces gagnées à l'ouverture (tirées avec le booster, créditées au dévoilement) */
    coins: v.optional(v.number()),
    /** (08/11) god pack (1 sur 1 000) : toutes les cartes 4★+, au moins une 5★ et une 6★ — animation dédiée */
    god: v.optional(v.boolean()),
    /** (11/11, événements limités) booster du moment : l'événement et son nom au moment du tirage (packKind 'theme', sans themeId) */
    eventId: v.optional(v.id('packEvents')),
    eventName: v.optional(v.string()),
    /**
     * (V3, piste Convex 9) scellé d'avance par `openPack` (le booster suivant du même type) : RÉSERVÉ dans la réserve,
     * débité à son ouverture ; jamais jeté (anti-reroll), rendu à la prochaine ouverture de ce type
     */
    ahead: v.optional(v.boolean()),
    /** (18/12, chance) 6★ (`m`) et 5★ (`l`) que les vrais taux de CE booster promettaient — absent : booster offert (god pack de l'Avent, du Nouvel An), pas compté */
    ex: v.optional(v.object({ m: v.number(), l: v.number() })),
    createdAt: v.number(),
    revealedAt: v.optional(v.number()),
  })
    .index('by_user_status', ['userId', 'status'])
    // (v2.1.24, coût Convex) `by_userId` retiré : doublon de `by_user_status` (≈ 28 Mo de stockage)
    // (audit 12/11, A8-08) les boosters encore scellés, sans parcourir la table (convex/migrations.ts)
    .index('by_status', ['status']),

  /**
   * (audit 12/11, A8-08) tampon « déjà appliqué » des migrations relancées à chaque mise en ligne : la signature de
   * leur entrée (étoiles du catalogue, liste des cartes supprimées), la date du dernier passage complet, et si les
   * boosters scellés à ce moment-là étaient tous à jour (`clean`).
   */
  migStamps: defineTable({ key: v.string(), sig: v.string(), at: v.number(), clean: v.boolean(), runs: v.optional(v.number()) }).index('by_key', ['key']),

  /**
   * (v2.1.32, coût Convex, piste 7) les derniers gros tirages (5★ et plus) en UN petit document, tenu à jour à chaque
   * insertion dans le fil (convex/feed.ts, `pushBigPull`) : `feed.bigPulls`, abonnée chez chaque joueur et relancée à
   * chaque gros tirage de n'importe qui, lit ce document au lieu de 30 lignes du fil. Un seul document (`key` 'big').
   */
  bigPullsDigest: defineTable({
    key: v.string(),
    rows: v.array(
      v.object({
        _id: v.id('activityFeed'),
        userId: v.id('users'),
        displayName: v.string(),
        avatarUrl: v.optional(v.string()),
        cardId: v.string(),
        cardName: v.optional(v.string()),
        rarity: rarityValidator,
        mintNumber: v.optional(v.number()),
        createdAt: v.number(),
        /** (16/12) gagnée en Battle (marque « BATTLE » dans Gros tirages) */
        via: v.optional(v.literal('battle')),
      }),
    ),
  }).index('by_key', ['key']),

  /**
   * Player card collection (powers the 019-binder BatchedMesh & trading).
   */
  inventory: defineTable({
    userId: v.id('users'),
    cardId: v.string(),
    rarity: rarityValidator,
    count: v.number(),
    bestMintNumber: v.number(),
    foilSeed: v.number(),
    firstPulledAt: v.number(),
    lastPulledAt: v.number(),
    /**
     * (V2 fluidité) instant de la dernière écriture de la ligne (convex/invRev.ts) : le client suit sa collection PAR
     * DIFFÉRENCE (`inventory.mineSince`) au lieu de la recevoir en entier à chaque booster. Absent sur les lignes jamais
     * réécrites depuis : elles arrivent par la lecture complète du démarrage. Aucune migration nécessaire.
     */
    rev: v.optional(v.number()),
  })
    // (v2.1.24, coût Convex) `by_user` retiré : doublon de `by_user_card_rarity` (même préfixe ; collection entière :
    // `invOf` dans convex/inventory.ts). Chaque index est une copie de la table (≈ 31 Mo) réécrite à chaque écriture.
    .index('by_user_card_rarity', ['userId', 'cardId', 'rarity'])
    .index('by_card_rarity', ['cardId', 'rarity'])
    .index('by_user_rev', ['userId', 'rev'])
    // (audit 12/11, A7-21) les cartes d'un joueur d'une étoile donnée (contrepartie d'un échange en un toucher)
    .index('by_user_rarity', ['userId', 'rarity']),

  /**
   * (V2 fluidité) trace d'une ligne d'inventaire supprimée (dernier exemplaire donné, vendu, misé) : le client qui suit
   * sa collection par différence l'efface aussi. Une ligne par suppression, rien d'autre.
   */
  invGone: defineTable({
    userId: v.id('users'),
    cardId: v.string(),
    rarity: rarityValidator,
    rev: v.number(),
    /** (26/11, classement par différence — convex/rankInc.ts) `_creationTime` de la ligne supprimée. Absent avant le 26/11. */
    born: v.optional(v.number()),
  }).index('by_user_rev', ['userId', 'rev']),

  /**
   * Global sequential serial counter (#1, #2, #3...) per (cardId, rarity).
   */
  cardMints: defineTable({
    cardId: v.string(),
    rarity: rarityValidator,
    lastMintNumber: v.number(),
  }).index('by_card_rarity', ['cardId', 'rarity']),

  /**
   * Classeurs perso : nommés librement, une carte peut être dans plusieurs, ordre manuel, couverture choisie,
   * un seul épinglé (affiché sur le profil, visible des potes).
   */
  binders: defineTable({
    userId: v.id('users'),
    name: v.string(),
    cards: v.array(v.object({ cardId: v.string(), rarity: rarityValidator })),
    coverCardId: v.optional(v.string()),
    pinned: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_user', ['userId'])
    .index('by_user_pinned', ['userId', 'pinned']),

  /**
   * Peer-to-peer card trades between friends.
   */
  trades: defineTable({
    fromUserId: v.id('users'),
    toUserId: v.id('users'),
    offered: v.array(
      v.object({
        cardId: v.string(),
        rarity: rarityValidator,
        count: v.number(),
      }),
    ),
    requested: v.array(
      v.object({
        cardId: v.string(),
        rarity: rarityValidator,
        count: v.number(),
      }),
    ),
    status: v.union(
      v.literal('pending'),
      v.literal('accepted'),
      v.literal('declined'),
      v.literal('cancelled'),
      /** contre-proposé : remplacé par un nouvel échange (`counteredBy`) envoyé par le destinataire */
      v.literal('countered'),
    ),
    /** petit mot joint à la proposition */
    note: v.optional(v.string()),
    /** contre-proposition : l'échange qu'elle remplace */
    counterOf: v.optional(v.id('trades')),
    counteredBy: v.optional(v.id('trades')),
    /** conclu depuis le TABLEAU D'OFFRES (retours live 02, lot T — convex/listings.ts) : l'annonce d'origine */
    listingId: v.optional(v.id('listings')),
    /** (refonte des échanges 11/11, convex/deals.ts) demande en un toucher : 1 carte contre 1 de même étoile ; le
     *  destinataire peut « choisir autre chose » parmi les doublons proposables du demandeur */
    quick: v.optional(v.boolean()),
    /** (14/12) `cancelled` par le temps : sans réponse au bout de TRADE_TTL_MS (src/core/deals.ts) */
    expired: v.optional(v.boolean()),
    createdAt: v.number(),
    resolvedAt: v.optional(v.number()),
  })
    .index('by_status_created', ['status', 'createdAt'])
    .index('by_toUser_status', ['toUserId', 'status'])
    .index('by_fromUser_status', ['fromUserId', 'status']),

  /**
   * Retours des testeurs du labo (une ligne par navigateur, mise à jour à chaque envoi). Cf. convex/labFeedback.ts.
   */
  labFeedback: defineTable({
    clientId: v.string(),
    tester: v.string(),
    discordName: v.optional(v.string()),
    entries: v.array(
      v.object({
        id: v.string(),
        title: v.string(),
        category: v.string(),
        vote: v.number(),
        note: v.string(),
        updatedAt: v.optional(v.union(v.string(), v.null())),
      }),
    ),
    meta: v.object({
      backend: v.optional(v.string()),
      userAgent: v.optional(v.string()),
      quality: v.optional(v.string()),
      dpr: v.optional(v.number()),
    }),
    sends: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_clientId', ['clientId'])
    .index('by_updatedAt', ['updatedAt']),

  /**
   * Real-time global activity feed (Rare+ pulls, Mythics, trades, new friends).
   */
  /** (05/12, Hugo) albums finis : une ligne par joueur et album, pour n'annoncer la fin d'un album qu'une fois dans le fil */
  albumsDone: defineTable({ userId: v.id('users'), subId: v.string(), at: v.number() }).index('by_user_sub', ['userId', 'subId']),

  activityFeed: defineTable({
    userId: v.id('users'),
    displayName: v.string(),
    avatarUrl: v.optional(v.string()),
    kind: v.union(
      v.literal('pull'),
      v.literal('mythic_pull'),
      v.literal('secret_pull'),
      v.literal('trade'),
      v.literal('joined'),
      v.literal('contract'),
      /** résultat d'un jeu (Pack Battle, Battle Royale, roulette) */
      v.literal('game'),
    ),
    cardId: v.optional(v.string()),
    cardName: v.optional(v.string()),
    rarity: v.optional(rarityValidator),
    mintNumber: v.optional(v.number()),
    message: v.string(),
    createdAt: v.number(),
    /** (V2 fluidité, lot 4) vrai sur les tirages Légendaire / Mythique / Secrète : « Gros tirages » lit ces lignes par
     *  l'index `by_big` au lieu de parcourir les 400 dernières entrées du fil. Absent ailleurs. */
    big: v.optional(v.boolean()),
    /** (version anglaise, lot 4) code + paramètres de `message` (src/core/i18n/msgFr.ts) : le client le réécrit dans
     *  la langue du joueur. Absent sur les anciennes lignes non reconnues (migrations:i18nMessages). */
    msgKey: v.optional(v.string()),
    msgParams: v.optional(msgParamsValidator),
    /** (16/12) carte gagnée en Battle : marque « BATTLE » dans Gros tirages */
    via: v.optional(v.literal('battle')),
  })
    .index('by_createdAt', ['createdAt'])
    .index('by_userId', ['userId', 'createdAt'])
    .index('by_big', ['big', 'createdAt']),

  /** Journal des pièces (historique du portefeuille, contrôles admin). Montant positif = gain, négatif = dépense / mise. */
  coinTx: defineTable({
    userId: v.id('users'),
    amount: v.number(),
    /** calendar · mission · weekly · pack · burn · completion · achievement · duel · royale · roulette · admin */
    reason: v.string(),
    label: v.string(),
    createdAt: v.number(),
    /** (version anglaise, lot 4) code + paramètres de `label` (voir activityFeed.msgKey) */
    labelKey: v.optional(v.string()),
    labelParams: v.optional(msgParamsValidator),
  }).index('by_user', ['userId', 'createdAt']),

  /**
   * 1v1 PACK BATTLE (src/core/games.ts). sides[0] = créateur, sides[1] = adversaire (absent tant que personne n'a rejoint).
   * Les deux valident → verrouillage ferme : boosters, pièces et cartes débités, ouverture et résultat calculés d'un coup
   * côté serveur (une déconnexion n'y change rien), le client rejoue l'ouverture côte à côte.
   */
  duels: defineTable({
    creatorId: v.id('users'),
    /** invitation à un joueur précis (absent : ouvert à tous) */
    invitedId: v.optional(v.id('users')),
    status: v.union(v.literal('open'), v.literal('done'), v.literal('cancelled')),
    sides: v.array(
      v.object({
        userId: v.id('users'),
        name: v.string(),
        avatarUrl: v.optional(v.string()),
        packs: v.array(packChoiceValidator),
        stake: stakeValidator,
        ready: v.boolean(),
      }),
    ),
    result: v.optional(
      v.object({
        packs: v.array(v.array(v.array(gameCardValidator))),
        stars: v.array(v.number()),
        /** 0 / 1, absent = PUSH (égalité parfaite) */
        winner: v.optional(v.number()),
      }),
    ),
    createdAt: v.number(),
    resolvedAt: v.optional(v.number()),
  })
    .index('by_status', ['status', 'createdAt'])
    .index('by_creator', ['creatorId', 'createdAt']),

  /** PACK BATTLE ROYALE : 3 à 8 joueurs, 1 booster chacun ; lancée par le créateur (ou toute seule à 8). */
  royales: defineTable({
    creatorId: v.id('users'),
    status: v.union(v.literal('open'), v.literal('done'), v.literal('cancelled')),
    /** (08/11) boosters par joueur, identique pour tous (absent = 1 : parties d'avant) */
    packCount: v.optional(v.number()),
    players: v.array(v.object({ userId: v.id('users'), name: v.string(), avatarUrl: v.optional(v.string()), pack: packChoiceValidator })),
    result: v.optional(
      v.object({
        packs: v.array(v.array(gameCardValidator)),
        stars: v.array(v.number()),
        winners: v.array(v.number()),
        /** cartes reçues par chaque joueur (tout pour le gagnant ; partage au hasard entre ex æquo) */
        awarded: v.array(v.array(gameCardValidator)),
      }),
    ),
    createdAt: v.number(),
    resolvedAt: v.optional(v.number()),
  }).index('by_status', ['status', 'createdAt']),

  /**
   * (16/12) BATTLE : Pack Battle et Battle Royale fusionnés (convex/battles.ts, src/core/battle.ts). Mise en pièces
   * débitée en entrant ; départ quand c'est plein ou à `deadline` ; tout est tiré au départ, les joueurs regardent la
   * rediffusion quand ils veulent (`seenBy`).
   */
  battles: defineTable({
    creatorId: v.id('users'),
    status: v.union(v.literal('open'), v.literal('done'), v.literal('cancelled')),
    teams: v.number(),
    size: v.number(),
    packs: v.array(v.object({ kind: v.union(v.literal('theme'), v.literal('bebou')), themeId: v.optional(v.string()), eventId: v.optional(v.id('packEvents')) })),
    /** mise par joueur, en pièces */
    price: v.number(),
    friendsOnly: v.boolean(),
    deadline: v.number(),
    players: v.array(v.object({ userId: v.id('users'), name: v.string(), avatarUrl: v.optional(v.string()), team: v.number() })),
    result: v.optional(
      v.object({
        /** cartes[joueur][manche] = les cartes de son booster de cette manche */
        cards: v.array(v.array(v.array(gameCardValidator))),
        stars: v.array(v.number()),
        teamScore: v.array(v.number()),
        winners: v.array(v.number()),
        awarded: v.array(v.array(gameCardValidator)),
        /** (16/12) 6★ de l'équipe gagnante en attente du choix du meilleur (`by` = indice joueur), jusqu'à `until` */
        pick: v.optional(v.object({ by: v.number(), cards: v.array(gameCardValidator), until: v.number() })),
      }),
    ),
    /** joueurs qui ont vu la rediffusion (les autres voient « Ta battle est prête ») */
    seenBy: v.optional(v.array(v.id('users'))),
    createdAt: v.number(),
    resolvedAt: v.optional(v.number()),
  }).index('by_status', ['status', 'deadline']),

  /** (16/12) une ligne par joueur et par battle : « Mes battles » sans relire la table */
  /**
   * (16/12, Battle lot 4) CLASSEMENT des battles : une ligne par joueur, posée au départ de chaque battle
   * (convex/games.ts `resolveBattleDoc`) ; lue d'un coup par `battles.ranking` (≈ 50 lignes).
   * `best` = étoiles des cartes remportées dans une seule battle (le plus gros gain).
   */
  battleStats: defineTable({
    userId: v.id('users'),
    name: v.string(),
    avatarUrl: v.optional(v.string()),
    played: v.number(),
    wins: v.number(),
    best: v.number(),
    bestAt: v.optional(v.number()),
  })
    .index('by_user', ['userId'])
    .index('by_wins', ['wins'])
    .index('by_best', ['best']),
  battleEntries: defineTable({
    userId: v.id('users'),
    battleId: v.id('battles'),
    at: v.number(),
  }).index('by_user', ['userId', 'at']),

  /**
   * ROULETTE À CARTES : deux tirages par jour (10 h et 20 h, heure de Paris ; avant : un à 21 h). Le pot (pièces + cartes)
   * reste gelé jusqu'à ce qu'un numéro joué sorte ; sinon il passe au tirage suivant.
   */
  rouletteRounds: defineTable({
    /** étiquette du tirage (« 2026-11-04 · 10 h » ; ancien format : « 2026-11-04 », tirage unique de 21 h) */
    day: v.string(),
    /** instant du tirage (retours live 02 : 10 h et 20 h) — absent sur les anciens tirages de 21 h (100 numéros) */
    drawAt: v.optional(v.number()),
    status: v.union(v.literal('open'), v.literal('drawn')),
    /** report des tirages précédents sans gagnant */
    carriedCoins: v.number(),
    carriedCards: v.array(v.object({ cardId: v.string(), rarity: rarityValidator, count: v.number(), mintNumber: v.number() })),
    /** carte(s) offerte(s) par le site */
    houseCards: v.array(gameCardValidator),
    bets: v.array(
      v.object({
        userId: v.id('users'),
        name: v.string(),
        avatarUrl: v.optional(v.string()),
        numbers: v.array(v.number()),
        coins: v.number(),
        cards: v.array(v.object({ cardId: v.string(), rarity: rarityValidator, count: v.number(), mintNumber: v.number() })),
        /** (25/11, V3) mise gratuite du jour d'un abonné : rien au pot, peut gagner le pot */
        free: v.optional(v.boolean()),
        /** (23/11) couleur posée sur ses numéros (mise payée deux fois) : pot de secours si personne n'a le numéro exact */
        color: v.optional(v.union(v.literal('red'), v.literal('black'), v.literal('green'))),
        createdAt: v.number(),
      }),
    ),
    /**
     * (23/11) RETIRÉ (gardé pour les tirages du staging) — (20/11) MISES COULEUR (src/core/games.ts) : pari en pièces contre la maison, hors du pot, une par joueur et par
     * tirage. `paid` : pièces rendues au tirage (0 = perdu), posé par `drawRound`. Absent sur les anciens tirages.
     */
    colorBets: v.optional(
      v.array(v.object({ userId: v.id('users'), name: v.string(), color: v.union(v.literal('red'), v.literal('black'), v.literal('green')), coins: v.number(), createdAt: v.number(), paid: v.optional(v.number()) })),
    ),
    result: v.optional(v.object({ number: v.number(), winnerId: v.optional(v.id('users')), winnerName: v.optional(v.string()), potValue: v.number(), /** (23/11) gagné par la couleur (pot de secours) */ byColor: v.optional(v.boolean()) })),
    drawnAt: v.optional(v.number()),
    /** (13/11) notification « tirage dans 10 min » déjà envoyée pour cette manche */
    warned: v.optional(v.boolean()),
  })
    .index('by_day', ['day'])
    .index('by_status', ['status', 'day']),

  /** Flux de valeur entre joueurs (duels, royales, roulette, échanges) : détection d'abus sur 30 jours glissants. */
  valueFlows: defineTable({
    fromUserId: v.id('users'),
    toUserId: v.id('users'),
    value: v.number(),
    source: v.string(),
    createdAt: v.number(),
  }).index('by_createdAt', ['createdAt']),

  /** Décisions des admins sur une alerte (jamais de blocage automatique : tranchage manuel). */
  abuseReviews: defineTable({
    key: v.string(),
    verdict: v.union(v.literal('ok'), v.literal('watch')),
    note: v.optional(v.string()),
    byUserId: v.id('users'),
    at: v.number(),
  }).index('by_key', ['key']),

  /** AMIS (retours live 02, lot A2 — convex/friends.ts) : demande `pending` → `accepted` ; `declined` = anti-relance 24 h. */
  friendships: defineTable({
    requesterId: v.id('users'),
    addresseeId: v.id('users'),
    status: v.union(v.literal('pending'), v.literal('accepted'), v.literal('declined')),
    createdAt: v.number(),
    /** acceptée / refusée le… */
    respondedAt: v.optional(v.number()),
  })
    .index('by_requester', ['requesterId', 'status'])
    .index('by_addressee', ['addresseeId', 'status'])
    .index('by_pair', ['requesterId', 'addresseeId']),

  /**
   * MARCHÉ (retours Hugo 10/11 — convex/market.ts) : une carte mise en vente à PRIX FIXE en pièces (pas d'enchères).
   * La carte quitte l'inventaire du vendeur à la mise en vente (séquestre) : elle revient s'il retire l'annonce, part
   * chez l'acheteur sinon. Table nouvelle : rien ne change pour la V1.
   */
  market: defineTable({
    sellerId: v.id('users'),
    cardId: v.string(),
    rarity: rarityValidator,
    /** n° d'impression de l'exemplaire mis en vente (le meilleur du vendeur à ce moment) */
    mintNumber: v.number(),
    price: v.number(),
    status: v.union(v.literal('open'), v.literal('sold'), v.literal('cancelled')),
    createdAt: v.number(),
    buyerId: v.optional(v.id('users')),
    resolvedAt: v.optional(v.number()),
  })
    .index('by_status_created', ['status', 'createdAt'])
    .index('by_seller_status', ['sellerId', 'status'])
    .index('by_buyer', ['buyerId', 'resolvedAt'])
    /** (audit 12/11, décision 10) annonces d'UNE carte (fiche carte) sans relire les 300 dernières annonces */
    .index('by_card_status', ['cardId', 'status']),
  /**
   * (V3, C bis) ALERTE ACHETEUR — convex/market.ts : la dernière alerte « une carte que tu veux est en vente » envoyée à
   * `userId` pour une vente de `sellerId`. Une ligne par (acheteur, vendeur), réécrite : plafond anti-spam (1 par vendeur
   * et par heure) et pastille du Marché (`market:alerts`). Table nouvelle : rien ne change pour la V2.
   */
  wishAlerts: defineTable({
    userId: v.id('users'),
    sellerId: v.id('users'),
    at: v.number(),
    cardId: v.string(),
  }).index('by_user_seller', ['userId', 'sellerId']),

  /**
   * (V3) ENCHÈRES AU MARCHÉ (convex/auctions.ts, règles : src/core/auctions.ts) : UNE carte, mise à prix ≥ sa valeur
   * de Forge, clôture à 21 h (Paris) le jour d'échéance par la tâche programmée `auctions.closeTick`. La carte quitte
   * l'inventaire du vendeur à la mise en vente (séquestre, comme `market`) ; les pièces de l'enchérisseur en tête sont
   * prises à l'offre et rendues quand il est dépassé. Table nouvelle : rien ne change pour les anciens clients.
   */
  auctions: defineTable({
    sellerId: v.id('users'),
    /** noms recopiés à l'écriture : le tableau (abonné) ne lit QUE cette table, jamais `presence` (battement) ni `users` */
    sellerName: v.string(),
    sellerAvatar: v.optional(v.string()),
    bidderName: v.optional(v.string()),
    cardId: v.string(),
    rarity: rarityValidator,
    mintNumber: v.number(),
    startPrice: v.number(),
    /** offre en tête (absente : aucune offre) — ses pièces sont bloquées chez le marché */
    bid: v.optional(v.number()),
    bidderId: v.optional(v.id('users')),
    /** nombre d'offres reçues */
    bids: v.optional(v.number()),
    /** `open` · `sold` (gagnée) · `unsold` (close sans offre, carte rendue) · `cancelled` (retirée avant toute offre) */
    status: v.union(v.literal('open'), v.literal('sold'), v.literal('unsold'), v.literal('cancelled')),
    createdAt: v.number(),
    /** fin réelle (21 h Paris, ou plus tard si une offre de dernière minute l'a prolongée) */
    endsAt: v.number(),
    /** (28/11) prolongée par une offre des 5 dernières minutes : sa clôture est programmée (`closeAt`) */
    extended: v.optional(v.boolean()),
    resolvedAt: v.optional(v.number()),
  })
    /** tableau (ouvertes, la plus proche de la fin d'abord) et clôture (ouvertes échues) */
    .index('by_status_ends', ['status', 'endsAt'])
    /** mes enchères (places du marché, historique) */
    .index('by_seller_status', ['sellerId', 'status'])
    /** celles où je suis en tête / que j'ai gagnées */
    .index('by_bidder_status', ['bidderId', 'status']),

  /**
   * TABLEAU D'OFFRES (retours live 02, lot T — convex/listings.ts) : une ANNONCE = des cartes proposées (verrouillées
   * tant qu'elle est ouverte) + des cartes recherchées (indicatives) ; ouverte à TOUS les joueurs ; expire après 24/48 h.
   */
  listings: defineTable({
    userId: v.id('users'),
    items: v.array(v.object({ cardId: v.string(), rarity: rarityValidator, count: v.number() })),
    wanted: v.optional(v.array(v.object({ cardId: v.string(), rarity: rarityValidator }))),
    note: v.optional(v.string()),
    /** `open` (tant que expiresAt n'est pas passé) · `closed` (offre acceptée) · `cancelled` · `expired` */
    status: v.union(v.literal('open'), v.literal('closed'), v.literal('cancelled'), v.literal('expired')),
    createdAt: v.number(),
    expiresAt: v.number(),
    resolvedAt: v.optional(v.number()),
    acceptedOfferId: v.optional(v.id('listingOffers')),
  })
    .index('by_status_expires', ['status', 'expiresAt'])
    .index('by_user_status', ['userId', 'status']),

  /**
   * Offre d'un joueur sur une annonce : les cartes qu'il donne (verrouillées tant que l'offre est en cours) contre les
   * cartes de l'annonce. `countered` : l'auteur a répondu par une contre-offre (`counter`), à l'offrant de trancher.
   */
  listingOffers: defineTable({
    listingId: v.id('listings'),
    /** auteur de l'annonce (pastille « nouvelle offre ») */
    listingUserId: v.id('users'),
    fromUserId: v.id('users'),
    offered: v.array(v.object({ cardId: v.string(), rarity: rarityValidator, count: v.number() })),
    note: v.optional(v.string()),
    status: v.union(v.literal('pending'), v.literal('countered'), v.literal('accepted'), v.literal('declined'), v.literal('withdrawn'), v.literal('closed')),
    counter: v.optional(
      v.object({
        /** ce que l'auteur donne (une partie des cartes de l'annonce) */
        give: v.array(v.object({ cardId: v.string(), rarity: rarityValidator, count: v.number() })),
        /** ce que l'auteur demande à l'offrant */
        want: v.array(v.object({ cardId: v.string(), rarity: rarityValidator, count: v.number() })),
        note: v.optional(v.string()),
        at: v.number(),
      }),
    ),
    createdAt: v.number(),
    resolvedAt: v.optional(v.number()),
  })
    .index('by_listing', ['listingId', 'status'])
    .index('by_from_status', ['fromUserId', 'status'])
    .index('by_listingUser_status', ['listingUserId', 'status']),

  /**
   * SUGGESTIONS des joueurs (onglet Suggestions, 04/11) : bug (+ capture), design d'une carte (+ lien d'image proposé),
   * ajout de carte / série, autre. File admin : nouvelle → vue → acceptée / refusée → traitée (convex/suggestions.ts).
   */
  suggestions: defineTable({
    userId: v.id('users'),
    kind: v.union(v.literal('bug'), v.literal('design'), v.literal('ajout'), v.literal('autre')),
    text: v.string(),
    /** design : la carte concernée */
    cardId: v.optional(v.string()),
    /** design : lien vers l'image proposée à la place */
    imageUrl: v.optional(v.string()),
    /** bug / design : capture ou image envoyée */
    screenshot: v.optional(v.id('_storage')),
    /** ajout : catégorie (anime, joueur, jeu…) */
    category: v.optional(v.string()),
    status: v.union(v.literal('nouvelle'), v.literal('vue'), v.literal('acceptee'), v.literal('refusee'), v.literal('traitee')),
    adminNote: v.optional(v.string()),
    /** page, appareil (aide au diagnostic des bugs) */
    meta: v.optional(v.object({ page: v.optional(v.string()), ua: v.optional(v.string()) })),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_status', ['status', 'createdAt'])
    .index('by_user', ['userId', 'createdAt'])
    // (30/11) signalements d'une carte (réparateur d'images automatique : convex/imageAgent.ts)
    .index('by_card', ['cardId', 'status']),

  /**
   * (30/11) RÉPARATEUR D'IMAGES AUTOMATIQUE — convex/imageAgent.ts (file, mémoire) + convex/imageAgentRun.ts (agent Claude).
   * Une fiche par carte signalée (bouton 🖼 « Image à revoir ») : file d'attente, passages de l'agent, coût.
   * attente → encours → remplacee | gardee (image jugée bonne) | doute (rien touché, MP à Tom) | echec (erreur technique).
   */
  imageJobs: defineTable({
    cardId: v.string(),
    status: v.union(v.literal('attente'), v.literal('encours'), v.literal('remplacee'), v.literal('gardee'), v.literal('doute'), v.literal('echec')),
    /** signalements arrivés depuis le dernier passage de l'agent ; auteurs (20 derniers) */
    pending: v.number(),
    reporters: v.array(v.id('users')),
    /** passages de l'agent sur cette carte, remplacements automatiques faits */
    runs: v.number(),
    fixes: v.number(),
    /** pas avant (file d'attente, nouvel essai après une erreur passagère) */
    nextAt: v.number(),
    /** bail du passage en cours (un passage planté est repris par la tâche programmée) */
    leaseUntil: v.optional(v.number()),
    runStartedAt: v.optional(v.number()),
    /** erreurs passagères d'affilée (API saturée, réseau) : 4 → echec */
    retries: v.optional(v.number()),
    /** remplacement re-signalé à analyser (leçon) avant le prochain essai */
    reflectFix: v.optional(v.id('imageFixes')),
    /** consigne de Tom (fiche « Relancer ») */
    hint: v.optional(v.string()),
    diagnosis: v.optional(v.string()),
    note: v.optional(v.string()),
    /** (30/11, lanceur › Admin) ce que fait l'agent pendant le passage, en direct (« 🔎 Commons : … ») ; remis à zéro à chaque passage */
    steps: v.optional(v.array(v.string())),
    /** coût cumulé (dollars) */
    cost: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_card', ['cardId'])
    .index('by_status', ['status', 'nextAt']),

  /**
   * (30/11) Images posées par le réparateur. Le jeu les lit dans R2 (art/auto/fixes-<déploiement>.json, aucune lecture
   * Convex côté joueur) et ne les applique que si le catalogue a toujours `prev` pour la carte : une ré-illustration à la
   * main (Hugo, reillustrer.py) passe donc toujours devant.
   */
  imageFixes: defineTable({
    cardId: v.string(),
    /** chemins sous art/ (« auto/pop-x-a2611301630.jpg », « auto/thumbs/….webp ») et fichier du catalogue remplacé */
    file: v.string(),
    thumb: v.string(),
    prev: v.string(),
    /** 'c' image pleine, 'i' artwork détouré (fond transparent) */
    art: v.union(v.literal('c'), v.literal('i')),
    /** 'proposee' : préparée mais pas en ligne (source non reconnue, confiance moyenne) — Tom la publie d'un toucher */
    state: v.union(v.literal('active'), v.literal('confirmee'), v.literal('validee'), v.literal('resignalee'), v.literal('annulee'), v.literal('remplacee'), v.literal('proposee')),
    diagnosis: v.string(),
    rationale: v.string(),
    provenance: v.string(),
    source: v.string(),
    sourcePage: v.optional(v.string()),
    /** leçons suivies (renforcées si l'image tient, revues sinon) */
    lessons: v.array(v.id('imageLessons')),
    /** raison donnée par Tom (fiche) ou texte du joueur qui a re-signalé */
    feedback: v.optional(v.string()),
    cost: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_card', ['cardId', 'createdAt'])
    .index('by_state', ['state', 'createdAt']),

  /**
   * (30/11) MÉMOIRE du réparateur : leçons courtes, par portée ('tout', 'theme:sport', 'groupe:<id>', 'sub:<id>'),
   * pesées par l'expérience (+ quand une image tient, − quand elle est re-signalée ou annulée).
   */
  imageLessons: defineTable({
    text: v.string(),
    scope: v.string(),
    weight: v.number(),
    origin: v.union(v.literal('amorce'), v.literal('echec'), v.literal('annulation'), v.literal('verif'), v.literal('succes'), v.literal('consigne'), v.literal('fusion')),
    wins: v.number(),
    fails: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index('by_scope', ['scope', 'weight']),

  /** (30/11) état du réparateur (un seul document) : pause (crédits, clé), compteurs du jour et du mois, secret des liens */
  imageAgent: defineTable({
    pausedUntil: v.optional(v.number()),
    pauseReason: v.optional(v.string()),
    pauseNotified: v.optional(v.boolean()),
    day: v.string(),
    runsToday: v.number(),
    costToday: v.number(),
    month: v.string(),
    costMonth: v.number(),
    secret: v.string(),
    seeded: v.boolean(),
    lastConsolidated: v.optional(v.number()),
    /** index des remplacements dans R2 : version voulue / version publiée (la tâche de 15 min republie si en retard) */
    indexRev: v.optional(v.number()),
    indexPublished: v.optional(v.number()),
  }),

  /**
   * (V3, notifications) push « une fois par jour » déjà envoyés : une ligne par joueur, clé (`streak`, `daily`, …) et
   * jour de Paris. Sert de plafond (au plus 1 par clé et par jour) ; lignes de plus de 2 jours purgées par `push:remindTick`.
   */
  pushDaily: defineTable({
    userId: v.id('users'),
    key: v.string(),
    day: v.string(),
  })
    .index('by_user_key_day', ['userId', 'key', 'day'])
    .index('by_day', ['day']),

  /**
   * NOTIFICATIONS PUSH (V2) : un abonnement par appareil (navigateur), lié au joueur. `prefs` = ce que le joueur veut
   * recevoir (absent = tout). `failures` : échecs d'envoi consécutifs (abonnement retiré à 3, ou tout de suite sur 404 / 410).
   */
  pushSubs: defineTable({
    userId: v.id('users'),
    endpoint: v.string(),
    keys: v.object({ p256dh: v.string(), auth: v.string() }),
    ua: v.optional(v.string()),
    createdAt: v.number(),
    lastOkAt: v.optional(v.number()),
    failures: v.optional(v.number()),
  })
    .index('by_user', ['userId'])
    .index('by_endpoint', ['endpoint']),

  /**
   * SONDAGE « prochaines mises à jour » (v1.0.10, 10/11) : une réponse par joueur et par sondage (convex/survey.ts,
   * définition dans src/core/survey.ts). Table nouvelle : rien ne change pour le code d'avant le patch.
   */
  /** (v1.0.11) classement : une ligne par joueur, recalculée par profiles:refreshRanks (lire toutes les collections à
   *  chaque affichage dépassait la limite de Convex). `row` = la ligne telle que `profiles:leaderboard` la renvoie. */
  /** (audit perf 12/11, décision 10) index inversé des envies : qui veut cette carte ? (convex/wishes.ts) */
  wishes: defineTable({
    userId: v.id('users'),
    cardId: v.string(),
  })
    .index('by_card', ['cardId'])
    .index('by_user', ['userId', 'cardId']),
  /**
   * (audit perf 12/11, décision 8) carte publique d'un joueur, hors de son document (convex/presence.ts) : écrite par
   * le battement de cœur et les gestes de jeu, lue par la liste du club et « mes amis ». Une ligne par joueur.
   */
  presence: defineTable({
    userId: v.id('users'),
    lastSeenAt: v.number(),
    displayName: v.string(),
    username: v.string(),
    totalPacksOpened: v.number(),
    avatarUrl: v.optional(v.string()),
    statusText: v.optional(v.string()),
    bannedAt: v.optional(v.number()),
    /** (14/11, refonte de la personnalisation) ce que les listes montrent du profil : cadre, titre, écriture, couleur (chat, amis) */
    cos: v.optional(v.object({ frame: v.optional(v.string()), title: v.optional(v.string()), titleStyle: v.optional(v.string()), accent: v.optional(v.string()) })),
  })
    .index('by_user', ['userId'])
    // (revue 30/11) rappels push « missions / cadeau du jour » (convex/rappels.ts) : joueurs partis depuis 1 à 2 h
    .index('by_lastSeenAt', ['lastSeenAt']),
  rankRows: defineTable({
    userId: v.id('users'),
    row: v.any(),
    updatedAt: v.number(),
    /** (audit 12/11, S05) signature de ce dont dépend la ligne (profiles.ts, rankSigOf) : inchangée → pas de recalcul */
    sig: v.optional(v.string()),
    /** (audit 12/11, S05) statistiques complètes du joueur à cette signature (PlayerStats) : évite de relire sa collection */
    stats: v.optional(v.any()),
  }).index('by_user', ['userId']),
  /**
   * (v2.1.32, coût Convex, piste 8) ce que le cron du classement lit de chaque ligne (`rankRows`, ≈ 2 Ko) : sa date, sa
   * signature, et ses cartes différentes (titre « Numéro un ») — ≈ 0,15 Ko. Tenue par `saveRanks` et `refreshMyRank` ;
   * table vide (juste après la mise en ligne) : le cron relit `rankRows` et la remplit.
   */
  rankMeta: defineTable({
    userId: v.id('users'),
    rowId: v.id('rankRows'),
    updatedAt: v.number(),
    sig: v.optional(v.string()),
    hasStats: v.boolean(),
    uniques: v.number(),
  }).index('by_user', ['userId']),
  /**
   * (26/11, coût Convex) compteurs de collection d'un joueur pour le classement, tenus par différence (convex/rankInc.ts,
   * RankInc) : le cron ne relit plus la collection entière à chaque booster. À part de `rankRows` (lue en entier par
   * le classement et les saisons) pour ne pas l'alourdir. Une ligne par joueur.
   */
  rankInc: defineTable({
    userId: v.id('users'),
    inc: v.any(),
    at: v.number(),
  }).index('by_user', ['userId']),
  surveyAnswers: defineTable({
    userId: v.id('users'),
    surveyId: v.string(),
    universes: v.array(v.string()),
    features: v.array(v.string()),
    names: v.optional(v.string()),
    rating: v.optional(v.number()),
    comment: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index('by_user', ['userId', 'surveyId'])
    .index('by_survey', ['surveyId', 'createdAt']),

  /**
   * DROPS DISCORD (V2, 08/11) : un 6★ ou une secrète en attente de publication sur Discord (convex/dropShots.ts).
   * `storageId` = la carte peinte de face par le jeu du joueur ; `postedAt` = déjà publié (une seule fois).
   */
  dropShots: defineTable({
    userId: v.id('users'),
    displayName: v.string(),
    cardId: v.string(),
    cardName: v.string(),
    rarity: rarityValidator,
    mintNumber: v.number(),
    isNew: v.optional(v.boolean()),
    createdAt: v.number(),
    storageId: v.optional(v.id('_storage')),
    postedAt: v.optional(v.number()),
  }).index('by_user_card', ['userId', 'cardId', 'mintNumber']),

  /**
   * CHAT (V2, 10/11 — convex/chat.ts). `conv` = « general » (chat général) ou « dm:<idA>:<idB> » (ids triés). `n` = numéro d'ordre du
   * message dans sa conversation ; `touchedAt` = dernier changement (envoi, réaction, suppression) : le fil ouvert ne
   * relit que ce qui a bougé depuis T. Le nom de l'auteur est recopié (aucune lecture de `users` à l'affichage).
   */
  chatMessages: defineTable({
    conv: v.string(),
    n: v.number(),
    userId: v.id('users'),
    name: v.string(),
    text: v.string(),
    createdAt: v.number(),
    touchedAt: v.number(),
    card: v.optional(v.object({ cardId: v.string(), rarity: rarityValidator, mintNumber: v.optional(v.number()) })),
    reply: v.optional(v.object({ id: v.id('chatMessages'), name: v.string(), text: v.string() })),
    reacts: v.optional(v.array(v.object({ k: v.string(), by: v.array(v.id('users')) }))),
    mentions: v.optional(v.array(v.id('users'))),
    deletedAt: v.optional(v.number()),
    clientId: v.optional(v.string()),
  })
    .index('by_conv_created', ['conv', 'createdAt'])
    .index('by_conv_touched', ['conv', 'touchedAt']),

  /**
   * En-tête d'une conversation : compteur de messages, dernier message (aperçu), et pour un privé ses deux joueurs
   * (`a` < `b`), jusqu'où chacun a lu (`seenA` / `seenB`, pour les non-lus et « Vu ») et la dernière notification
   * envoyée à chacun. C'est tout ce que lit la pastille : jamais les messages.
   */
  chatConvs: defineTable({
    key: v.string(),
    a: v.optional(v.id('users')),
    b: v.optional(v.id('users')),
    n: v.number(),
    lastAt: v.number(),
    lastUserId: v.optional(v.id('users')),
    lastName: v.optional(v.string()),
    lastText: v.optional(v.string()),
    seenA: v.optional(v.number()),
    seenB: v.optional(v.number()),
    seenAtA: v.optional(v.number()),
    seenAtB: v.optional(v.number()),
    pushAtA: v.optional(v.number()),
    pushAtB: v.optional(v.number()),
    /** général : dernière notification « le chat général se réveille » */
    wakeAt: v.optional(v.number()),
  })
    .index('by_key', ['key'])
    .index('by_a', ['a'])
    .index('by_b', ['b']),

  /**
   * Ma ligne de chat (une par joueur, À PART de `users` : y écrire relancerait toutes les requêtes du joueur) :
   * jusqu'où j'ai lu le chat général, dernière mention reçue, conversations en sourdine, anti-rafale.
   */
  chatReads: defineTable({
    userId: v.id('users'),
    generalN: v.number(),
    generalAt: v.optional(v.number()),
    mentionN: v.optional(v.number()),
    muted: v.optional(v.array(v.string())),
    sentAt: v.optional(v.number()),
    burstStart: v.optional(v.number()),
    burstCount: v.optional(v.number()),
  }).index('by_user', ['userId']),

  /**
   * (V2, 10/11) DASHBOARD ADMIN (/admin/, convex/adminDash.ts) — journal de tout ce que Tom et Hugo font depuis le
   * dashboard (qui, quoi, sur qui). Table à part : le code d'avant ne la voit pas.
   */
  adminLog: defineTable({
    byUserId: v.id('users'),
    byName: v.string(),
    action: v.string(),
    target: v.optional(v.string()),
    detail: v.string(),
    at: v.number(),
  }).index('by_at', ['at']),

  /**
   * (V2, 10/11) CARTES À CORRIGER (dashboard admin) : la liste partagée de Tom et Hugo — photo à changer, nom, étoiles…
   * Remplie à la main ou depuis une suggestion « design » d'un joueur.
   */
  cardFixes: defineTable({
    cardId: v.string(),
    note: v.string(),
    imageUrl: v.optional(v.string()),
    /** (admin 30/11) photo envoyée depuis l'admin (téléphone) au lieu d'un lien ; retirée du stockage une fois la carte corrigée */
    imageStorageId: v.optional(v.id('_storage')),
    /** (admin 30/11) image regardée en aperçu puis validée : part au prochain patch (`scripts/images-validees.mjs`) */
    validatedAt: v.optional(v.number()),
    validatedBy: v.optional(v.string()),
    status: v.union(v.literal('afaire'), v.literal('fait')),
    suggestionId: v.optional(v.id('suggestions')),
    byName: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_status', ['status', 'updatedAt'])
    .index('by_card', ['cardId']),

  /**
   * (05/12, Hugo) « Design validé » dans le lanceur (Admin › 6★ tirés) : le dessin de la carte est bon, elle ne revient
   * plus dans la liste des tirages à retoucher, même tirée à nouveau. Une ligne par carte (quelques centaines au plus).
   */
  designOk: defineTable({
    cardId: v.string(),
    by: v.string(),
    at: v.number(),
  }).index('by_card', ['cardId']),

  /** (V2, 10/11) notes internes de l'équipe sur un joueur (dashboard admin) — jamais visibles du joueur. */
  playerNotes: defineTable({
    userId: v.id('users'),
    text: v.string(),
    byName: v.string(),
    at: v.number(),
  }).index('by_user', ['userId', 'at']),

  // ─────────────── (V2, 11/11) ÉVÉNEMENTS LIMITÉS — chantier « événements » (convex/events.ts, src/core/events.ts)
  /**
   * Un « booster du moment » : ouvrable seulement entre `startAt` et `endAt`. Contenu = sous-thèmes (ou `group:<id>`)
   * et / ou cartes une à une. Créé et réglé depuis le dashboard admin (Tom et Hugo). `startJob` / `endJob` : tâches
   * programmées au début (notification à tous, l'événement apparaît chez les joueurs) et à la fin (il disparaît).
   */
  packEvents: defineTable({
    name: v.string(),
    blurb: v.optional(v.string()),
    /** (version anglaise, lot 4) nom et phrase en anglais (dashboard) ; absents : le français s'affiche */
    nameEn: v.optional(v.string()),
    blurbEn: v.optional(v.string()),
    startAt: v.number(),
    endAt: v.number(),
    accent: v.string(),
    subthemes: v.array(v.string()),
    cards: v.array(v.string()),
    byName: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
    startJob: v.optional(v.id('_scheduled_functions')),
    endJob: v.optional(v.id('_scheduled_functions')),
    /** notification de début envoyée (une fois par événement) */
    notifiedAt: v.optional(v.number()),
    /** dernier passage d'une tâche (début / fin) : réécrire la ligne relance `events:current` chez tout le monde */
    tickAt: v.optional(v.number()),
  }).index('by_end', ['endAt']),

  // ───────────────────────────── (11/11) chantier « ouvertures-saisons » : SAISONS MENSUELLES du classement
  /**
   * Une saison = un mois (heure de Paris, clé « 2026-11 »). Une seule est `open` : `bases` garde, pour chaque joueur,
   * ses cartes différentes et ses boosters au début de la saison (score = cartes différentes gagnées depuis). À la fin
   * du mois, `convex/seasons.ts` (cron horaire) la fige : `results` (classement final, récompenses données), `podium`
   * (3 premiers, affichés dans Classement), puis ouvre la suivante. Rejouer le cron ne redonne rien (status `closed`).
   */
  seasons: defineTable({
    key: v.string(),
    status: v.union(v.literal('open'), v.literal('closed')),
    startAt: v.number(),
    closedAt: v.optional(v.number()),
    bases: v.array(v.object({ userId: v.id('users'), uniques: v.number(), packs: v.number() })),
    results: v.optional(v.array(v.object({ userId: v.id('users'), name: v.string(), avatarUrl: v.optional(v.string()), rank: v.number(), gained: v.number(), packs: v.number(), boosters: v.number(), god: v.optional(v.boolean()) }))),
  })
    .index('by_status', ['status'])
    .index('by_key', ['key']),
  /**
   * (30/11, demande de Tom) RÉCAP DE SAISON (« Wrapped » de la saison 0) : calculé une fois à la clôture
   * (convex/seasonRecap.ts), une ligne par joueur et par saison. `data` : SeasonRecap (src/core/seasonRecap.ts).
   * `seenAt` : montré d'office une fois (ensuite, depuis le profil). Table à part : rien n'est réécrit sur `users`.
   */
  seasonRecaps: defineTable({
    userId: v.id('users'),
    key: v.string(),
    data: v.any(),
    builtAt: v.number(),
    seenAt: v.optional(v.number()),
  })
    .index('by_user_key', ['userId', 'key'])
    .index('by_key', ['key']),

  // ═══════════════ chantier « défis + mini-jeu » (V2, 11/11) — tables nouvelles, rien ne change pour la V1
  /**
   * DÉFIS ENTRE AMIS (convex/challenges.ts, règles : src/core/defis.ts) : objectif mesuré par le serveur sur une durée,
   * mise facultative en pièces (la même pour tous) en séquestre jusqu'à la fin.
   */
  challenges: defineTable({
    creatorId: v.id('users'),
    kind: v.union(v.literal('first'), v.literal('new'), v.literal('stars')),
    /** « premier à » : rareté minimale à tirer */
    target: v.optional(rarityValidator),
    durationMs: v.number(),
    /** mise de chaque joueur, en pièces (0 = pour l'honneur) */
    stake: v.number(),
    status: v.union(v.literal('pending'), v.literal('live'), v.literal('done'), v.literal('cancelled')),
    players: v.array(
      v.object({
        userId: v.id('users'),
        name: v.string(),
        avatarUrl: v.optional(v.string()),
        /** invited : pas encore répondu · in : inscrit (mise en séquestre) · out : a refusé / pas répondu */
        state: v.union(v.literal('invited'), v.literal('in'), v.literal('out')),
        score: v.number(),
        /** dernier point marqué (affichage) */
        at: v.optional(v.number()),
      }),
    ),
    createdAt: v.number(),
    acceptBy: v.number(),
    startedAt: v.optional(v.number()),
    endsAt: v.optional(v.number()),
    resolvedAt: v.optional(v.number()),
    winnerId: v.optional(v.id('users')),
    /** win : un gagnant · tie : égalité en tête (rendu) · nobody : personne n'a marqué (rendu) · alone : personne n'a accepté */
    outcome: v.optional(v.union(v.literal('win'), v.literal('tie'), v.literal('nobody'), v.literal('alone'))),
  })
    .index('by_status', ['status', 'createdAt'])
    .index('by_creator', ['creatorId', 'status']),
  /** une ligne par joueur et par défi : le crochet d'ouverture de booster ne lit QUE les défis en cours du joueur */
  challengeSeats: defineTable({
    userId: v.id('users'),
    challengeId: v.id('challenges'),
    phase: v.union(v.literal('pending'), v.literal('live'), v.literal('over')),
    createdAt: v.number(),
  })
    .index('by_user_phase', ['userId', 'phase'])
    .index('by_user', ['userId', 'createdAt'])
    .index('by_challenge', ['challengeId']),
  /**
   * LA PRESSE (convex/presse.ts, règles : src/core/presse.ts) : une partie = une bande de 6 cartes gravée au départ,
   * dévoilée frappe par frappe. La bande n'est jamais envoyée au joueur avant d'être frappée.
   */
  presseRuns: defineTable({
    userId: v.id('users'),
    bet: v.number(),
    album: v.object({ kind: v.union(v.literal('bebou'), v.literal('theme')), themeId: v.optional(v.string()) }),
    strip: v.array(v.object({ cardId: v.string(), cardName: v.string(), rarity: rarityValidator })),
    /** frappes dévoilées (1 à 6) */
    shown: v.number(),
    status: v.union(v.literal('live'), v.literal('cashed'), v.literal('cracked')),
    payout: v.optional(v.number()),
    createdAt: v.number(),
    endedAt: v.optional(v.number()),
  })
    .index('by_user', ['userId', 'createdAt'])
    .index('by_user_status', ['userId', 'status']),

  // ───────────────────────────── (20/11) TITRES UNIQUES (« world first », convex/titres.ts, règles : src/core/uniqueTitles.ts)
  /**
   * Une ligne par titre attribué — donc UNE SEULE ligne par `titleId`, pour toujours : le premier joueur qui complète
   * la collection. L'unicité tient à la mutation `titres:claim` (lecture de l'index `by_title` + insertion dans la même
   * transaction : deux demandes en même temps ne peuvent pas passer toutes les deux). `name` = pseudo au moment du titre.
   */
  uniqueTitles: defineTable({
    titleId: v.string(),
    setId: v.string(),
    userId: v.id('users'),
    name: v.string(),
    at: v.number(),
  })
    .index('by_title', ['titleId'])
    .index('by_user', ['userId']),
  /**
   * (V3, 30/11) COURSE AUX TITRES (tenue par convex/rankInc.ts `updateRace`, lue par convex/titleRace.ts) : en UN document (`key` 'lead'), le joueur le plus avancé sur
   * l'album de chaque titre unique (`t` id du titre, `u` joueur, `n` pseudo, `h` cartes, `of` total). Tenu par le cron
   * du classement (saveRanks) et refreshMyRank à partir des compteurs qu'ils viennent de calculer (`rankInc`) : aucune
   * collection relue pour lui. Lu par `titleRace:race` (page Succès, onglet albums, à l'ouverture). Vide : pas de meneur affiché.
   */
  titleRace: defineTable({
    key: v.string(),
    rows: v.array(v.object({ t: v.string(), u: v.id('users'), n: v.string(), h: v.number(), of: v.number() })),
    at: v.number(),
  }).index('by_key', ['key']),

  // ───────────────────────────── (20/11) ABONNEMENT (convex/abo.ts, règles : src/core/abo.ts)
  /** Carte « Bebou » proposée par un abonné (une par joueur, modifiable tant que l'équipe ne l'a pas intégrée). */
  bebouCards: defineTable({
    userId: v.id('users'),
    name: v.string(),
    title: v.string(),
    idea: v.string(),
    media: v.optional(v.id('_storage')),
    /** new : à lire · ok : retenue · done : intégrée au jeu */
    status: v.union(v.literal('new'), v.literal('ok'), v.literal('done')),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index('by_user', ['userId']),
  /** Vote du mois (réservé aux abonnés) : une question, 2 à 6 choix, une date de fin. */
  aboPolls: defineTable({
    title: v.string(),
    options: v.array(v.object({ id: v.string(), label: v.string() })),
    closesAt: v.number(),
    closed: v.optional(v.boolean()),
    byName: v.string(),
    createdAt: v.number(),
  }).index('by_closes', ['closesAt']),
  aboVotes: defineTable({
    pollId: v.id('aboPolls'),
    userId: v.id('users'),
    optionId: v.string(),
    at: v.number(),
  })
    .index('by_poll_user', ['pollId', 'userId'])
    .index('by_poll', ['pollId']),
});
