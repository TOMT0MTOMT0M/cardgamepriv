import { v } from 'convex/values';
import { regenOf } from '../src/core/abo';
import { internalAction, internalMutation, internalQuery, query } from './_generated/server';
import { internal } from './_generated/api';
import type { Doc } from './_generated/dataModel';
import { SEASON0_KEY, SEASON0_PLAYER_PACKS, SEASON_CLOSE_AT, seasonKey, seasonReward, seasonStandings, SEASON_TIES } from '../src/core/seasons';

/**
 * (11/11, chantier ouvertures-saisons) SAISONS MENSUELLES DU CLASSEMENT — règles : src/core/seasons.ts.
 *
 * Cron horaire (`tick`) : ouvre la première saison, ajoute les joueurs arrivés en cours de route (point de départ =
 * leur collection du moment), et au changement de mois (heure de Paris) : recalcule tout le classement, FIGE la saison
 * (classement final, boosters, compteurs de podium / victoire qui débloquent cadre et titre), puis ouvre la suivante.
 * Idempotent : une saison `closed` ne se referme jamais, rejouer le cron ne redonne rien.
 *
 * Coût : lit les lignes du classement déjà calculées (`rankRows`, une par joueur) et une saison — rien sur les
 * collections. Écrit seulement quand un joueur arrive ou une fois par mois.
 */

type RankRowLite = { name?: string; avatarUrl?: string; uniques?: number; packsOpened?: number };
const lite = (r: Doc<'rankRows'>) => r.row as RankRowLite;
const baseOf = (r: Doc<'rankRows'>) => ({ userId: r.userId, uniques: lite(r).uniques ?? 0, packs: lite(r).packsOpened ?? 0 });

/** Onglet « Saison » du classement : la saison en cours (points de départ) et les 12 dernières, figées. */
export const board = query({
  args: {},
  handler: async (ctx) => {
    const open = await ctx.db.query('seasons').withIndex('by_status', (q) => q.eq('status', 'open')).first();
    const closed = await ctx.db.query('seasons').withIndex('by_status', (q) => q.eq('status', 'closed')).order('desc').take(12);
    return {
      current: open ? { key: open.key, startAt: open.startAt, bases: open.bases.map((b) => ({ ...b, userId: b.userId as string })) } : null,
      past: closed
        .sort((a, b) => (a.key < b.key ? 1 : -1))
        .map((s) => ({ key: s.key, closedAt: s.closedAt ?? s.startAt, results: (s.results ?? []).map((r) => ({ ...r, userId: r.userId as string })) })),
    };
  },
});

/** Faut-il fermer la saison ouverte ? (le cron recalcule alors tout le classement avant de la figer) */
export const status = internalQuery({
  args: { now: v.number() },
  handler: async (ctx, { now }) => {
    const cur = seasonKey(now);
    const open = await ctx.db.query('seasons').withIndex('by_status', (q) => q.eq('status', 'open')).first();
    if (open) return { rollover: open.key < cur || now >= (SEASON_CLOSE_AT[open.key] ?? Infinity) };
    // creux après une clôture avancée : la saison suivante s'ouvre sur des lignes fraîches
    return { rollover: !(await ctx.db.query('seasons').withIndex('by_key', (q) => q.eq('key', cur)).first()) };
  },
});

