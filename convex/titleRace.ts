import { v } from 'convex/values';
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
/**
 * Clé du document. (30/11) 'lead' → 'lead2' : le premier document (staging) n'avait que les joueurs recalculés après la
 * mise en ligne ; une clé neuve déclenche le remplissage complet du premier passage (rankInc.ts, `updateRace`).
 */
export const RACE_KEY = 'lead2';

export const race = query({
  // (30/11) jeton accepté et ignoré : la V3 du 30/11 20 h 28 l'envoyait (net.ask) et la lecture était refusée
  args: { sessionToken: v.optional(v.string()) },
  handler: async (ctx) => {
    const d = await ctx.db.query('titleRace').withIndex('by_key', (q) => q.eq('key', RACE_KEY)).first();
    return (d?.rows ?? []).map((r) => ({ titleId: r.t, userId: r.u as string, name: r.n, have: r.h, total: r.of }));
  },
});
