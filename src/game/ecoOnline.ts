import { net } from '../core/net/client';
import { api } from '../../convex/_generated/api';
import type { Doc, Id } from '../../convex/_generated/dataModel';
import type { BattleView, DuelView, EcoBackend, EcoSnapshot, RoyaleView, RouletteView } from './eco';
import type { WeeklyState } from '../core/weekly';
import { achievementStats, claimableAchievements, claimableCompletions } from '../core/economy';
import { statsFrom } from '../core/cosmetics';
import { onlineJeux } from './ecoOnlineJeux';
import { onlineExtras } from './ecoOnlineExtras';

/** Économie + jeux en ligne (serveur Convex, temps réel). */
export function createOnlineEco(): EcoBackend {
  const listeners = new Set<(s: EcoSnapshot | null) => void>();
  let snapshot: EcoSnapshot | null = null;
  let started = false;

  // (perf 07/11) primes de complétion et succès calculés ICI avec la collection déjà reçue (inventory.myCollection) :
  // le serveur ne relit plus tout l'inventaire à chaque mise à jour de l'économie (voir convex/economy.ts, state)
  type Raw = NonNullable<(typeof api.economy.state)['_returnType']>;
  let raw: Raw | null = null;
  let rawColl: typeof net.state.collection | null = null;
  const publish = () => {
    if (!raw) snapshot = null;
    else {
      const coll = net.state.collection;
      rawColl = coll;
      const { achInput, ...rest } = raw;
      const owned = new Set(coll.map((c) => c.cardId));
      const stats = achievementStats(statsFrom(coll, achInput), rest.econ);
      snapshot = {
        ...rest,
        weekly: rest.weekly as WeeklyState & { resetAt: number },
        completions: claimableCompletions(owned, rest.econ.completions).map((x) => ({ id: x.id, label: x.label, kind: x.kind, size: x.cards.length, reward: x.reward })),
        achievements: { stats, claimable: claimableAchievements(stats, rest.econ.achievements).map((a) => a.id) },
      };
    }
    listeners.forEach((fn) => fn(snapshot));
  };
  const start = () => {
    if (started || !net.state.configured) return;
    started = true;
    // (audit 12/11, A5-01) `net.watch` fige le jeton du moment : après une connexion par mot de passe (pas de
    // rechargement de page), l'abonnement posé sans jeton renvoyait `null` pour toujours → pièces et pastilles vides.
    // (audit 12/11, E1-08) l'économie arrive maintenant avec le joueur et ses missions (`session.get`, une requête) :
    // le client réseau la tient à jour et se réabonne lui-même au changement de jeton
    let epoch = net.tokenEpoch;
    net.watchEco((s) => {
      raw = s;
      epoch = net.tokenEpoch;
      publish();
    });
    // la collection change (booster, échange, brûlage) : on recalcule les primes sans attendre le serveur
    net.onChange((st) => {
      if (net.tokenEpoch !== epoch) {
        // connexion / déconnexion : plus rien de l'ancien compte en attendant la réponse du nouveau
        epoch = net.tokenEpoch;
        raw = null;
        publish();
      } else if (raw && st.collection !== rawColl) publish();
    });
  };

  const duel = (d: Doc<'duels'>): DuelView => ({
    id: d._id,
    creatorId: d.creatorId,
    invitedId: d.invitedId,
    status: d.status,
    sides: d.sides,
    result: d.result,
    createdAt: d.createdAt,
    resolvedAt: d.resolvedAt,
  });
  // (16/12) Battle : le serveur rend `_id` ; l'interface lit `id`
  const battle = (b: { _id: string } & Omit<BattleView, 'id'>): BattleView => {
    const { _id, ...rest } = b;
    return { id: _id, ...rest };
  };
  const royale = (r: Doc<'royales'>): RoyaleView => ({ id: r._id, creatorId: r.creatorId, status: r.status, ...(r.packCount ? { packCount: r.packCount } : {}), players: r.players, result: r.result, createdAt: r.createdAt, resolvedAt: r.resolvedAt });

  return {
    ...onlineJeux(), // (V2, 11/11) défis entre amis + La Presse
    ...onlineExtras(), // (20/11) titres uniques + calendrier de l'Avent
    get snapshot() {
      return snapshot;
    },
    onChange(fn) {
      start();
      listeners.add(fn);
      fn(snapshot);
      return () => listeners.delete(fn);
    },
    claimCalendar: () => net.call(api.economy.claimCalendar, {}),
    buyPacks: (count) => net.call(api.economy.buyPacks, { count }),
    claimWeekly: async (id) => (await net.call(api.economy.claimWeekly, { missionId: id })).reward,
    burn: (items) => net.call(api.economy.burn, { items }),
    // (v2.1.32, piste 1) les ensembles vus complets : le serveur ne vérifie qu'eux (sinon toute la collection)
    claimCompletions: () => net.call(api.economy.claimCompletions, { setIds: snapshot?.completions.map((c) => c.id).slice(0, 500) }),
    claimAchievements: () => net.call(api.economy.claimAchievements, {}),
    friendsAchievements: async () => (await net.ask(api.economy.friendsAchievements, {})) ?? [],
    coinHistory: async () => (await net.ask(api.economy.history, { limit: 60 })).map((t) => ({ id: t._id, amount: t.amount, reason: t.reason, label: t.label, labelKey: t.labelKey, labelParams: t.labelParams, createdAt: t.createdAt })),
    watchLobby: (cb) => net.watch(api.games.lobby, {}, (l) => cb(l ? { duels: l.duels.map(duel), royales: l.royales.map(royale), me: l.me } : null)),
    watchDuel: (id, cb) => net.watch(api.games.duel, { duelId: id as Id<'duels'> }, (d) => cb(d ? duel(d) : null), false),
    watchRoyale: (id, cb) => net.watch(api.games.royale, { royaleId: id as Id<'royales'> }, (r) => cb(r ? royale(r) : null), false),
    watchRoulette: (cb) =>
      net.watch(api.games.roulette, {}, (r) =>
        cb({
          round: r.round ? { ...r.round, id: r.round._id } : null,
          nextDrawAt: r.nextDrawAt,
          me: r.me,
          past: r.past.map((p) => ({ ...p, id: p._id })),
        } as RouletteView),
      ),
    gameHistory: async () => {
      const h = await net.ask(api.games.history, {});
      return { duels: h.duels.map(duel), royales: h.royales.map(royale) };
    },
    createDuel: async (packs, stake, invitedId) => await net.call(api.games.createDuel, { packs, stake, ...(invitedId ? { invitedId: invitedId as Id<'users'> } : {}) }),
    setDuelSide: async (id, packs, stake) => void (await net.call(api.games.setDuelSide, { duelId: id as Id<'duels'>, packs, stake })),
    leaveDuel: async (id) => void (await net.call(api.games.leaveDuel, { duelId: id as Id<'duels'> })),
    readyDuel: (id) => net.call(api.games.readyDuel, { duelId: id as Id<'duels'> }),
    watchBattles: (cb) => net.watch(api.battles.lobby, {}, (l) => cb(l ? { open: l.open.map(battle), mine: l.mine.map(battle) } : null)),
    watchBattle: (id, cb) => net.watch(api.battles.get, { battleId: id as Id<'battles'> }, (b) => cb(b ? battle(b) : null)),
    createBattle: async (o) => String(await net.call(api.games.battleCreate, { ...o, packs: o.packs.map((p) => ({ kind: p.kind, ...(p.themeId ? { themeId: p.themeId } : {}), ...(p.eventId ? { eventId: p.eventId as Id<'packEvents'> } : {}) })) })),
    joinBattle: async (id, team) => void (await net.call(api.games.battleJoin, { battleId: id as Id<'battles'>, ...(team === undefined ? {} : { team }) })),
    battleRanking: async () => {
      const r = await net.ask(api.battles.ranking, {}, false);
      return { wins: r.wins.map((x) => ({ ...x, userId: String(x.userId) })), best: r.best.map((x) => ({ ...x, userId: String(x.userId) })) };
    },
    pickBattle: async (id, keep) => void (await net.call(api.games.battlePick, { battleId: id as Id<'battles'>, keep })),
    seenBattle: async (id) => void (await net.call(api.battles.markSeen, { battleId: id as Id<'battles'> })),
    createRoyale: async (pack, packCount) => await net.call(api.games.createRoyale, { pack, ...(packCount && packCount > 1 ? { packCount } : {}) }),
    joinRoyale: async (id, pack) => void (await net.call(api.games.joinRoyale, { royaleId: id as Id<'royales'>, pack })),
    leaveRoyale: async (id) => void (await net.call(api.games.leaveRoyale, { royaleId: id as Id<'royales'> })),
    startRoyale: async (id) => void (await net.call(api.games.startRoyale, { royaleId: id as Id<'royales'> })),
    placeBet: async (numbers, stake, color, free) => void (await net.call(api.games.placeBet, { numbers, stake, ...(color ? { color } : {}), ...(free ? { free: true } : {}) })),
    alerts: () => net.ask(api.abuse.alerts, {}),
    review: async (key, verdict, note) => void (await net.call(api.abuse.review, { key, verdict, ...(note ? { note } : {}) })),
  };
}
