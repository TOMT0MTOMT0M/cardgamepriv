import { v, ConvexError } from 'convex/values';
import { regenOf } from '../src/core/abo';
import { makeFunctionReference } from 'convex/server';
import { action, internalMutation, internalQuery, mutation, query, type ActionCtx, type MutationCtx, type QueryCtx } from './_generated/server';
import type { Doc, Id } from './_generated/dataModel';
import { internal } from './_generated/api';
import schema from './schema';
import { getUserByToken } from './auth';
import { catalogCard, rarityValidator, RARITY_LABEL, type RarityId } from './cardsCatalog';
import { addCoins, takeCards } from './econLib';
import { give } from './admin';
import { addPacks } from './referrals';
import { SURVEY_ID } from '../src/core/survey';
import { seenAtAll, syncPresence } from './presence';
import { fm } from '../src/core/msgs';
import { invOf } from './inventory';
import { ONLINE_MS } from '../src/core/online';

/**
 * DASHBOARD ADMIN (V2, 10/11) — page /admin/ (src/admin/), réservée à l'équipe : Tom et Hugo (users.isAdmin ou
 * users.isModerator, posés par admin:setModerators à chaque mise en ligne).
 *  - lecture : vue d'ensemble, joueurs, fiche d'un joueur, cartes à corriger, journal ;
 *  - actions : les commandes admin qui ne tournaient qu'en ligne de commande (npx convex run admin:…), rendues
 *    appelables depuis le dashboard ; chacune est vérifiée côté serveur (équipe) et écrite dans `adminLog`.
 * Les fonctions internes d'origine (admin.ts, launch.ts, push.ts, referrals.ts, pwAuth.ts) restent inchangées et
 * servent toujours aux lanceurs. Coût : rien en temps réel — le dashboard lit à la demande (bouton « Actualiser »).
 */

// (V3, piste 10) même fenêtre que le jeu (12 min, la présence n'est plus écrite qu'au plus toutes les 10 min)
const DAY = 86_400_000;

/**
 * Notifications push : arrivées avec la V2 (convex/push.ts). Appelées PAR LEUR NOM pour que ce fichier soit identique sur
 * master (prod V1, sans notifications) et sur v2 : sur une version sans push, l'appel échoue et l'action le dit.
 */
const PUSH_ANNOUNCE = makeFunctionReference<'mutation', { title: string; body: string; url?: string }, { players: number; devices: number }>('push:announce');
async function pushPlayers(ctx: QueryCtx): Promise<number | null> {
  if (!('pushSubs' in schema.tables)) return null;
  try {
    const db = ctx.db as unknown as { query(t: string): { collect(): Promise<Array<{ userId: string }>> } };
    return new Set((await db.query('pushSubs').collect()).map((s) => s.userId)).size;
  } catch {
    return null;
  }
}
async function tryAnnounce(ctx: MutationCtx, title: string, body: string): Promise<{ players: number; devices: number } | null> {
  if (!('pushSubs' in schema.tables)) return null;
  try {
    return await ctx.runMutation(PUSH_ANNOUNCE, { title, body });
  } catch {
    return null;
  }
}

const isStaff = (u: Pick<Doc<'users'>, 'isAdmin' | 'isModerator'>) => !!(u.isAdmin || u.isModerator);

async function requireStaff(ctx: QueryCtx | MutationCtx, sessionToken: string) {
  const me = await getUserByToken(ctx, sessionToken);
  if (!me) throw new ConvexError('Non connecté : connecte-toi dans le jeu, puis reviens ici.');
  if (!isStaff(me)) throw new ConvexError('Réservé à l’équipe (Tom et Hugo).');
  return me;
}

async function log(ctx: MutationCtx, me: Doc<'users'>, action: string, detail: string, target?: string) {
  await ctx.db.insert('adminLog', { byUserId: me._id, byName: me.displayName, action, detail: detail.slice(0, 600), ...(target ? { target } : {}), at: Date.now() });
}

async function player(ctx: QueryCtx | MutationCtx, id: Id<'users'>) {
  const u = await ctx.db.get(id);
  if (!u) throw new ConvexError('Joueur introuvable.');
  return u;
}

const packsNow = (u: Doc<'users'>, now: number) => regenOf(u, now).balance;

/** Qui suis-je ? null = pas connecté ou pas de l'équipe (la page affiche alors l'écran « accès refusé »). */
export const whoami = query({
  args: { sessionToken: v.string() },
  handler: async (ctx, { sessionToken }) => {
    const me = await getUserByToken(ctx, sessionToken);
    if (!me) return { ok: false as const, reason: 'login' as const };
    if (!isStaff(me)) return { ok: false as const, reason: 'staff' as const, name: me.displayName };
    return { ok: true as const, name: me.displayName, avatarUrl: me.avatarUrl, isAdmin: !!me.isAdmin };
  },
});

