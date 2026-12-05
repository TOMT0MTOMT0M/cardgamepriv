/**
 * (30/11) LANCEUR CLAUDE › Admin (outils/lanceur/serveur.mjs) — fonctions INTERNES appelées par `npx convex run` depuis
 * le PC de Tom ou de Hugo. Seul un membre de l'équipe Convex connecté (`npx convex login`) peut les appeler : pas de
 * jeton de jeu, pas de lien signé, rien d'ouvert aux joueurs.
 *
 * Lues seulement quand la catégorie Admin du lanceur est ouverte et visible, et de façon légère :
 *  - `direct` (toutes les 4 s) : état du réparateur + passage en cours avec ses étapes (1 à 2 documents) ;
 *  - `bot` (quand un passage finit, ou toutes les 60 s) : file, résultats avec image avant / après ;
 *  - `drops` (à l'ouverture, toutes les 3 min) : 6★ tirés sur 7 jours, image proposée ;
 *  - `memoire` (sur demande) : leçons du réparateur.
 * Actions : `botAction` (mêmes gestes que la fiche du MP : publier, annuler, valider, relancer), `uploadUrl`,
 * `proposer`, `valider` (mêmes gestes que l'onglet « 6★ tirés » de /admin/ : table cardFixes, prochain patch).
 */
import { v, ConvexError } from 'convex/values';
import { internalAction, internalMutation, internalQuery, type QueryCtx } from './_generated/server';
import { internal } from './_generated/api';
import type { Doc } from './_generated/dataModel';
import { artPath, catalogEntry, cardFamily, hasArt } from '../src/core/sets/themes';
import { proposalImage } from './adminDash';
import { starsOf } from './imageAgentLib';

const SITE = () => (process.env.PUBLIC_SITE_URL ?? 'https://cardgamepriv.pages.dev').trim().replace(/\/+$/, '');
const DAY = 86_400_000;
const DROP_DAYS = 7;

/** nom, famille, étoiles et image du catalogue (l'image « avant » d'un remplacement) */
function carte(cardId: string) {
  const e = catalogEntry(cardId);
  if (!e) return { name: cardId, family: '', stars: 0, art: '' };
  return { name: e.name, family: cardFamily(cardId)?.family ?? '', stars: starsOf(e.rarity), art: hasArt(e) ? `${SITE()}/${artPath(e)}` : '' };
}

function etat(s: Doc<'imageAgent'> | null) {
  return s
    ? { pausedUntil: s.pausedUntil ?? 0, pauseReason: s.pauseReason ?? '', runsToday: s.runsToday, costToday: s.costToday, costMonth: s.costMonth, month: s.month }
    : null;
}

const fiche = (j: Doc<'imageJobs'>) => ({
  id: j._id as string,
  cardId: j.cardId,
  ...carte(j.cardId),
  status: j.status,
  diagnosis: j.diagnosis ?? '',
  note: j.note ?? '',
  hint: j.hint ?? '',
  runs: j.runs,
  reporters: j.reporters.length,
  cost: j.cost,
  at: j.updatedAt,
  startedAt: j.runStartedAt ?? 0,
  steps: j.steps ?? [],
});

async function dernierRemplacement(ctx: QueryCtx, cardId: string) {
  const f = (await ctx.db.query('imageFixes').withIndex('by_card', (q) => q.eq('cardId', cardId)).order('desc').take(1))[0];
  if (!f) return null;
  return {
    id: f._id as string,
    state: f.state,
    after: `${SITE()}/art/${f.file}`,
    diagnosis: f.diagnosis,
    rationale: f.rationale,
    provenance: f.provenance,
    source: f.source,
    sourcePage: f.sourcePage ?? '',
    feedback: f.feedback ?? '',
    cost: f.cost,
    at: f.createdAt,
  };
}

/** toutes les 4 s, lanceur ouvert sur Admin : état + passage en cours (avec ses étapes) */
export const direct = internalQuery({
  args: {},
  handler: async (ctx) => {
    const s = await ctx.db.query('imageAgent').first();
    const running = await ctx.db.query('imageJobs').withIndex('by_status', (q) => q.eq('status', 'encours')).take(2);
    return { now: Date.now(), state: etat(s), running: running.map(fiche) };
  },
});

