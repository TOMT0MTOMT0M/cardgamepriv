import { v } from 'convex/values';
import { mutation, query, type QueryCtx } from './_generated/server';
import type { Doc, Id } from './_generated/dataModel';
import { getUserIdByToken } from './auth';

/**
 * BATTLE (16/12, Hugo — docs/chantiers/battle.md, règles : src/core/battle.ts). Mise en pièces débitée en entrant, sans
 * retrait ; départ quand c'est plein, sinon à l'échéance (tâche programmée `expire`) ; tout est tiré en UNE mutation au
 * départ, les joueurs regardent la rediffusion quand ils reviennent.
 * Ce module ne fait que LIRE (lobby, rediffusion : les appels fréquents) et ne charge pas le catalogue de cartes
 * (catalogImports.test.ts). Créer, rejoindre, l'échéance et le tirage sont dans convex/games.ts (pièces : econLib).
 */
/** lobby : battles en attente lues au plus (index by_status) */
const LOBBY_OPEN = 60;


export async function friendIds(ctx: QueryCtx, userId: Id<'users'>): Promise<Set<Id<'users'>>> {
  const a = await ctx.db.query('friendships').withIndex('by_requester', (q) => q.eq('requesterId', userId).eq('status', 'accepted')).take(500);
  const b = await ctx.db.query('friendships').withIndex('by_addressee', (q) => q.eq('addresseeId', userId).eq('status', 'accepted')).take(500);
  return new Set([...a.map((f) => f.addresseeId), ...b.map((f) => f.requesterId)]);
}

/** la rediffusion a été vue : plus de « Ta battle est prête » */
export const markSeen = mutation({
  args: { sessionToken: v.string(), battleId: v.id('battles') },
  handler: async (ctx, { sessionToken, battleId }) => {
    const userId = await getUserIdByToken(ctx, sessionToken);
    if (!userId) return;
    const b = await ctx.db.get(battleId);
    if (!b || b.status !== 'done' || !b.players.some((p) => p.userId === userId) || (b.seenBy ?? []).includes(userId)) return;
    await ctx.db.patch(battleId, { seenBy: [...(b.seenBy ?? []), userId] });
  },
});

/** résumé pour le lobby (pas de cartes ; le gagnant seulement si la rediffusion a été vue) */
function summary(b: Doc<'battles'>, me: Id<'users'> | null) {
  const mine = !!me && b.players.some((p) => p.userId === me);
  const seen = !!me && (b.seenBy ?? []).includes(me);
  return {
    _id: b._id,
    status: b.status,
    teams: b.teams,
    size: b.size,
    packs: b.packs,
    price: b.price,
    friendsOnly: b.friendsOnly,
    deadline: b.deadline,
    players: b.players,
    createdAt: b.createdAt,
    resolvedAt: b.resolvedAt,
    mine,
    /** à regarder : finie, j'y étais, pas encore vue */
    ready: b.status === 'done' && mine && !seen,
    winners: b.status === 'done' && (!mine || seen) ? b.result?.winners : undefined,
  };
}
export type BattleSummary = ReturnType<typeof summary>;

/** lobby : battles en attente visibles (publiques, ou d'un ami), et mes 20 dernières */
export const lobby = query({
  args: { sessionToken: v.string() },
  handler: async (ctx, { sessionToken }) => {
    const me = await getUserIdByToken(ctx, sessionToken);
    const open = await ctx.db.query('battles').withIndex('by_status', (q) => q.eq('status', 'open')).take(LOBBY_OPEN);
    const friends = me && open.some((b) => b.friendsOnly) ? await friendIds(ctx, me) : new Set<Id<'users'>>();
    const visible = open.filter((b) => !b.friendsOnly || b.creatorId === me || friends.has(b.creatorId) || b.players.some((p) => p.userId === me));
    const entries = me ? await ctx.db.query('battleEntries').withIndex('by_user', (q) => q.eq('userId', me)).order('desc').take(20) : [];
    const mineDocs = (await Promise.all(entries.map((e) => ctx.db.get(e.battleId)))).filter((b): b is Doc<'battles'> => !!b);
    return { open: visible.map((b) => summary(b, me)), mine: mineDocs.map((b) => summary(b, me)) };
  },
});

/** une battle, avec son résultat (la rediffusion le montre manche par manche) */
export const get = query({
  args: { sessionToken: v.string(), battleId: v.id('battles') },
  handler: async (ctx, { sessionToken, battleId }) => {
    const me = await getUserIdByToken(ctx, sessionToken);
    const b = await ctx.db.get(battleId);
    if (!b) return null;
    return { ...summary(b, me), result: b.result ?? null };
  },
});

/**
 * (lot 4) CLASSEMENT des battles : les plus victorieux et les plus gros gains (étoiles remportées en une battle).
 * Lecture ponctuelle (le client ne s'y abonne pas) : au plus 2 × 15 lignes par index.
 */
export const ranking = query({
  args: {},
  handler: async (ctx) => {
    const row = (r: Doc<'battleStats'>) => ({ userId: r.userId, name: r.name, ...(r.avatarUrl ? { avatarUrl: r.avatarUrl } : {}), played: r.played, wins: r.wins, best: r.best });
    const wins = await ctx.db.query('battleStats').withIndex('by_wins', (q) => q.gt('wins', 0)).order('desc').take(15);
    const best = await ctx.db.query('battleStats').withIndex('by_best', (q) => q.gt('best', 0)).order('desc').take(15);
    return { wins: wins.map(row), best: best.map(row) };
  },
});
