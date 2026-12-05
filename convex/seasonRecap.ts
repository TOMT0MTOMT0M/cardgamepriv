import { v } from 'convex/values';
import { internalMutation, mutation, query, type MutationCtx } from './_generated/server';
import { internal } from './_generated/api';
import type { Doc } from './_generated/dataModel';
import { getUserIdByToken } from './auth';
// (audit perf V3 n°10) rien qui charge le catalogue (inventory.ts, econLib.ts, core/streak.ts) : convex/catalogImports.test.ts
import { missionDay } from '../src/core/parisTime';
import { beatPct, invSummary, rankIn, topThemeOf, type SeasonRecap } from '../src/core/seasonRecap';

/**
 * (30/11, demande de Tom) RÉCAP DE LA SAISON 0 (« Wrapped ») — règles et forme des données : src/core/seasonRecap.ts.
 *
 * Calculé UNE fois, juste après la clôture de la saison (convex/seasons.ts, `advance`, à minuit le 1er décembre) :
 * `build` passe les joueurs un par un (une mutation chacun : sa collection seule, sous les limites de Convex), puis
 * `finish` compare tout le monde (part des joueurs battus aux boosters, place en complétion). Le jeu lit ensuite une
 * ligne par joueur (`mine`, lecture ponctuelle) et la marque vue (`markSeen`) : rien n'est réécrit sur `users`.
 *
 * Coût : une lecture de chaque collection une seule fois (≈ la taille de `inventory`), puis ~1 Ko par joueur et par visite.
 * À la main (rattrapage, recalcul) :
 *   npx convex run seasonRecap:build '{"key":"2026-11"}'
 */

/** série encore vivante (comptée aujourd'hui ou hier), comme sur le profil (convex/profiles.ts, liveStreak) */
function liveStreak(u: Doc<'users'>, now: number): number {
  const s = u.streak;
  return s && (s.day === missionDay(now) || s.day === missionDay(now - 86_400_000)) ? s.count : 0;
}

async function buildOne(ctx: MutationCtx, u: Doc<'users'>, season: Doc<'seasons'>, now: number) {
  if (u.bannedAt || !u.totalPacksOpened) return;
  const results = season.results ?? [];
  const res = results.find((r) => r.userId === u._id);
  // collection entière du joueur (comme `invOf`, convex/inventory.ts, sans le tri)
  const rows = await ctx.db.query('inventory').withIndex('by_user_card_rarity', (q) => q.eq('userId', u._id)).collect();
  const inv = invSummary(rows, season.closedAt ?? now);
  const rr = await ctx.db.query('rankRows').withIndex('by_user', (q) => q.eq('userId', u._id)).first();
  const st = (rr?.stats ?? null) as { uniques?: number; total?: number; worldUniques?: number; gamingUniques?: number; popUniques?: number; sportUniques?: number } | null;
  const data: SeasonRecap = {
    key: season.key,
    name: u.displayName,
    ...(u.avatarUrl ? { avatarUrl: u.avatarUrl } : {}),
    rank: res?.rank ?? 0,
    ranked: results.length,
    gained: res?.gained ?? 0,
    reward: res?.boosters ?? 0,
    god: !!res?.god,
    // `finish` les remplit en comparant tout le monde
    overallRank: 0,
    players: 0,
    packs: u.totalPacksOpened,
    packsBeat: 0,
    ...inv,
    uniques: st?.uniques ?? 0,
    total: st?.total ?? 0,
    topTheme: topThemeOf(st),
    trades: u.totalTrades ?? 0,
    burned: u.econ?.burned ?? 0,
    streak: liveStreak(u, now),
  };
  const old = await ctx.db
    .query('seasonRecaps')
    .withIndex('by_user_key', (q) => q.eq('userId', u._id).eq('key', season.key))
    .first();
  if (old) await ctx.db.patch(old._id, { data, builtAt: now });
  else await ctx.db.insert('seasonRecaps', { userId: u._id, key: season.key, data, builtAt: now });
}

/** Calcule (ou recalcule : les « vu » sont gardés) le récap de chaque joueur d'une saison FERMÉE. Un joueur par passage. */
export const build = internalMutation({
  args: { key: v.string(), cursor: v.optional(v.union(v.string(), v.null())) },
  handler: async (ctx, { key, cursor }) => {
    const season = await ctx.db.query('seasons').withIndex('by_key', (q) => q.eq('key', key)).first();
    if (!season || season.status !== 'closed') return { skipped: `saison ${key} pas encore fermée` };
    const page = await ctx.db.query('users').paginate({ cursor: cursor ?? null, numItems: 1 });
    const now = Date.now();
    for (const u of page.page) await buildOne(ctx, u, season, now);
    if (!page.isDone) await ctx.scheduler.runAfter(0, internal.seasonRecap.build, { key, cursor: page.continueCursor });
    else await ctx.scheduler.runAfter(0, internal.seasonRecap.finish, { key });
    return { next: !page.isDone };
  },
});

/** Dernier passage : comparaisons entre joueurs (part battue aux boosters, place en complétion). */
export const finish = internalMutation({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const all = await ctx.db.query('seasonRecaps').withIndex('by_key', (q) => q.eq('key', key)).collect();
    const packs = all.map((r) => (r.data as SeasonRecap).packs);
    const uniques = all.map((r) => (r.data as SeasonRecap).uniques);
    for (const r of all) {
      const d = r.data as SeasonRecap;
      const next = { ...d, packsBeat: beatPct(d.packs, packs), overallRank: rankIn(d.uniques, uniques), players: all.length };
      if (next.packsBeat !== d.packsBeat || next.overallRank !== d.overallRank || next.players !== d.players) await ctx.db.patch(r._id, { data: next });
    }
    console.log(`[recap] saison ${key} : ${all.length} récaps prêts`);
    return { recaps: all.length };
  },
});

/** Mon récap de la dernière saison close (null : pas encore calculé, ou pas joué). Lecture ponctuelle (pas d'abonnement). */
export const mine = query({
  args: { sessionToken: v.optional(v.string()) },
  handler: async (ctx, { sessionToken }) => {
    const userId = await getUserIdByToken(ctx, sessionToken);
    if (!userId) return null;
    const r = await ctx.db
      .query('seasonRecaps')
      .withIndex('by_user_key', (q) => q.eq('userId', userId))
      .order('desc')
      .first(); // (05/12) le récap de la DERNIÈRE saison close (clé « AAAA-MM » : l'ordre de l'index est l'ordre des saisons)
    return r ? { data: r.data as SeasonRecap, seen: !!r.seenAt } : null;
  },
});

/** Le récap a été montré d'office : il ne le sera plus (il reste dans le profil). */
export const markSeen = mutation({
  args: { sessionToken: v.string() },
  handler: async (ctx, { sessionToken }) => {
    const userId = await getUserIdByToken(ctx, sessionToken);
    if (!userId) return;
    const r = await ctx.db
      .query('seasonRecaps')
      .withIndex('by_user_key', (q) => q.eq('userId', userId))
      .order('desc')
      .first(); // (05/12) le récap de la DERNIÈRE saison close (clé « AAAA-MM » : l'ordre de l'index est l'ordre des saisons)
    if (r && !r.seenAt) await ctx.db.patch(r._id, { seenAt: Date.now() });
  },
});