/** Accueil : les chiffres du club, ce qui attend l'équipe, les derniers événements. */
export const overview = query({
  args: { sessionToken: v.string() },
  handler: async (ctx, { sessionToken }) => {
    await requireStaff(ctx, sessionToken);
    const now = Date.now();
    const users = await ctx.db.query('users').collect();
    const live = users.filter((u) => !u.bannedAt);
    const suggNew = await ctx.db.query('suggestions').withIndex('by_status', (q) => q.eq('status', 'nouvelle')).take(500);
    const suggSeen = await ctx.db.query('suggestions').withIndex('by_status', (q) => q.eq('status', 'vue')).take(500);
    const suggOk = await ctx.db.query('suggestions').withIndex('by_status', (q) => q.eq('status', 'acceptee')).take(500);
    const newByKind = { bug: 0, design: 0, ajout: 0, autre: 0 };
    for (const s of suggNew) newByKind[s.kind]++;
    const fixes = await ctx.db.query('cardFixes').withIndex('by_status', (q) => q.eq('status', 'afaire')).take(500);
    const launch = await ctx.db.query('appConfig').withIndex('by_key', (q) => q.eq('key', 'launch')).unique();
    const survey = await ctx.db.query('surveyAnswers').withIndex('by_survey', (q) => q.eq('surveyId', SURVEY_ID)).take(1000);
    const feed = await ctx.db.query('activityFeed').withIndex('by_createdAt').order('desc').take(15);
    const seen = await seenAtAll(ctx);
    return {
      players: live.length,
      banned: users.length - live.length,
      online: live.filter((u) => now - seen(u) < ONLINE_MS).length,
      active24h: live.filter((u) => now - seen(u) < DAY).length,
      active7d: live.filter((u) => now - seen(u) < 7 * DAY).length,
      new7d: live.filter((u) => now - u._creationTime < 7 * DAY).length,
      packsOpened: live.reduce((a, u) => a + u.totalPacksOpened, 0),
      packsWaiting: live.reduce((a, u) => a + packsNow(u, now), 0),
      coins: live.reduce((a, u) => a + (u.coins ?? 0), 0),
      pushPlayers: await pushPlayers(ctx),
      suggestions: { nouvelle: suggNew.length, vue: suggSeen.length, acceptee: suggOk.length, newByKind },
      fixesTodo: fixes.length,
      surveyId: SURVEY_ID,
      surveyAnswers: survey.length,
      launchAt: launch?.launchAt ?? null,
      activity: feed.map((f) => ({ at: f.createdAt, who: f.displayName, kind: f.kind, message: f.message, rarity: f.rarity })),
    };
  },
});

/** Tous les joueurs (bannis compris), les plus récemment vus d'abord. */
export const players = query({
  args: { sessionToken: v.string() },
  handler: async (ctx, { sessionToken }) => {
    await requireStaff(ctx, sessionToken);
    const now = Date.now();
    const users = await ctx.db.query('users').collect();
    const seen = await seenAtAll(ctx);
    const name = new Map(users.map((u) => [u._id as string, u.displayName]));
    return users
      .sort((a, b) => seen(b) - seen(a))
      .map((u) => ({
        id: u._id as string,
        name: u.displayName,
        username: u.username,
        avatarUrl: u.avatarUrl,
        createdAt: u._creationTime,
        lastSeenAt: seen(u),
        status: u.statusText,
        packs: packsNow(u, now),
        opened: u.totalPacksOpened,
        coins: u.coins ?? 0,
        streak: u.streak?.count ?? 0,
        staff: isStaff(u),
        pw: u.discordId.startsWith('pw:'),
        bannedAt: u.bannedAt,
        banReason: u.banReason,
        referredBy: u.referredBy ? name.get(u.referredBy as string) : undefined,
        devices: u.devices?.length ?? 0,
      }));
  },
});

/** Fiche d'un joueur : collection par rareté, derniers boosters, dernières pièces, filleuls. */
export const playerDetail = query({
  args: { sessionToken: v.string(), id: v.id('users') },
  handler: async (ctx, { sessionToken, id }) => {
    await requireStaff(ctx, sessionToken);
    const u = await player(ctx, id);
    const inv = await invOf(ctx, id);
    const byRarity: Record<string, number> = {};
    let copies = 0;
    for (const r of inv) {
      byRarity[r.rarity] = (byRarity[r.rarity] ?? 0) + 1;
      copies += r.count;
    }
    // (v2.1.24) `packOpens.by_userId` retiré (doublon de `by_user_status`) : scellés + ouverts, 10 plus récents
    const packs = (
      await Promise.all(
        (['sealed', 'revealed'] as const).map((status) => ctx.db.query('packOpens').withIndex('by_user_status', (q) => q.eq('userId', id).eq('status', status)).order('desc').take(10)),
      )
    )
      .flat()
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, 10);
    const coins = await ctx.db.query('coinTx').withIndex('by_user', (q) => q.eq('userId', id)).order('desc').take(12);
    const kids = await ctx.db.query('users').withIndex('by_referredBy', (q) => q.eq('referredBy', id)).collect();
    const sessions = await ctx.db.query('sessions').withIndex('by_userId', (q) => q.eq('userId', id)).collect();
    const sugg = await ctx.db.query('suggestions').withIndex('by_user', (q) => q.eq('userId', id)).collect();
    const pending =
      (await ctx.db.query('trades').withIndex('by_fromUser_status', (q) => q.eq('fromUserId', id).eq('status', 'pending')).collect()).length +
      (await ctx.db.query('trades').withIndex('by_toUser_status', (q) => q.eq('toUserId', id).eq('status', 'pending')).collect()).length;
    const notes = await ctx.db.query('playerNotes').withIndex('by_user', (q) => q.eq('userId', id)).order('desc').take(30);
    return {
      pendingTrades: pending,
      notes: notes.map((n) => ({ id: n._id as string, text: n.text, by: n.byName, at: n.at })),
      distinct: inv.length,
      copies,
      byRarity,
      packs: packs.map((p) => ({ at: p.revealedAt ?? p.createdAt, status: p.status, best: p.maxRarity, kind: p.packKind ?? 'bebou', theme: p.themeId, cards: p.cards.map((c) => c.cardName).slice(0, 5) })),
      coinTx: coins.map((c) => ({ at: c.createdAt, amount: c.amount, label: c.label })),
      referrals: kids.map((k) => ({ name: k.displayName, paid: !!k.referralPaid, opened: k.totalPacksOpened })),
      sessions: sessions.filter((s) => s.expiresAt > Date.now()).length,
      suggestions: sugg.length,
      guideSeen: !!u.guideSeenAt,
      boostLeft: Math.max(0, (u.regenBoostUntil ?? 0) - Date.now()),
    };
  },
});

// ─────────────────────────────── actions sur un joueur ───────────────────────────────