/** vue complète du réparateur : en attente, puis les résultats récents avec l'image avant / après */
export const bot = internalQuery({
  args: {},
  handler: async (ctx) => {
    const jobs: Doc<'imageJobs'>[] = [];
    const PRIS = { encours: 2, attente: 20, doute: 20, echec: 10, remplacee: 16, gardee: 10 } as const;
    for (const st of Object.keys(PRIS) as Array<keyof typeof PRIS>) jobs.push(...(await ctx.db.query('imageJobs').withIndex('by_status', (q) => q.eq('status', st)).order('desc').take(PRIS[st])));
    jobs.sort((a, b) => b.updatedAt - a.updatedAt);
    const out = [];
    for (const j of jobs) out.push({ ...fiche(j), fix: j.status === 'attente' ? null : await dernierRemplacement(ctx, j.cardId) });
    return { now: Date.now(), state: etat(await ctx.db.query('imageAgent').first()), jobs: out };
  },
});

/** mémoire du réparateur (sur demande) */
export const memoire = internalQuery({
  args: {},
  handler: async (ctx) =>
    (await ctx.db.query('imageLessons').take(300))
      .sort((a, b) => b.weight - a.weight)
      .map((l) => ({ id: l._id as string, text: l.text, scope: l.scope, weight: l.weight, wins: l.wins, fails: l.fails, origin: l.origin })),
});

/** gestes de la fiche du MP, depuis le lanceur : l'index R2 est republié tout de suite quand il le faut */
export const botAction = internalAction({
  args: {
    action: v.union(v.literal('annuler'), v.literal('reessayer'), v.literal('valider'), v.literal('relancer'), v.literal('publier'), v.literal('oublier'), v.literal('cestbon')),
    fixId: v.optional(v.string()),
    jobId: v.optional(v.string()),
    lessonId: v.optional(v.string()),
    text: v.optional(v.string()),
  },
  handler: async (ctx, a): Promise<{ ok: boolean; msg: string }> => {
    if (a.action === 'oublier') {
      const ok = await ctx.runMutation(internal.imageAgent.deleteLesson, { lessonId: a.lessonId ?? '' });
      return { ok, msg: ok ? 'Leçon retirée de la mémoire.' : 'Leçon introuvable.' };
    }
    const r = await ctx.runMutation(internal.imageAgent.ficheAct, { action: a.action, ...(a.fixId ? { fixId: a.fixId } : {}), ...(a.jobId ? { jobId: a.jobId } : {}), text: a.text ?? '' });
    let msg = r.msg;
    if (r.publish) await ctx.runAction(internal.imageAgentRun.publishIndex, {}).catch(() => (msg += ' (index pas encore republié : la tâche de 15 min s’en charge)'));
    return { ok: r.ok, msg };
  },
});

/** 6★ et secrètes tirés sur 7 jours, avec la carte peinte envoyée sur Discord (si encore gardée) et l'image proposée */
export const drops = internalQuery({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query('dropShots')
      .withIndex('by_creation_time', (q) => q.gt('_creationTime', Date.now() - DROP_DAYS * DAY))
      .order('desc')
      .take(400);
    // (05/12, Hugo) cartes au design validé : plus jamais dans la liste, même tirées à nouveau
    const okIds = new Set((await ctx.db.query('designOk').take(3000)).map((d) => d.cardId));
    const open = await ctx.db.query('cardFixes').withIndex('by_status', (q) => q.eq('status', 'afaire')).take(300);
    const fixes = new Map<string, { id: string; image: string; validatedAt: number; validatedBy: string; by: string }>();
    for (const f of open) {
      if (!f.imageUrl && !f.imageStorageId) continue;
      const image = f.imageStorageId ? ((await ctx.storage.getUrl(f.imageStorageId)) ?? '') : (f.imageUrl ?? '');
      fixes.set(f.cardId, { id: f._id as string, image, validatedAt: f.validatedAt ?? 0, validatedBy: f.validatedBy ?? '', by: f.byName });
    }
    const out = [];
    for (const d of rows) {
      if (okIds.has(d.cardId)) continue;
      out.push({
        id: d._id as string,
        at: d.createdAt,
        player: d.displayName,
        cardId: d.cardId,
        ...carte(d.cardId),
        rarity: d.rarity,
        mint: d.mintNumber,
        isNew: !!d.isNew,
        shot: d.storageId ? ((await ctx.storage.getUrl(d.storageId)) ?? '') : '',
        fix: fixes.get(d.cardId) ?? null,
      });
    }
    return { now: Date.now(), drops: out };
  },
});

