import { query } from './_generated/server';

/**
 * (V3, 30/11, retours Hugo) COURSE AUX TITRES UNIQUES — le meneur de chaque titre parmi tous les joueurs (page
 * Succès, onglet « Succès d'albums »). Le document est tenu par le cron du classement et `refreshMyRank` à partir des
 * compteurs qu'ils viennent de calculer (convex/rankInc.ts, `updateRace` : aucune collection relue pour ça).
 * Ce module ne charge pas le catalogue de cartes (cf. catalogImports.test.ts) : il ne fait que lire ce document.
 */

/**
 * Le meneur de chaque titre : UN document lu, à la demande (lecture ponctuelle, pas d'abonnement).
 * Titre absent : personne n'a encore de carte de l'album (ou le cron n'est pas encore passé depuis la mise en ligne).
 */
export const race = query({
  args: {},
  handler: async (ctx) => {
    const d = await ctx.db.query('titleRace').withIndex('by_key', (q) => q.eq('key', 'lead')).first();
    return (d?.rows ?? []).map((r) => ({ titleId: r.t, userId: r.u as string, name: r.n, have: r.h, total: r.of }));
  },
});