export const givePacks = mutation({
  args: { sessionToken: v.string(), id: v.id('users'), n: v.number() },
  handler: async (ctx, { sessionToken, id, n }) => {
    const me = await requireStaff(ctx, sessionToken);
    const k = Math.floor(n);
    if (!(k >= 1 && k <= 200)) throw new ConvexError('Entre 1 et 200 boosters.');
    const u = await player(ctx, id);
    await addPacks(ctx, id, k);
    const after = packsNow((await ctx.db.get(id))!, Date.now());
    await log(ctx, me, 'boosters', `+${k} boosters (réserve : ${after})`, u.displayName);
    return `+${k} boosters pour ${u.displayName} (réserve : ${after}).`;
  },
});

export const giveCoins = mutation({
  args: { sessionToken: v.string(), id: v.id('users'), amount: v.number(), label: v.optional(v.string()) },
  handler: async (ctx, { sessionToken, id, amount, label }) => {
    const me = await requireStaff(ctx, sessionToken);
    const k = Math.trunc(amount);
    if (!k || Math.abs(k) > 100_000) throw new ConvexError('Un montant entre -100 000 et 100 000 (pas 0).');
    const u = await player(ctx, id);
    if (k < 0 && (u.coins ?? 0) + k < 0) throw new ConvexError(`${u.displayName} n’a que ${u.coins ?? 0} pièces.`);
    const total = await addCoins(ctx, id, k, 'admin', label?.trim().slice(0, 80) || fm('c.team'));
    await log(ctx, me, 'pieces', `${k > 0 ? '+' : ''}${k} pièces (total : ${total})`, u.displayName);
    return `${k > 0 ? '+' : ''}${k} pièces pour ${u.displayName} (total : ${total}).`;
  },
});

export const giveCard = mutation({
  args: { sessionToken: v.string(), id: v.id('users'), cardId: v.string(), rarity: v.optional(rarityValidator), count: v.optional(v.number()) },
  handler: async (ctx, { sessionToken, id, cardId, rarity, count }) => {
    const me = await requireStaff(ctx, sessionToken);
    const c = catalogCard(cardId);
    if (!c) throw new ConvexError('Carte inconnue.');
    const n = Math.floor(count ?? 1);
    if (!(n >= 1 && n <= 20)) throw new ConvexError('Entre 1 et 20 exemplaires.');
    const r: RarityId = rarity ?? c.baseRarity;
    const u = await player(ctx, id);
    await give(ctx, id, c.id, r, n);
    await log(ctx, me, 'carte', `${n} × ${c.name} (${RARITY_LABEL[r]})`, u.displayName);
    return `${n} × ${c.name} (${RARITY_LABEL[r]}) pour ${u.displayName}.`;
  },
});

export const resetGuide = mutation({
  args: { sessionToken: v.string(), id: v.id('users') },
  handler: async (ctx, { sessionToken, id }) => {
    const me = await requireStaff(ctx, sessionToken);
    const u = await player(ctx, id);
    await ctx.db.patch(id, { guideSeenAt: undefined });
    await log(ctx, me, 'visite', 'visite guidée relancée', u.displayName);
    return `${u.displayName} : la visite guidée se relancera à sa prochaine visite.`;
  },
});

export const ban = mutation({
  args: { sessionToken: v.string(), id: v.id('users'), reason: v.string() },
  handler: async (ctx, { sessionToken, id, reason }): Promise<string> => {
    const me = await requireStaff(ctx, sessionToken);
    const u = await player(ctx, id);
    if (u._id === me._id) throw new ConvexError('Tu ne peux pas te bannir toi-même.');
    const why = reason.trim().slice(0, 120) || 'banni';
    const r: { sessions: number; echanges: number } = await ctx.runMutation(internal.admin.ban, { name: u.username, reason: why });
    await log(ctx, me, 'ban', `banni : ${why}`, u.displayName);
    return `${u.displayName} banni (${r.sessions} session(s) fermée(s), ${r.echanges} échange(s) annulé(s)).`;
  },
});

export const unban = mutation({
  args: { sessionToken: v.string(), id: v.id('users') },
  handler: async (ctx, { sessionToken, id }) => {
    const me = await requireStaff(ctx, sessionToken);
    const u = await player(ctx, id);
    if (!u.bannedAt) return `${u.displayName} n’est pas banni.`;
    await ctx.db.patch(id, { bannedAt: undefined, banReason: undefined });
    await syncPresence(ctx, id);
    await log(ctx, me, 'unban', 'rétabli', u.displayName);
    return `${u.displayName} rétabli : il peut se reconnecter.`;
  },
});

/** Parrainage perdu : même règle que lanceurs/parrainage-manuel.cmd (referrals:linkManual). */
export const linkReferral = mutation({
  args: { sessionToken: v.string(), referrer: v.string(), child: v.string() },
  handler: async (ctx, { sessionToken, referrer, child }): Promise<string> => {
    const me = await requireStaff(ctx, sessionToken);
    const r: string = await ctx.runMutation(internal.referrals.linkManual, { referrer, child });
    await log(ctx, me, 'parrainage', r, child);
    return r;
  },
});

// ─────────────────────────────── outils du club ───────────────────────────────

/** Compte à rebours / verrou du club (launch:setLaunch). `at` null = ouvert. */
export const setLaunch = mutation({
  args: { sessionToken: v.string(), at: v.union(v.number(), v.null()) },
  handler: async (ctx, { sessionToken, at }): Promise<string> => {
    const me = await requireStaff(ctx, sessionToken);
    if (at !== null && at <= Date.now()) throw new ConvexError('Choisis une heure dans le futur.');
    const r: string = await ctx.runMutation(internal.launch.setLaunch, { at });
    await log(ctx, me, 'verrou', r);
    return r;
  },
});