/** (05/12, Hugo) « Design validé » : la carte sort pour de bon de la liste des 6★ tirés (`ok: false` l'y remet) */
export const designOk = internalMutation({
  args: { cardId: v.string(), ok: v.boolean(), by: v.string() },
  handler: async (ctx, { cardId, ok, by }) => {
    const e = catalogEntry(cardId);
    if (!e) throw new ConvexError('Carte inconnue.');
    const row = await ctx.db.query('designOk').withIndex('by_card', (q) => q.eq('cardId', cardId)).first();
    if (ok && !row) await ctx.db.insert('designOk', { cardId, by: by.slice(0, 40), at: Date.now() });
    if (!ok && row) await ctx.db.delete(row._id);
    return ok ? `${e.name} : design validé, elle ne revient plus dans la liste.` : `${e.name} : remise dans la liste.`;
  },
});

/** adresse d'envoi d'une photo (le lanceur y poste le fichier choisi, puis appelle `proposer` avec le storageId) */
export const uploadUrl = internalMutation({ args: {}, handler: async (ctx) => await ctx.storage.generateUploadUrl() });

/** membre de l'équipe par son nom (Tom, Hugo) : signe la proposition dans le journal de l'admin */
export const equipier = internalQuery({
  args: { name: v.string() },
  handler: async (ctx, { name }) => {
    const q = name.trim().toLowerCase();
    const staff = (await ctx.db.query('users').collect()).filter((u) => u.isAdmin || u.isModerator);
    const u = staff.find((x) => x.displayName.toLowerCase() === q || x.username.toLowerCase() === q) ?? staff.find((x) => x.displayName.toLowerCase().includes(q));
    if (!u) throw new ConvexError(`« ${name} » n’est pas dans l’équipe.`);
    return { id: u._id, name: u.displayName };
  },
});

/** nouvelle image pour une carte (lien ou photo) : même chemin que l'onglet « 6★ tirés » de /admin/ */
export const proposer = internalAction({
  args: { cardId: v.string(), by: v.string(), url: v.optional(v.string()), storageId: v.optional(v.id('_storage')) },
  handler: async (ctx, a): Promise<{ name: string; url: string }> => {
    const me = await ctx.runQuery(internal.lanceurAdmin.equipier, { name: a.by });
    const { storageId, source } = await proposalImage(ctx, a);
    return await ctx.runMutation(internal.adminDash.saveProposal, { byName: me.name, byUserId: me.id, cardId: a.cardId, storageId, ...(source ? { source } : {}) });
  },
});

/** valider (ou retirer la validation de) l'image proposée : elle part au prochain patch (scripts/images-validees.mjs) */
export const valider = internalMutation({
  args: { id: v.string(), ok: v.boolean(), by: v.string() },
  handler: async (ctx, { id, ok, by }) => {
    const fid = ctx.db.normalizeId('cardFixes', id);
    const f = fid ? await ctx.db.get(fid) : null;
    if (!f || f.status !== 'afaire') throw new ConvexError('Ligne introuvable (déjà corrigée ?).');
    if (!f.imageStorageId && !f.imageUrl) throw new ConvexError('Pas d’image proposée pour cette carte.');
    const name = catalogEntry(f.cardId)?.name ?? f.cardId;
    await ctx.db.patch(f._id, ok ? { validatedAt: Date.now(), validatedBy: by.slice(0, 40), updatedAt: Date.now() } : { validatedAt: undefined, validatedBy: undefined, updatedAt: Date.now() });
    return ok ? `${name} : image validée, elle part au prochain patch.` : `${name} : validation retirée.`;
  },
});