/** Ouvre / complète / ferme la saison selon l'instant donné. Idempotent. */
export const advance = internalMutation({
  args: { now: v.number() },
  handler: async (ctx, { now }) => {
    const cur = seasonKey(now);
    const open = await ctx.db.query('seasons').withIndex('by_status', (q) => q.eq('status', 'open')).first();
    const rows = await ctx.db.query('rankRows').collect();
    if (!open) {
      // première saison (ou toutes fermées) : une saison déjà figée pour ce mois ne se rouvre pas
      if (await ctx.db.query('seasons').withIndex('by_key', (q) => q.eq('key', cur)).first()) return { action: 'none' as const, key: cur };
      await ctx.db.insert('seasons', { key: cur, status: 'open', startAt: now, bases: rows.map(baseOf) });
      return { action: 'opened' as const, key: cur };
    }
    // fin du mois, ou clôture avancée (SEASON_CLOSE_AT : saison 0 figée le 30/11 à 22 h)
    const monthOver = open.key < cur;
    if (!monthOver && now < (SEASON_CLOSE_AT[open.key] ?? Infinity)) {
      // joueurs arrivés en cours de saison : leur point de départ = maintenant
      const have = new Set(open.bases.map((b) => b.userId as string));
      const add = rows.filter((r) => !have.has(r.userId)).map(baseOf);
      if (add.length) await ctx.db.patch(open._id, { bases: [...open.bases, ...add] });
      return { action: add.length ? ('joined' as const) : ('none' as const), key: open.key, added: add.length };
    }
    // ── fin de saison : classement final, récompenses, historique
    const standings = seasonStandings(
      rows.map((r) => ({ userId: r.userId as string, name: lite(r).name ?? '?', avatarUrl: lite(r).avatarUrl, uniques: lite(r).uniques ?? 0, packsOpened: lite(r).packsOpened ?? 0 })),
      open.bases.map((b) => ({ ...b, userId: b.userId as string })),
      SEASON_TIES[open.key],
    );
    const results: NonNullable<Doc<'seasons'>['results']> = [];
    let rank = 0;
    let lastSrc = 0;
    for (const s of standings) {
      // saison 0 : le titre « Participant » se gagne aux boosters ouverts, même sans être classé
      const player = open.key === SEASON0_KEY && s.packs >= SEASON0_PLAYER_PACKS;
      if (!s.rank && !player) continue;
      const u = await ctx.db.get(s.userId as Doc<'users'>['_id']);
      if (!u || u.bannedAt) continue;
      if (!s.rank) {
        await ctx.db.patch(u._id, { season0Player: 1 });
        continue;
      }
      // rang du classement (ex æquo compris) ; un banni écarté ne laisse pas de trou
      if (s.rank !== lastSrc) (lastSrc = s.rank), rank++;
      const { boosters, god } = seasonReward(open.key, rank);
      const regen = regenOf(u, now);
      await ctx.db.patch(u._id, {
        packBalance: regen.balance + boosters,
        packRegenAt: regen.regenAt,
        ...(god ? { godPacks: (u.godPacks ?? 0) + 1 } : {}),
        ...(rank <= 3 ? { seasonPodiums: (u.seasonPodiums ?? 0) + 1 } : {}),
        ...(rank === 1 ? { seasonWins: (u.seasonWins ?? 0) + 1 } : {}),
        ...(open.key === SEASON0_KEY && rank <= 3 ? { season0Top: 1 } : {}),
        ...(player ? { season0Player: 1 } : {}),
      });
      results.push({ userId: u._id, name: s.name, ...(s.avatarUrl ? { avatarUrl: s.avatarUrl } : {}), rank, gained: s.gained, packs: s.packs, boosters, ...(god ? { god } : {}) });
    }
    await ctx.db.patch(open._id, { status: 'closed', closedAt: now, results });
    // clôture avancée : la suivante s'ouvre au changement de mois (branche `!open`), sur les lignes de ce moment-là
    if (monthOver) await ctx.db.insert('seasons', { key: cur, status: 'open', startAt: now, bases: rows.map(baseOf) });
    // (30/11) saison 0 figée : le récap de chaque joueur (« Wrapped », convex/seasonRecap.ts) se calcule dans la foulée
    // (05/12, Hugo) puis à CHAQUE clôture de saison : récap de la saison qui vient de finir
    await ctx.scheduler.runAfter(0, internal.seasonRecap.build, { key: open.key });
    return { action: 'closed' as const, key: open.key, next: monthOver ? cur : null, rewarded: results.length };
  },
});

/** Cron horaire. `now` : pour les tests (et un rattrapage à la main). */
export const tick = internalAction({
  args: { now: v.optional(v.number()) },
  handler: async (ctx, { now }): Promise<{ action: string; key: string }> => {
    const t = now ?? Date.now();
    const st = await ctx.runQuery(internal.seasons.status, { now: t });
    // fin de mois : tout le monde recalculé d'abord (lignes fraîches pour le classement final)
    if (st.rollover) await ctx.runAction(internal.profiles.refreshRanks, { all: true });
    return await ctx.runMutation(internal.seasons.advance, { now: t });
  },
});