/** Notification à tout le monde (push:announce). */
export const announce = mutation({
  args: { sessionToken: v.string(), title: v.string(), body: v.string() },
  handler: async (ctx, { sessionToken, title, body }): Promise<string> => {
    const me = await requireStaff(ctx, sessionToken);
    const t = title.trim().slice(0, 60);
    const b = body.trim().slice(0, 180);
    if (!t || !b) throw new ConvexError('Un titre et un message.');
    const r = await tryAnnounce(ctx, t, b);
    if (!r) throw new ConvexError('Les notifications ne sont pas encore en ligne sur cette version du jeu.');
    await log(ctx, me, 'annonce', `« ${t} » — ${b} (${r.players} joueurs, ${r.devices} appareils)`);
    return `Annonce envoyée à ${r.players} joueur(s) (${r.devices} appareil(s)).`;
  },
});

/** Pour les actions (Node / réseau) : l'équipe seulement, et le journal. */
export const staffOf = internalQuery({
  args: { sessionToken: v.string() },
  handler: async (ctx, { sessionToken }) => {
    const me = await requireStaff(ctx, sessionToken);
    return { id: me._id, name: me.displayName };
  },
});
export const logAction = internalMutation({
  args: { byUserId: v.id('users'), byName: v.string(), action: v.string(), detail: v.string(), target: v.optional(v.string()) },
  handler: async (ctx, a) => void (await ctx.db.insert('adminLog', { ...a, detail: a.detail.slice(0, 600), at: Date.now() })),
});

/** Mot de passe oublié d'un compte pseudo (pwAuth:setPassword) : ses sessions sont fermées. */
export const setPassword = action({
  args: { sessionToken: v.string(), id: v.id('users'), password: v.string() },
  handler: async (ctx, { sessionToken, id, password }): Promise<string> => {
    const me = await ctx.runQuery(internal.adminDash.staffOf, { sessionToken });
    const u = await ctx.runQuery(internal.adminDash.pwTarget, { id });
    const r: string = await ctx.runAction(internal.pwAuth.setPassword, { name: u.username, password });
    await ctx.runMutation(internal.adminDash.logAction, { byUserId: me.id, byName: me.name, action: 'mot de passe', detail: 'nouveau mot de passe posé', target: u.name });
    return r;
  },
});
export const pwTarget = internalQuery({
  args: { id: v.id('users') },
  handler: async (ctx, { id }) => {
    const u = await player(ctx, id);
    if (!u.discordId.startsWith('pw:')) throw new ConvexError(`${u.displayName} se connecte avec Discord : pas de mot de passe à changer.`);
    return { username: u.username, name: u.displayName };
  },
});

/** Recalcule tout le classement tout de suite (sinon le cron le fait toutes les 5 min). */
export const refreshRanks = action({
  args: { sessionToken: v.string() },
  handler: async (ctx, { sessionToken }): Promise<string> => {
    const me = await ctx.runQuery(internal.adminDash.staffOf, { sessionToken });
    const r = await ctx.runAction(internal.profiles.refreshRanks, { all: true });
    const msg = `Classement recalculé : ${r.saved} ligne(s), ${r.dropped} retirée(s).`;
    await ctx.runMutation(internal.adminDash.logAction, { byUserId: me.id, byName: me.name, action: 'classement', detail: msg });
    return msg;
  },
});

/** Rôle Discord « Card » à tous les joueurs Discord présents sur le serveur des Bébous. */
export const discordRoleAll = action({
  args: { sessionToken: v.string() },
  handler: async (ctx, { sessionToken }): Promise<string> => {
    const me = await ctx.runQuery(internal.adminDash.staffOf, { sessionToken });
    const r = (await ctx.runAction(internal.discordRoles.grantCardRoleAll, {})) as Record<string, unknown>;
    const msg = 'erreur' in r ? `Discord : ${String(r.erreur)}` : `Rôle « Card » : ${r.joueurs} joueur(s) · ajoutés ${r.ajoutes} · absents du serveur ${r.absents}${String(r.refuses).startsWith('0') ? '' : ` · refusés ${r.refuses}`}`;
    await ctx.runMutation(internal.adminDash.logAction, { byUserId: me.id, byName: me.name, action: 'discord', detail: msg });
    return msg;
  },
});

// ─────────────────────────────── cartes à corriger ───────────────────────────────

export const fixes = query({
  args: { sessionToken: v.string() },
  handler: async (ctx, { sessionToken }) => {
    await requireStaff(ctx, sessionToken);
    const todo = await ctx.db.query('cardFixes').withIndex('by_status', (q) => q.eq('status', 'afaire')).order('desc').take(300);
    const done = await ctx.db.query('cardFixes').withIndex('by_status', (q) => q.eq('status', 'fait')).order('desc').take(60);
    return await Promise.all(
      [...todo, ...done].map(async (f) => {
        const c = catalogCard(f.cardId);
        return { id: f._id as string, cardId: f.cardId, name: c?.name ?? f.cardId, rarity: c?.baseRarity, subthemeId: c?.subthemeId, note: f.note, imageUrl: await fixImage(ctx, f), validatedAt: f.validatedAt, validatedBy: f.validatedBy, status: f.status, by: f.byName, fromPlayer: !!f.suggestionId, updatedAt: f.updatedAt };
      }),
    );
  },
});

export const addFix = mutation({
  args: { sessionToken: v.string(), cardId: v.string(), note: v.string(), imageUrl: v.optional(v.string()), suggestionId: v.optional(v.id('suggestions')) },
  handler: async (ctx, a) => {
    const me = await requireStaff(ctx, a.sessionToken);
    const c = catalogCard(a.cardId);
    if (!c) throw new ConvexError('Carte inconnue.');
    const img = a.imageUrl?.trim().slice(0, 1000) || undefined;
    if (img && !/^https?:\/\/\S+$/i.test(img)) throw new ConvexError('Le lien de l’image doit commencer par http:// ou https://.');
    const now = Date.now();
    const open = (await ctx.db.query('cardFixes').withIndex('by_card', (q) => q.eq('cardId', c.id)).collect()).find((f) => f.status === 'afaire');
    const note = a.note.trim().slice(0, 500);
    if (open) {
      // déjà dans la liste : on complète la ligne existante plutôt que d'en créer une deuxième
      await ctx.db.patch(open._id, { note: [open.note, note].filter(Boolean).join(' · ').slice(0, 800), ...(img ? { imageUrl: img } : {}), updatedAt: now });
    } else {
      await ctx.db.insert('cardFixes', { cardId: c.id, note, ...(img ? { imageUrl: img } : {}), status: 'afaire', ...(a.suggestionId ? { suggestionId: a.suggestionId } : {}), byName: me.displayName, createdAt: now, updatedAt: now });
    }
    if (a.suggestionId) {
      const s = await ctx.db.get(a.suggestionId);
      if (s && s.status === 'nouvelle') await ctx.db.patch(s._id, { status: 'acceptee', updatedAt: now });
    }
    await log(ctx, me, 'carte à corriger', `${c.name}${note ? ` — ${note}` : ''}`);
    return open ? `${c.name} était déjà dans la liste : note ajoutée.` : `${c.name} ajoutée aux cartes à corriger.`;
  },
});

export const setFix = mutation({
  args: { sessionToken: v.string(), id: v.id('cardFixes'), status: v.optional(v.union(v.literal('afaire'), v.literal('fait'))), note: v.optional(v.string()), remove: v.optional(v.boolean()) },
  handler: async (ctx, { sessionToken, id, status, note, remove }) => {
    const me = await requireStaff(ctx, sessionToken);
    const f = await ctx.db.get(id);
    if (!f) throw new ConvexError('Ligne introuvable.');
    const name = catalogCard(f.cardId)?.name ?? f.cardId;
    // (14/12) « ✓ Corrigée » sur une image posée mais pas encore en ligne la perdait (4 cartes le 30/11) : seul le patch
    // (scripts/images-validees.mjs --fait → markApplied) ferme ces lignes ; « Retirer » reste possible
    if (status === 'fait' && f.status === 'afaire' && (f.imageStorageId || f.imageUrl)) throw new ConvexError(`${name} : une nouvelle image attend le prochain patch, la ligne se fermera toute seule. Pour abandonner l’image : « Retirer ».`);
    if ((remove || status === 'fait') && f.imageStorageId) {
      await ctx.storage.delete(f.imageStorageId).catch(() => undefined);
      if (!remove) await ctx.db.patch(id, { imageStorageId: undefined });
    }
    if (remove) {
      await ctx.db.delete(id);
      await log(ctx, me, 'carte à corriger', `${name} retirée de la liste`);
      return;
    }
    await ctx.db.patch(id, { ...(status ? { status } : {}), ...(note !== undefined ? { note: note.trim().slice(0, 800) } : {}), updatedAt: Date.now() });
    if (status) await log(ctx, me, 'carte à corriger', `${name} : ${status === 'fait' ? 'corrigée' : 'à refaire'}`);
  },
});

/** Journal du dashboard : les 150 dernières actions. */
export const journal = query({
  args: { sessionToken: v.string() },
  handler: async (ctx, { sessionToken }) => {
    await requireStaff(ctx, sessionToken);
    const rows = await ctx.db.query('adminLog').withIndex('by_at').order('desc').take(150);
    return rows.map((r) => ({ at: r.at, by: r.byName, action: r.action, target: r.target, detail: r.detail }));
  },
});

// ─────────────────────────────── (10/11, amélioration) actions en plus ───────────────────────────────

/** Toutes les cartes d'un joueur (pour retirer une carte en trop après un bug). */
export const playerCards = query({
  args: { sessionToken: v.string(), id: v.id('users') },
  handler: async (ctx, { sessionToken, id }) => {
    await requireStaff(ctx, sessionToken);
    const inv = await invOf(ctx, id);
    return inv.map((r) => ({ cardId: r.cardId, rarity: r.rarity, count: r.count, mint: r.bestMintNumber }));
  },
});

/** Retire des exemplaires (doublon après un bug, carte donnée par erreur). Refusé si la carte est engagée dans un échange. */
export const takeCard = mutation({
  args: { sessionToken: v.string(), id: v.id('users'), cardId: v.string(), rarity: rarityValidator, count: v.number(), reason: v.string() },
  handler: async (ctx, { sessionToken, id, cardId, rarity, count, reason }) => {
    const me = await requireStaff(ctx, sessionToken);
    const u = await player(ctx, id);
    const n = Math.floor(count);
    if (!(n >= 1 && n <= 50)) throw new ConvexError('Entre 1 et 50 exemplaires.');
    const why = reason.trim().slice(0, 120);
    if (!why) throw new ConvexError('Écris la raison (elle reste dans le journal).');
    try {
      await takeCards(ctx, id, [{ cardId, rarity, count: n }]);
    } catch (e) {
      throw new ConvexError(String((e as { data?: unknown }).data ?? (e as Error).message).replace(/^Tu n’as/, `${u.displayName} n’a`));
    }
    const name = catalogCard(cardId)?.name ?? cardId;
    await log(ctx, me, 'carte retirée', `−${n} × ${name} (${RARITY_LABEL[rarity]}) : ${why}`, u.displayName);
    return `−${n} × ${name} (${RARITY_LABEL[rarity]}) retiré à ${u.displayName}.`;
  },
});

/** Ferme toutes ses sessions (jeu bloqué, compte partagé…) : il se reconnecte, rien n'est perdu. */
export const logout = mutation({
  args: { sessionToken: v.string(), id: v.id('users') },
  handler: async (ctx, { sessionToken, id }) => {
    const me = await requireStaff(ctx, sessionToken);
    const u = await player(ctx, id);
    if (u._id === me._id) throw new ConvexError('Pas toi : tu fermerais ta propre session ici.');
    const rows = await ctx.db.query('sessions').withIndex('by_userId', (q) => q.eq('userId', id)).collect();
    for (const r of rows) await ctx.db.delete(r._id);
    await log(ctx, me, 'déconnexion', `${rows.length} session(s) fermée(s)`, u.displayName);
    return `${u.displayName} déconnecté (${rows.length} session(s)). Il se reconnecte normalement.`;
  },
});

/** Annule ses échanges en attente (échange bloqué) : les cartes redeviennent libres des deux côtés. */
export const cancelTrades = mutation({
  args: { sessionToken: v.string(), id: v.id('users') },
  handler: async (ctx, { sessionToken, id }) => {
    const me = await requireStaff(ctx, sessionToken);
    const u = await player(ctx, id);
    const now = Date.now();
    const rows = [
      ...(await ctx.db.query('trades').withIndex('by_fromUser_status', (q) => q.eq('fromUserId', id).eq('status', 'pending')).collect()),
      ...(await ctx.db.query('trades').withIndex('by_toUser_status', (q) => q.eq('toUserId', id).eq('status', 'pending')).collect()),
    ];
    for (const t of rows) await ctx.db.patch(t._id, { status: 'cancelled', resolvedAt: now });
    await log(ctx, me, 'échanges', `${rows.length} échange(s) en attente annulé(s)`, u.displayName);
    return `${rows.length} échange(s) en attente annulé(s) pour ${u.displayName}.`;
  },
});

/** Note interne sur un joueur (ex. « a payé l'abonnement le 10/11 ») — jamais visible du joueur. */
export const addNote = mutation({
  args: { sessionToken: v.string(), id: v.id('users'), text: v.string() },
  handler: async (ctx, { sessionToken, id, text }) => {
    const me = await requireStaff(ctx, sessionToken);
    const u = await player(ctx, id);
    const t = text.trim().slice(0, 500);
    if (!t) throw new ConvexError('Note vide.');
    await ctx.db.insert('playerNotes', { userId: id, text: t, byName: me.displayName, at: Date.now() });
    await log(ctx, me, 'note', t, u.displayName);
    return 'Note ajoutée.';
  },
});
export const removeNote = mutation({
  args: { sessionToken: v.string(), noteId: v.id('playerNotes') },
  handler: async (ctx, { sessionToken, noteId }) => {
    await requireStaff(ctx, sessionToken);
    if (await ctx.db.get(noteId)) await ctx.db.delete(noteId);
  },
});

/** Cadeau à tout le monde (compensation après un bug, fête…) : boosters et / ou pièces à chaque joueur non banni. */
export const giftAll = mutation({
  args: { sessionToken: v.string(), packs: v.optional(v.number()), coins: v.optional(v.number()), label: v.string(), activeDays: v.optional(v.number()), notify: v.optional(v.boolean()) },
  handler: async (ctx, a): Promise<string> => {
    const me = await requireStaff(ctx, a.sessionToken);
    const packs = Math.floor(a.packs ?? 0);
    const coins = Math.floor(a.coins ?? 0);
    if (packs < 0 || packs > 50 || coins < 0 || coins > 20_000) throw new ConvexError('Au plus 50 boosters et 20 000 pièces par joueur.');
    if (!packs && !coins) throw new ConvexError('Mets au moins des boosters ou des pièces.');
    const label = a.label.trim().slice(0, 80) || 'Cadeau de l’équipe';
    const now = Date.now();
    const since = a.activeDays ? now - a.activeDays * DAY : 0;
    const seen = await seenAtAll(ctx);
    const users = (await ctx.db.query('users').collect()).filter((u) => !u.bannedAt && seen(u) >= since);
    for (const u of users) {
      if (packs) await addPacks(ctx, u._id, packs);
      if (coins) await addCoins(ctx, u._id, coins, 'admin', label);
    }
    const what = [packs && `${packs} booster${packs > 1 ? 's' : ''}`, coins && `${num(coins)} pièces`].filter(Boolean).join(' + ');
    let notified = '';
    if (a.notify) {
      const r = await tryAnnounce(ctx, 'Cadeau de l’équipe 🎁', `${what} pour toi : ${label}`);
      notified = r ? ` · notification à ${r.players} joueur(s)` : ' · (notifications pas disponibles sur cette version)';
    }
    await log(ctx, me, 'cadeau à tous', `${what} à ${users.length} joueur(s)${a.activeDays ? ` actifs ${a.activeDays} j` : ''} — ${label}${notified}`);
    return `${what} donnés à ${users.length} joueur(s)${notified}.`;
  },
});
const num = (n: number) => new Intl.NumberFormat('fr-FR').format(n);

/** Qui possède cette carte ? (toutes raretés) */
export const cardOwners = query({
  args: { sessionToken: v.string(), cardId: v.string() },
  handler: async (ctx, { sessionToken, cardId }) => {
    await requireStaff(ctx, sessionToken);
    const rows = await ctx.db.query('inventory').withIndex('by_card_rarity', (q) => q.eq('cardId', cardId)).take(500);
    const names = new Map<string, string>();
    for (const r of rows) if (!names.has(r.userId)) names.set(r.userId, (await ctx.db.get(r.userId))?.displayName ?? '?');
    return rows.map((r) => ({ name: names.get(r.userId)!, rarity: r.rarity, count: r.count, mint: r.bestMintNumber })).sort((x, y) => y.count - x.count);
  },
});

/** Roulette en panne : forcer le tirage en cours, ou remettre un pot de base. */
export const rouletteDraw = mutation({
  args: { sessionToken: v.string() },
  handler: async (ctx, { sessionToken }): Promise<string> => {
    const me = await requireStaff(ctx, sessionToken);
    const r: unknown = await ctx.runMutation(internal.games.forceDraw, {});
    const msg = r ? `Tirage forcé : ${JSON.stringify(r).slice(0, 220)}` : 'Aucun tirage en cours.';
    await log(ctx, me, 'roulette', msg);
    return msg;
  },
});
export const rouletteSeed = mutation({
  args: { sessionToken: v.string(), coins: v.number() },
  handler: async (ctx, { sessionToken, coins }): Promise<string> => {
    const me = await requireStaff(ctx, sessionToken);
    const c = Math.floor(coins);
    if (!(c >= 0 && c <= 50_000)) throw new ConvexError('Entre 0 et 50 000 pièces.');
    const r: unknown = await ctx.runMutation(internal.games.seedRouletteCmd, { coins: c });
    const msg = `Pot de roulette : ${JSON.stringify(r).slice(0, 220)}`;
    await log(ctx, me, 'roulette', msg);
    return msg;
  },
});

// ─────────────────────────────── (admin 30/11) 6★ tirés + images validées ───────────────────────────────
/*
 * Demande de Hugo : la liste des 6★ (et secrètes) tirés, jour par jour, sur 7 jours (les lignes `dropShots` plus
 * anciennes sont purgées par migrations:purgeOld), avec la carte peinte comme sur Discord (peinte dans la page admin,
 * src/game/dropShot.ts). Sur chaque carte : « Changer l'image » → lien ou photo → copie dans le stockage Convex →
 * aperçu de la carte avec la nouvelle image → « Valider ». Une image validée ne change RIEN chez les joueurs : elle
 * part au prochain patch (scripts/images-validees.mjs → scripts/reillustrer.py, nouveau nom de fichier, cache monté),
 * puis la ligne passe « corrigée » et la photo est retirée du stockage.
 * Coût : lecture à la demande seulement (bouton ↻), ≤ 500 drops sur 7 jours.
 */

const DROP_DAYS = 7;
const IMG_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif'];
const IMG_MAX = 12 * 1024 * 1024;

async function fixImage(ctx: QueryCtx, f: Doc<'cardFixes'>) {
  if (f.imageStorageId) return (await ctx.storage.getUrl(f.imageStorageId)) ?? undefined;
  return f.imageUrl;
}

/** Les 6★ / secrètes tirés sur 7 jours, les plus récents d'abord, avec l'image proposée / validée de la carte. */
export const drops6 = query({
  args: { sessionToken: v.string() },
  handler: async (ctx, { sessionToken }) => {
    await requireStaff(ctx, sessionToken);
    const since = Date.now() - DROP_DAYS * DAY;
    const rows = await ctx.db
      .query('dropShots')
      .withIndex('by_creation_time', (q) => q.gt('_creationTime', since))
      .order('desc')
      .take(500);
    const open = await ctx.db.query('cardFixes').withIndex('by_status', (q) => q.eq('status', 'afaire')).take(300);
    const fixOf = new Map<string, Doc<'cardFixes'>>();
    for (const f of open) if (f.imageUrl || f.imageStorageId) fixOf.set(f.cardId, f);
    const fixes = new Map<string, { id: string; image?: string; validatedAt?: number; validatedBy?: string; by: string }>();
    for (const [cardId, f] of fixOf) fixes.set(cardId, { id: f._id, image: await fixImage(ctx, f), validatedAt: f.validatedAt, validatedBy: f.validatedBy, by: f.byName });
    return rows.map((d) => ({
      id: d._id as string,
      at: d.createdAt,
      player: d.displayName,
      userId: d.userId as string,
      cardId: d.cardId,
      name: catalogCard(d.cardId)?.name ?? d.cardName,
      rarity: d.rarity,
      mint: d.mintNumber,
      isNew: !!d.isNew,
      posted: !!d.postedAt,
      fix: fixes.get(d.cardId) ?? null,
    }));
  },
});

/** Envoi d'une photo depuis l'admin (téléphone) : adresse d'envoi du stockage Convex. */
export const imageUploadUrl = mutation({
  args: { sessionToken: v.string() },
  handler: async (ctx, { sessionToken }) => {
    await requireStaff(ctx, sessionToken);
    return await ctx.storage.generateUploadUrl();
  },
});

export const storageMeta = internalQuery({
  args: { storageId: v.id('_storage') },
  handler: async (ctx, { storageId }) => await ctx.db.system.get(storageId),
});

/** Proposition d'image pour une carte (pas encore validée) : remplace l'image proposée avant, s'il y en avait une. */
export const saveProposal = internalMutation({
  args: { byName: v.string(), byUserId: v.id('users'), cardId: v.string(), storageId: v.id('_storage'), source: v.optional(v.string()) },
  handler: async (ctx, a) => {
    const c = catalogCard(a.cardId);
    if (!c) throw new ConvexError('Carte inconnue.');
    const now = Date.now();
    const open = (await ctx.db.query('cardFixes').withIndex('by_card', (q) => q.eq('cardId', c.id)).collect()).find((f) => f.status === 'afaire');
    const note = 'Nouvelle image (6★ tirés)';
    if (open) {
      if (open.imageStorageId && open.imageStorageId !== a.storageId) await ctx.storage.delete(open.imageStorageId).catch(() => undefined);
      await ctx.db.patch(open._id, {
        imageStorageId: a.storageId,
        imageUrl: a.source,
        validatedAt: undefined,
        validatedBy: undefined,
        note: open.note.includes(note) ? open.note : [open.note, note].filter(Boolean).join(' · ').slice(0, 800),
        updatedAt: now,
      });
    } else {
      await ctx.db.insert('cardFixes', { cardId: c.id, note, imageStorageId: a.storageId, ...(a.source ? { imageUrl: a.source } : {}), status: 'afaire', byName: a.byName, createdAt: now, updatedAt: now });
    }
    await ctx.db.insert('adminLog', { byUserId: a.byUserId, byName: a.byName, action: 'image proposée', detail: `${c.name}${a.source ? ` — ${a.source}` : ' — photo envoyée'}`.slice(0, 600), at: now });
    return { name: c.name, url: (await ctx.storage.getUrl(a.storageId)) ?? '' };
  },
});

/**
 * Nouvelle image pour une carte : soit une photo déjà envoyée (`storageId`), soit un lien (`url`) que le serveur
 * télécharge lui-même → même chemin pour les deux, l'image ne dépend plus du site d'origine, et l'aperçu peut la
 * peindre (même origine CORS que le stockage Convex).
 */
export const proposeImage = action({
  args: { sessionToken: v.string(), cardId: v.string(), storageId: v.optional(v.id('_storage')), url: v.optional(v.string()) },
  handler: async (ctx, a): Promise<{ name: string; url: string }> => {
    const me = await ctx.runQuery(internal.adminDash.staffOf, { sessionToken: a.sessionToken });
    const { storageId, source } = await proposalImage(ctx, a);
    return await ctx.runMutation(internal.adminDash.saveProposal, { byName: me.name, byUserId: me.id, cardId: a.cardId, storageId, ...(source ? { source } : {}) });
  },
});

/** (30/11) image d'une proposition : lien téléchargé par le serveur, ou photo déjà envoyée et contrôlée (admin et lanceur) */
export async function proposalImage(ctx: ActionCtx, a: { storageId?: Id<'_storage'>; url?: string }): Promise<{ storageId: Id<'_storage'>; source?: string }> {
  {
    let storageId = a.storageId;
    let source: string | undefined;
    if (!storageId) {
      const url = a.url?.trim() ?? '';
      if (!/^https?:\/\/\S+$/i.test(url)) throw new ConvexError('Colle un lien d’image qui commence par http:// ou https://.');
      let r: Response;
      try {
        r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (cardgamepriv admin)' }, redirect: 'follow' });
      } catch {
        throw new ConvexError('Lien injoignable : télécharge l’image puis envoie-la en photo.');
      }
      const type = (r.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
      if (!r.ok) throw new ConvexError(`Le site refuse l’image (erreur ${r.status}) : télécharge-la puis envoie-la en photo.`);
      if (!IMG_TYPES.includes(type)) throw new ConvexError('Ce lien n’est pas une image (ouvre l’image seule, puis copie son adresse).');
      const blob = await r.blob();
      if (blob.size > IMG_MAX) throw new ConvexError('Image trop lourde (12 Mo max).');
      storageId = await ctx.storage.store(blob);
      source = url.slice(0, 1000);
    } else {
      const meta = await ctx.runQuery(internal.adminDash.storageMeta, { storageId });
      if (!meta) throw new ConvexError('Photo introuvable : renvoie-la.');
      if (!IMG_TYPES.includes(String(meta.contentType ?? '').toLowerCase()) || meta.size > IMG_MAX) {
        await ctx.storage.delete(storageId);
        throw new ConvexError('Photo refusée (png, jpg, webp, avif ou gif, 12 Mo max).');
      }
    }
    return { storageId, ...(source ? { source } : {}) };
  }
}

/** Valider (ou retirer la validation) de l'image proposée d'une carte, après l'aperçu. */
export const validateImage = mutation({
  args: { sessionToken: v.string(), id: v.id('cardFixes'), ok: v.boolean() },
  handler: async (ctx, { sessionToken, id, ok }) => {
    const me = await requireStaff(ctx, sessionToken);
    const f = await ctx.db.get(id);
    if (!f || f.status !== 'afaire') throw new ConvexError('Ligne introuvable (déjà corrigée ?).');
    if (!f.imageStorageId && !f.imageUrl) throw new ConvexError('Pas d’image proposée pour cette carte.');
    const name = catalogCard(f.cardId)?.name ?? f.cardId;
    await ctx.db.patch(id, ok ? { validatedAt: Date.now(), validatedBy: me.displayName, updatedAt: Date.now() } : { validatedAt: undefined, validatedBy: undefined, updatedAt: Date.now() });
    await log(ctx, me, 'image validée', ok ? `${name} : part au prochain patch` : `${name} : validation retirée`);
    return ok ? `${name} : image validée, elle part au prochain patch.` : `${name} : validation retirée.`;
  },
});

/**
 * Pour le PC (scripts/images-validees.mjs, via `npx convex run --prod`) : les images validées pas encore appliquées.
 * Sans jeton : seulement appelable par la ligne de commande (membre de l'équipe Convex).
 */
export const imagesToApply = internalQuery({
  args: {},
  handler: async (ctx) => {
    const open = await ctx.db.query('cardFixes').withIndex('by_status', (q) => q.eq('status', 'afaire')).take(300);
    const out: Array<{ id: string; cardId: string; name: string; url: string; source?: string; validatedBy?: string; validatedAt: number }> = [];
    for (const f of open) {
      if (!f.validatedAt) continue;
      const url = await fixImage(ctx, f);
      if (url) out.push({ id: f._id, cardId: f.cardId, name: catalogCard(f.cardId)?.name ?? f.cardId, url, source: f.imageUrl, validatedBy: f.validatedBy, validatedAt: f.validatedAt });
    }
    return out;
  },
});

/** Après le patch : lignes passées « corrigées », photos retirées du stockage. */
export const markApplied = internalMutation({
  args: { ids: v.array(v.id('cardFixes')), patch: v.optional(v.string()) },
  handler: async (ctx, { ids, patch }) => {
    let n = 0;
    for (const id of ids) {
      const f = await ctx.db.get(id);
      if (!f || f.status === 'fait') continue;
      if (f.imageStorageId) await ctx.storage.delete(f.imageStorageId).catch(() => undefined);
      await ctx.db.patch(id, { status: 'fait', imageStorageId: undefined, updatedAt: Date.now() });
      n++;
    }
    return `${n} carte(s) passée(s) « corrigée »${patch ? ` (${patch})` : ''}.`;
  },
});
