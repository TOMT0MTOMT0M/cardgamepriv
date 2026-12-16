import { v } from 'convex/values';
import { internalMutation, internalQuery, type MutationCtx, type QueryCtx } from './_generated/server';
import { internal } from './_generated/api';
import type { Doc, Id } from './_generated/dataModel';
import { artPath, catalogEntry, cardFamily, hasArt, licenceOf, subthemeById, themeById, thumbPath } from '../src/core/sets/themes';
import {
  CONFIRM_AFTER_MS,
  CONSOLIDATE_OVER,
  LEASE_MS,
  LIVE_FIX,
  MAX_FIXES_CARD,
  MAX_RETRIES,
  MAX_RUNS_CARD,
  MAX_RUNS_DAY,
  PER_PLAYER_DAY,
  REPORT_DELAY_MS,
  SEED_LESSONS,
  month,
  pickLessons,
  scopesOf,
  starsOf,
  today,
  type CardCtx,
  type LessonRow,
} from './imageAgentLib';

/**
 * (30/11) RÉPARATEUR D'IMAGES AUTOMATIQUE — file d'attente, mémoire et état (runtime Convex ordinaire).
 * L'agent lui-même (appels à Claude, recherche, recadrage, R2, MP Discord) est dans convex/imageAgentRun.ts.
 *
 *  - suggestions.submit (bouton 🖼) → enqueueImageReport : une fiche par carte (imageJobs), passage 2 min plus tard ;
 *  - claim : UN passage à la fois (bail de 10 min), contexte complet de la carte (catalogue du serveur, jamais ce
 *    qu'envoie le téléphone), leçons de la mémoire qui la concernent ;
 *  - addCost après chaque appel payant (coût juste même si le passage est coupé) ; finish / release : résultat,
 *    suggestions de la carte rangées, pause générale (crédits, clé) ;
 *  - tick (toutes les 15 min) : passages plantés remis en file, pause levée, index R2 republié s'il est en retard,
 *    images tenues 14 jours confirmées, fusion de la mémoire quand elle grossit trop.
 * Plafonds de dépense FACULTATIFS (aucun par défaut, choix de Tom) : IMGFIX_MAX_COST_DAY, IMGFIX_MAX_COST_MONTH (dollars).
 */

const SITE = () => (process.env.PUBLIC_SITE_URL ?? 'https://cardgamepriv.pages.dev').trim().replace(/\/+$/, '');
const maxRunsDay = () => Number(process.env.IMGFIX_MAX_RUNS_DAY) || MAX_RUNS_DAY;
const maxCost = (k: 'IMGFIX_MAX_COST_DAY' | 'IMGFIX_MAX_COST_MONTH') => Number(process.env[k]) || Infinity;

/** cartes dont l'image n'est pas lue dans le catalogue généré (sets écrits à la main, Merveilles en 3D) : pas de remplacement automatique */
export function isHandmade(cardId: string): boolean {
  const e = catalogEntry(cardId);
  if (!e) return true;
  if (e.themeId === 'bebous' || cardId.startsWith('mrv-')) return true;
  const g = subthemeById(e.subthemeId)?.group?.id ?? '';
  return g === 'pokemon' || g === 'valorant' || g === 'lol' || g === 'cs';
}

async function getState(ctx: QueryCtx): Promise<Doc<'imageAgent'> | null> {
  return await ctx.db.query('imageAgent').first();
}
async function ensureState(ctx: MutationCtx, now: number): Promise<Doc<'imageAgent'>> {
  const s = await getState(ctx);
  if (s) {
    const patch: Partial<Doc<'imageAgent'>> = {};
    if (s.day !== today(now)) Object.assign(patch, { day: today(now), runsToday: 0, costToday: 0 });
    if (s.month !== month(now)) Object.assign(patch, { month: month(now), costMonth: 0 });
    if (Object.keys(patch).length) await ctx.db.patch(s._id, patch);
    return { ...s, ...patch };
  }
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const secret = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  const id = await ctx.db.insert('imageAgent', { day: today(now), runsToday: 0, costToday: 0, month: month(now), costMonth: 0, secret, seeded: false });
  return (await ctx.db.get(id))!;
}
/** l'index des remplacements (R2) est à republier */
async function bumpIndex(ctx: MutationCtx) {
  const s = await ensureState(ctx, Date.now());
  await ctx.db.patch(s._id, { indexRev: (s.indexRev ?? 0) + 1 });
}

/**
 * Remplacement visible d'une carte. Celui dont `prev` n'est plus le fichier du catalogue (ré-illustration à la main
 * depuis) n'est plus montré par le jeu : il ne compte plus.
 */
async function liveFixOf(ctx: QueryCtx, cardId: string): Promise<Doc<'imageFixes'> | null> {
  const rows = await ctx.db.query('imageFixes').withIndex('by_card', (q) => q.eq('cardId', cardId)).order('desc').take(6);
  const f = rows.find((x) => LIVE_FIX.includes(x.state)) ?? null;
  return f && catalogEntry(cardId)?.file === f.prev ? f : null;
}

/** signalements encore ouverts d'une carte (index par carte : quelques documents) */
async function openReports(ctx: QueryCtx, cardId: string) {
  const out: Doc<'suggestions'>[] = [];
  for (const status of ['nouvelle', 'vue'] as const) out.push(...(await ctx.db.query('suggestions').withIndex('by_card', (q) => q.eq('cardId', cardId).eq('status', status)).take(50)));
  return out.filter((s) => s.kind === 'design');
}

async function bumpLessons(ctx: MutationCtx, ids: Id<'imageLessons'>[], d: number) {
  const now = Date.now();
  for (const id of ids) {
    const l = await ctx.db.get(id);
    if (l) await ctx.db.patch(id, d > 0 ? { weight: l.weight + d, wins: l.wins + 1, updatedAt: now } : { weight: l.weight + d, fails: l.fails + 1, updatedAt: now });
  }
}

// ───────────────────────────────────────────────────────────── signalement → file
/**
 * Appelé par suggestions.submit pour un signalement d'image. `shown` = image que le joueur voyait (fichier du
 * remplacement, ou du catalogue) — absent pour un jeu d'avant ce patch. Renvoie une note quand le signalement est déjà
 * réglé (image remplacée depuis : la suggestion est rangée « traitée » tout de suite).
 */
export async function enqueueImageReport(
  ctx: MutationCtx,
  a: { cardId: string; userId: Id<'users'>; shown?: string; reportsToday: number },
): Promise<{ done?: string }> {
  const now = Date.now();
  const job = await ctx.db.query('imageJobs').withIndex('by_card', (q) => q.eq('cardId', a.cardId)).unique();
  const live = await liveFixOf(ctx, a.cardId);
  if (live && a.shown !== live.file) {
    // le joueur voyait l'ancienne image (jeu pas encore rechargé) : déjà réglé
    return { done: `auto : image déjà remplacée le ${new Date(live.createdAt).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' })}` };
  }
  const reporters = (list: Id<'users'>[]) => [...list.filter((u) => u !== a.userId), a.userId].slice(-20);
  const kick = async (delay: number) => {
    await ctx.scheduler.runAfter(delay, internal.imageAgentRun.work, {});
  };
  if (!job) {
    if (a.reportsToday > PER_PLAYER_DAY) return {};
    await ctx.db.insert('imageJobs', { cardId: a.cardId, status: 'attente', pending: 1, reporters: [a.userId], runs: 0, fixes: 0, nextAt: now + REPORT_DELAY_MS, cost: 0, createdAt: now, updatedAt: now });
    await kick(REPORT_DELAY_MS);
    return {};
  }
  const base = { pending: job.pending + 1, reporters: reporters(job.reporters), updatedAt: now };
  const newVoice = !job.reporters.includes(a.userId);
  // fiche déjà en file ou en cours : on compte (finish regarde les signalements arrivés pendant le passage)
  if (job.status === 'attente' || job.status === 'encours') {
    await ctx.db.patch(job._id, base);
    return {};
  }
  const reopen = async (extra: Partial<Doc<'imageJobs'>> = {}) => {
    await ctx.db.patch(job._id, { ...base, status: 'attente', nextAt: now + REPORT_DELAY_MS, retries: 0, ...extra });
    await kick(REPORT_DELAY_MS);
  };
  const canRun = job.runs < MAX_RUNS_CARD && a.reportsToday <= PER_PLAYER_DAY;
  if (live && a.shown === live.file) {
    // l'image posée par l'agent est re-signalée : échec à comprendre (leçon), puis nouvel essai s'il en reste
    if (live.state !== 'resignalee') {
      await ctx.db.patch(live._id, { state: 'resignalee', updatedAt: now });
      await bumpLessons(ctx, live.lessons, -1);
    }
    if (canRun && job.fixes < MAX_FIXES_CARD) await reopen({ reflectFix: live._id });
    else await ctx.db.patch(job._id, { ...base, status: 'doute', note: 'image posée par l’agent re-signalée : plus d’essai automatique, à voir à la main' });
    return {};
  }
  // gardée, en doute ou en échec : seule une voix nouvelle relance l'agent
  if (newVoice && canRun) await reopen();
  else await ctx.db.patch(job._id, base);
  return {};
}

// ───────────────────────────────────────────────────────────── contexte d'une carte
function cardContext(cardId: string, live: Doc<'imageFixes'> | null): CardCtx | null {
  const e = catalogEntry(cardId);
  if (!e) return null;
  const st = licenceOf(e); // (14/12) la licence, pas le gros album
  const fam = cardFamily(cardId);
  const site = SITE();
  const siblings = (st?.cards ?? [])
    .filter((s) => s.id !== cardId && hasArt(s))
    .sort((x, y) => Math.abs(x.num - e.num) - Math.abs(y.num - e.num))
    .slice(0, 3)
    .map((s) => ({ name: s.name, url: `${site}/${thumbPath(s)}` }));
  return {
    id: e.id,
    name: e.name,
    themeId: e.themeId,
    theme: themeById(e.themeId)?.label ?? e.themeId,
    family: fam?.family ?? st?.label ?? '',
    sub: fam?.sub ?? '',
    subthemeId: e.licence ?? e.subthemeId,
    groupId: st?.group?.id ?? '',
    stars: starsOf(e.rarity),
    num: e.num,
    artist: e.artist ?? '',
    kind: e.kind ?? '',
    year: e.year ?? 0,
    label: e.label ?? '',
    art: e.art ?? '',
    file: e.file,
    currentUrl: live ? `${site}/art/${live.file}` : hasArt(e) ? `${site}/${artPath(e)}` : '',
    currentIsFix: !!live,
    siblings,
  };
}

async function lessonsFor(ctx: QueryCtx, c: CardCtx): Promise<LessonRow[]> {
  const rows: LessonRow[] = [];
  for (const scope of scopesOf(c)) {
    const got = await ctx.db.query('imageLessons').withIndex('by_scope', (q) => q.eq('scope', scope)).order('desc').take(40);
    for (const l of got) rows.push({ id: l._id, text: l.text, scope: l.scope, weight: l.weight });
  }
  return pickLessons(rows);
}

const fixView = (f: Doc<'imageFixes'>) => ({
  id: f._id as string,
  file: f.file,
  state: f.state,
  diagnosis: f.diagnosis,
  rationale: f.rationale,
  provenance: f.provenance,
  source: f.source,
  feedback: f.feedback ?? '',
  at: f.createdAt,
});

// ───────────────────────────────────────────────────────────── passage de l'agent
/**
 * Prend la prochaine carte due, s'il n'y a pas déjà un passage en cours ni de pause. Un seul passage à la fois :
 * le coût reste prévisible et une vague de signalements ne lance pas 20 agents d'un coup.
 */
export const claim = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const s = await ensureState(ctx, now);
    if (!s.seeded) {
      for (const l of SEED_LESSONS) await ctx.db.insert('imageLessons', { ...l, origin: 'amorce', wins: 0, fails: 0, createdAt: now, updatedAt: now });
      await ctx.db.patch(s._id, { seeded: true });
    }
    if (s.pausedUntil && s.pausedUntil > now) return { kind: 'wait' as const, why: s.pauseReason ?? 'pause' };
    const running = await ctx.db.query('imageJobs').withIndex('by_status', (q) => q.eq('status', 'encours')).take(5);
    if (running.some((j) => (j.leaseUntil ?? 0) > now)) return { kind: 'busy' as const };
    if (s.runsToday >= maxRunsDay()) return { kind: 'wait' as const, why: `${s.runsToday} passages aujourd’hui (plafond du jour)` };
    if (s.costToday >= maxCost('IMGFIX_MAX_COST_DAY') || s.costMonth >= maxCost('IMGFIX_MAX_COST_MONTH')) return { kind: 'wait' as const, why: 'plafond de dépense atteint' };
    const job = (await ctx.db.query('imageJobs').withIndex('by_status', (q) => q.eq('status', 'attente').lte('nextAt', now)).take(1))[0];
    if (!job) return { kind: 'idle' as const };

    const live = await liveFixOf(ctx, job.cardId);
    const card = cardContext(job.cardId, live);
    const reports = await openReports(ctx, job.cardId);
    if (!card || isHandmade(job.cardId)) {
      // rien d'automatique possible : la fiche passe aux humains sans appel à l'API
      const why = card ? 'carte d’un set écrit à la main (Pokémon, LoL, Valorant, CS, Bébous, Merveilles) : pas de remplacement automatique' : 'carte absente du catalogue';
      await ctx.db.patch(job._id, { status: card ? 'doute' : 'echec', note: why, pending: 0, updatedAt: now });
      for (const r of reports) await ctx.db.patch(r._id, { status: 'vue', adminNote: `auto : ${why}`, updatedAt: now });
      return { kind: 'skipped' as const, jobId: job._id, cardId: job.cardId, name: card?.name ?? job.cardId, why, secret: s.secret };
    }
    await ctx.db.patch(job._id, { status: 'encours', leaseUntil: now + LEASE_MS, runStartedAt: now, runs: job.runs + 1, pending: 0, steps: [], updatedAt: now });
    await ctx.db.patch(s._id, { runsToday: s.runsToday + 1 });

    const history = (await ctx.db.query('imageFixes').withIndex('by_card', (q) => q.eq('cardId', job.cardId)).order('desc').take(4)).map(fixView);
    const reflect = job.reflectFix ? await ctx.db.get(job.reflectFix) : null;
    return {
      kind: 'job' as const,
      jobId: job._id,
      card,
      reporters: job.reporters.length,
      reports: reports.map((r) => ({ text: r.text, imageUrl: r.imageUrl ?? '' })),
      runs: job.runs + 1,
      previous: job.diagnosis || job.note ? `${job.diagnosis ?? ''}${job.note ? ` (${job.note})` : ''}`.slice(0, 600) : '',
      history,
      reflect: reflect ? fixView(reflect) : null,
      hint: job.hint ?? '',
      lessons: await lessonsFor(ctx, card),
      secret: s.secret,
      costMonth: s.costMonth,
    };
  },
});

/** coût d'un appel payant, compté tout de suite (même si le passage est coupé ensuite) */
export const addCost = internalMutation({
  args: { jobId: v.optional(v.id('imageJobs')), cost: v.number() },
  handler: async (ctx, { jobId, cost }) => {
    if (!(cost > 0)) return;
    const s = await ensureState(ctx, Date.now());
    await ctx.db.patch(s._id, { costToday: s.costToday + cost, costMonth: s.costMonth + cost });
    const job = jobId ? await ctx.db.get(jobId) : null;
    if (job) await ctx.db.patch(job._id, { cost: job.cost + cost });
  },
});

/** la réflexion sur l'image re-signalée est faite : elle ne se rejoue pas si le passage repart après une erreur */
export const reflected = internalMutation({
  args: { jobId: v.id('imageJobs') },
  handler: async (ctx, { jobId }) => {
    const job = await ctx.db.get(jobId);
    if (job?.reflectFix) await ctx.db.patch(jobId, { reflectFix: undefined });
  },
});

const lessonOpV = v.object({ op: v.union(v.literal('add'), v.literal('edit'), v.literal('weaken'), v.literal('reinforce')), id: v.string(), text: v.string(), scope: v.string() });
const originV = v.union(v.literal('echec'), v.literal('annulation'), v.literal('verif'), v.literal('consigne'));

/**
 * Opérations sur la mémoire (réflexion après un échec, refus du contrôle, remarque de Tom) ; renvoie les leçons créées.
 * Une leçon née d'un signalement de joueur (« echec ») ou du contrôle ne peut pas être générale (« tout ») : un joueur ne
 * peut pas imposer une règle à toutes les cartes. Seul Tom (annulation, consigne) le peut.
 */
async function applyOps(ctx: MutationCtx, ops: Array<{ op: string; id: string; text: string; scope: string }>, origin: 'echec' | 'annulation' | 'verif' | 'consigne', allowed: string[]) {
  const now = Date.now();
  const created: Array<{ id: Id<'imageLessons'>; text: string; scope: string }> = [];
  const fromTom = origin === 'annulation' || origin === 'consigne';
  const scopes = fromTom ? allowed : allowed.filter((s) => s !== 'tout');
  const okScope = (s: string) => (scopes.includes(s) ? s : (scopes[0] ?? 'tout'));
  for (const o of ops.slice(0, 4)) {
    const text = o.text.trim().slice(0, 240);
    if (o.op === 'add') {
      if (text.length < 12) continue;
      const scope = okScope(o.scope.trim());
      const id = await ctx.db.insert('imageLessons', { text, scope, weight: fromTom ? 2 : 1, origin, wins: 0, fails: 0, createdAt: now, updatedAt: now });
      created.push({ id, text, scope });
      continue;
    }
    const id = ctx.db.normalizeId('imageLessons', o.id);
    const l = id ? await ctx.db.get(id) : null;
    if (!l) continue;
    // une leçon générale ne se réécrit que sur un retour de Tom
    if (o.op === 'edit' && text.length >= 12 && (fromTom || l.scope !== 'tout')) await ctx.db.patch(l._id, { text, updatedAt: now });
    if (o.op === 'weaken') await ctx.db.patch(l._id, { weight: l.weight - 1, fails: l.fails + 1, updatedAt: now });
    if (o.op === 'reinforce') await ctx.db.patch(l._id, { weight: l.weight + 1, updatedAt: now });
  }
  return created;
}

export const applyLessonOps = internalMutation({
  args: { ops: v.array(lessonOpV), origin: originV, cardId: v.string() },
  handler: async (ctx, { ops, origin, cardId }) => {
    const e = catalogEntry(cardId);
    const allowed = e ? scopesOf({ themeId: e.themeId, groupId: subthemeById(e.subthemeId)?.group?.id ?? '', subthemeId: e.licence ?? e.subthemeId }) : ['tout'];
    return (await applyOps(ctx, ops, origin, allowed)).map((c) => ({ ...c, id: c.id as string }));
  },
});

const fixV = v.object({
  file: v.string(),
  thumb: v.string(),
  prev: v.string(),
  art: v.union(v.literal('c'), v.literal('i')),
  diagnosis: v.string(),
  rationale: v.string(),
  provenance: v.string(),
  source: v.string(),
  sourcePage: v.optional(v.string()),
  lessons: v.array(v.string()),
  /** préparée mais pas publiée : Tom la publie d'un toucher (fiche) */
  proposed: v.boolean(),
});

/**
 * Fin d'un passage : résultat, remplacement (en ligne ou proposé), suggestions rangées, coût restant. Les
 * signalements arrivés PENDANT le passage ne sont pas rangés avec les autres : image remplacée → « déjà remplacée » ;
 * image gardée → la carte repasse (une 2e voix pèse lourd). Renvoie `more` (une autre carte attend) et `fixId`.
 */
export const finish = internalMutation({
  args: {
    jobId: v.id('imageJobs'),
    outcome: v.union(v.literal('remplacee'), v.literal('gardee'), v.literal('doute'), v.literal('echec')),
    diagnosis: v.string(),
    note: v.string(),
    cost: v.number(),
    fix: v.optional(fixV),
  },
  handler: async (ctx, a) => {
    const now = Date.now();
    const job = await ctx.db.get(a.jobId);
    if (!job) return { more: false, fixId: null };
    const s = await ensureState(ctx, now);
    await ctx.db.patch(s._id, { costToday: s.costToday + a.cost, costMonth: s.costMonth + a.cost, pauseNotified: false });
    let fixId: Id<'imageFixes'> | null = null;
    const live = a.fix && !a.fix.proposed;
    if (a.fix) {
      const old = await ctx.db.query('imageFixes').withIndex('by_card', (q) => q.eq('cardId', job.cardId)).order('desc').take(6);
      for (const f of old) if ((live && LIVE_FIX.includes(f.state)) || f.state === 'proposee') await ctx.db.patch(f._id, { state: 'remplacee', updatedAt: now });
      const lessons = a.fix.lessons.map((id) => ctx.db.normalizeId('imageLessons', id)).filter((x): x is Id<'imageLessons'> => !!x);
      const { proposed, ...rest } = a.fix;
      fixId = await ctx.db.insert('imageFixes', { cardId: job.cardId, ...rest, lessons, state: proposed ? 'proposee' : 'active', cost: job.cost + a.cost, createdAt: now, updatedAt: now });
      if (live) await ctx.db.patch(s._id, { indexRev: (s.indexRev ?? 0) + 1 });
    }
    const started = job.runStartedAt ?? now;
    const reports = await openReports(ctx, job.cardId);
    const late = reports.filter((r) => r.createdAt > started);
    const again = a.outcome === 'gardee' && late.length > 0 && job.runs < MAX_RUNS_CARD;
    await ctx.db.patch(job._id, {
      status: again ? 'attente' : a.outcome,
      ...(again ? { nextAt: now + REPORT_DELAY_MS } : {}),
      leaseUntil: undefined,
      retries: 0,
      reflectFix: undefined,
      hint: undefined,
      diagnosis: a.diagnosis.slice(0, 300) || job.diagnosis,
      note: a.note.slice(0, 800),
      cost: job.cost + a.cost,
      fixes: job.fixes + (live ? 1 : 0),
      pending: late.length,
      updatedAt: now,
    });
    if (again) await ctx.scheduler.runAfter(REPORT_DELAY_MS, internal.imageAgentRun.work, {});
    // suggestions vues par ce passage : remplacée / gardée = traitée ; doute / échec = vue (reste dans la file des humains)
    const day = new Date(now).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });
    const note = {
      remplacee: `auto ${day} : image remplacée — ${a.diagnosis}`,
      gardee: `auto ${day} : image jugée correcte — ${a.note}`,
      doute: `auto ${day} : ${a.fix?.proposed ? 'image proposée à Tom' : 'pas sûr, rien changé'} — ${a.note}`,
      echec: `auto ${day} : erreur — ${a.note}`,
    }[a.outcome].slice(0, 500);
    for (const r of reports) {
      if (r.createdAt <= started) await ctx.db.patch(r._id, { status: a.outcome === 'remplacee' || a.outcome === 'gardee' ? 'traitee' : 'vue', adminNote: note, updatedAt: now });
      else if (a.outcome === 'remplacee') await ctx.db.patch(r._id, { status: 'traitee', adminNote: `auto ${day} : image remplacée pendant le signalement`, updatedAt: now });
    }
    const next = await ctx.db.query('imageJobs').withIndex('by_status', (q) => q.eq('status', 'attente').lte('nextAt', now)).take(1);
    return { more: next.length > 0, fixId: fixId as string | null };
  },
});

/**
 * Passage interrompu : erreur passagère (la carte repasse plus tard, 4 fois au plus), pause générale (crédits épuisés,
 * clé refusée : plus aucune requête jusqu'à `waitMs`, la carte attend sans perdre d'essai) ou échec définitif.
 * Renvoie `notify` quand il faut prévenir Tom (une seule fois par pause).
 */
export const release = internalMutation({
  args: { jobId: v.id('imageJobs'), kind: v.union(v.literal('retry'), v.literal('pause'), v.literal('fatal')), waitMs: v.number(), why: v.string(), cost: v.number() },
  handler: async (ctx, a) => {
    const now = Date.now();
    const job = await ctx.db.get(a.jobId);
    const s = await ensureState(ctx, now);
    if (a.cost) await ctx.db.patch(s._id, { costToday: s.costToday + a.cost, costMonth: s.costMonth + a.cost });
    if (!job) return { notify: false, status: 'echec' as const };
    const cost = job.cost + a.cost;
    if (a.kind === 'pause') {
      await ctx.db.patch(job._id, { status: 'attente', leaseUntil: undefined, nextAt: now + a.waitMs, runs: Math.max(0, job.runs - 1), cost, updatedAt: now });
      await ctx.db.patch(s._id, { pausedUntil: now + a.waitMs, pauseReason: a.why, pauseNotified: true, runsToday: Math.max(0, s.runsToday - 1) });
      return { notify: !s.pauseNotified, status: 'attente' as const };
    }
    const retries = (job.retries ?? 0) + 1;
    if (a.kind === 'retry' && retries < MAX_RETRIES) {
      await ctx.db.patch(job._id, { status: 'attente', leaseUntil: undefined, nextAt: now + a.waitMs * retries, retries, runs: Math.max(0, job.runs - 1), note: a.why, cost, updatedAt: now });
      return { notify: false, status: 'attente' as const };
    }
    await ctx.db.patch(job._id, { status: 'echec', leaseUntil: undefined, retries, note: a.why.slice(0, 800), cost, updatedAt: now });
    return { notify: true, status: 'echec' as const };
  },
});

/** remplacements visibles (fichier d'index lu par le jeu dans R2) et version de l'index voulue */
export const liveFixes = internalQuery({
  args: {},
  handler: async (ctx) => {
    const s = await getState(ctx);
    const fixes: Array<{ cardId: string; file: string; thumb: string; prev: string; art: 'c' | 'i' }> = [];
    for (const state of LIVE_FIX) {
      const rows = await ctx.db.query('imageFixes').withIndex('by_state', (q) => q.eq('state', state)).take(2000);
      // ré-illustrée à la main depuis : le jeu ne l'appliquerait plus, inutile de la publier
      for (const f of rows) if (catalogEntry(f.cardId)?.file === f.prev) fixes.push({ cardId: f.cardId, file: f.file, thumb: f.thumb, prev: f.prev, art: f.art });
    }
    return { rev: s?.indexRev ?? 0, fixes };
  },
});

/** l'index de la version `rev` est dans R2 */
export const indexPublished = internalMutation({
  args: { rev: v.number() },
  handler: async (ctx, { rev }) => {
    const s = await getState(ctx);
    if (s && (s.indexPublished ?? 0) < rev) await ctx.db.patch(s._id, { indexPublished: rev });
  },
});

/**
 * Toutes les 15 min : passages plantés (bail dépassé) remis en file, pause levée à l'heure dite, passage relancé
 * s'il reste des cartes dues, index R2 republié s'il est en retard ; images tenues 14 jours confirmées (leçons
 * suivies renforcées) ; mémoire fusionnée quand elle dépasse CONSOLIDATE_OVER leçons (comptée 1 fois par jour au plus).
 */
export const tick = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const s = await getState(ctx);
    if (!s) return;
    for (const j of await ctx.db.query('imageJobs').withIndex('by_status', (q) => q.eq('status', 'encours')).take(10)) {
      if ((j.leaseUntil ?? 0) > now) continue;
      const retries = (j.retries ?? 0) + 1;
      await ctx.db.patch(j._id, retries < MAX_RETRIES ? { status: 'attente', leaseUntil: undefined, nextAt: now, retries, note: 'passage interrompu (délai dépassé)', updatedAt: now } : { status: 'echec', leaseUntil: undefined, retries, note: 'passages interrompus 4 fois', updatedAt: now });
    }
    if (s.pausedUntil && s.pausedUntil <= now) await ctx.db.patch(s._id, { pausedUntil: undefined });
    const due = await ctx.db.query('imageJobs').withIndex('by_status', (q) => q.eq('status', 'attente').lte('nextAt', now)).take(1);
    if (due.length && !(s.pausedUntil && s.pausedUntil > now)) await ctx.scheduler.runAfter(0, internal.imageAgentRun.work, {});
    if ((s.indexRev ?? 0) > (s.indexPublished ?? 0)) await ctx.scheduler.runAfter(0, internal.imageAgentRun.publishIndex, {});
    for (const f of await ctx.db.query('imageFixes').withIndex('by_state', (q) => q.eq('state', 'active').lt('createdAt', now - CONFIRM_AFTER_MS)).take(50)) {
      await ctx.db.patch(f._id, { state: 'confirmee', updatedAt: now });
      await bumpLessons(ctx, f.lessons, 1);
    }
    if ((s.lastConsolidated ?? 0) < now - 86_400_000) {
      await ctx.db.patch(s._id, { lastConsolidated: now });
      const n = (await ctx.db.query('imageLessons').take(CONSOLIDATE_OVER + 1)).length;
      if (n > CONSOLIDATE_OVER) await ctx.scheduler.runAfter(0, internal.imageAgentRun.consolidate, {});
    }
  },
});

// ───────────────────────────────────────────────────────────── mémoire : fusion
export const allLessons = internalQuery({
  args: {},
  handler: async (ctx) => (await ctx.db.query('imageLessons').take(500)).map((l) => ({ id: l._id as string, text: l.text, scope: l.scope, weight: l.weight, wins: l.wins, fails: l.fails })),
});

/** remplace la mémoire par sa version fusionnée (les ids cités par d'anciens remplacements deviennent simplement introuvables) */
export const replaceLessons = internalMutation({
  args: { lessons: v.array(v.object({ text: v.string(), scope: v.string(), weight: v.number(), from: v.array(v.string()) })) },
  handler: async (ctx, { lessons }) => {
    if (lessons.length < 5) return 0;
    const now = Date.now();
    const old = await ctx.db.query('imageLessons').take(500);
    const byId = new Map(old.map((l) => [l._id as string, l]));
    for (const l of old) await ctx.db.delete(l._id);
    for (const l of lessons.slice(0, CONSOLIDATE_OVER)) {
      const src = l.from.map((id) => byId.get(id)).filter((x) => !!x);
      await ctx.db.insert('imageLessons', {
        text: l.text.trim().slice(0, 240),
        scope: /^(tout|theme:|groupe:|sub:)/.test(l.scope) ? l.scope : 'tout',
        weight: Math.round(l.weight),
        origin: 'fusion',
        wins: src.reduce((a, x) => a + x!.wins, 0),
        fails: src.reduce((a, x) => a + x!.fails, 0),
        createdAt: now,
        updatedAt: now,
      });
    }
    return lessons.length;
  },
});

// ───────────────────────────────────────────────────────────── fiche (liens du MP) et journal
export const ficheData = internalQuery({
  args: { fixId: v.optional(v.string()), jobId: v.optional(v.string()) },
  handler: async (ctx, a) => {
    const s = await getState(ctx);
    if (!s) return null;
    const fid = a.fixId ? ctx.db.normalizeId('imageFixes', a.fixId) : null;
    const fix = fid ? await ctx.db.get(fid) : null;
    const jid = a.jobId ? ctx.db.normalizeId('imageJobs', a.jobId) : null;
    const cardId = fix?.cardId ?? (jid ? (await ctx.db.get(jid))?.cardId : undefined);
    if (!cardId) return { secret: s.secret, fix: null, job: null, card: null };
    const job = await ctx.db.query('imageJobs').withIndex('by_card', (q) => q.eq('cardId', cardId)).unique();
    const e = catalogEntry(cardId);
    const site = SITE();
    return {
      secret: s.secret,
      card: e ? { id: cardId, name: e.name, family: cardFamily(cardId)?.family ?? '', stars: starsOf(e.rarity), original: hasArt(e) ? `${site}/${artPath(e)}` : '' } : { id: cardId, name: cardId, family: '', stars: 0, original: '' },
      fix: fix ? { ...fixView(fix), url: `${site}/art/${fix.file}`, cost: fix.cost, sourcePage: fix.sourcePage ?? '' } : null,
      job: job ? { id: job._id as string, status: job.status, diagnosis: job.diagnosis ?? '', note: job.note ?? '', runs: job.runs, cost: job.cost } : null,
    };
  },
});

/**
 * Actions de la fiche (Tom) : annuler un remplacement (l'ancienne image revient ; avec « réessayer », l'agent repart
 * avec la raison donnée), le valider (leçons suivies renforcées ; une remarque devient une consigne), publier une image
 * proposée, relancer une carte en doute / gardée / en échec avec une consigne. Rien pendant qu'un passage tourne sur
 * la carte. `publish` = l'index R2 est à republier.
 */
export const ficheAct = internalMutation({
  args: { action: v.union(v.literal('annuler'), v.literal('reessayer'), v.literal('valider'), v.literal('relancer'), v.literal('publier'), v.literal('cestbon')), fixId: v.optional(v.string()), jobId: v.optional(v.string()), text: v.string() },
  handler: async (ctx, a) => {
    const now = Date.now();
    const text = a.text.trim().slice(0, 600);
    const fid = a.fixId ? ctx.db.normalizeId('imageFixes', a.fixId) : null;
    const fix = fid ? await ctx.db.get(fid) : null;
    const jid = a.jobId ? ctx.db.normalizeId('imageJobs', a.jobId) : null;
    const job = fix ? await ctx.db.query('imageJobs').withIndex('by_card', (q) => q.eq('cardId', fix.cardId)).unique() : jid ? await ctx.db.get(jid) : null;
    if (job?.status === 'encours') return { ok: false, publish: false, msg: 'L’agent travaille sur cette carte en ce moment : réessaie dans quelques minutes.' };
    if ((a.action === 'annuler' || a.action === 'reessayer') && fix && LIVE_FIX.includes(fix.state)) {
      await ctx.db.patch(fix._id, { state: 'annulee', feedback: text || undefined, updatedAt: now });
      await bumpLessons(ctx, fix.lessons, -1);
      await bumpIndex(ctx);
      if (job && a.action === 'reessayer') {
        await ctx.db.patch(job._id, { status: 'attente', nextAt: now, retries: 0, runs: Math.min(job.runs, MAX_RUNS_CARD - 1), fixes: Math.min(job.fixes, MAX_FIXES_CARD - 1), reflectFix: fix._id, hint: text || undefined, updatedAt: now });
        await ctx.scheduler.runAfter(0, internal.imageAgentRun.work, {});
      } else if (job) await ctx.db.patch(job._id, { status: 'doute', note: `annulée par Tom${text ? ` : ${text}` : ''}`, updatedAt: now });
      if (a.action === 'annuler' && text) await ctx.scheduler.runAfter(0, internal.imageAgentRun.reflectOnly, { fixId: fix._id, signal: `annulée par Tom (l'ancienne image est revenue) : « ${text} »` });
      return { ok: true, publish: true, msg: a.action === 'reessayer' ? 'Annulée : l’ancienne image revient, l’agent réessaie avec ta remarque.' : 'Annulée : l’ancienne image revient pour tous les joueurs.' };
    }
    // (14/12) une proposition refusée se reprend aussi (« C'est bon » la refusait sans le dire : 9 images écartées par erreur)
    if (a.action === 'publier' && (fix?.state === 'proposee' || fix?.state === 'annulee')) {
      if (catalogEntry(fix.cardId)?.file !== fix.prev) return { ok: false, publish: false, msg: 'La carte a été ré-illustrée à la main depuis : proposition périmée.' };
      const old = await ctx.db.query('imageFixes').withIndex('by_card', (q) => q.eq('cardId', fix.cardId)).order('desc').take(6);
      for (const f of old) if (f._id !== fix._id && LIVE_FIX.includes(f.state)) await ctx.db.patch(f._id, { state: 'remplacee', updatedAt: now });
      await ctx.db.patch(fix._id, { state: 'validee', feedback: text || undefined, updatedAt: now });
      await bumpLessons(ctx, fix.lessons, 1);
      await bumpIndex(ctx);
      if (job) await ctx.db.patch(job._id, { status: 'remplacee', fixes: job.fixes + 1, pending: 0, updatedAt: now });
      for (const r of await openReports(ctx, fix.cardId)) await ctx.db.patch(r._id, { status: 'traitee', adminNote: 'image remplacée (proposition de l’agent publiée par Tom)', updatedAt: now });
      return { ok: true, publish: true, msg: 'Publiée : la nouvelle image arrive chez les joueurs.' };
    }
    if (a.action === 'valider' && fix && (fix.state === 'active' || fix.state === 'confirmee')) {
      await ctx.db.patch(fix._id, { state: 'validee', feedback: text || undefined, updatedAt: now });
      await bumpLessons(ctx, fix.lessons, 2);
      const e = catalogEntry(fix.cardId);
      if (text.length >= 12 && e) await applyOps(ctx, [{ op: 'add', id: '', text, scope: `theme:${e.themeId}` }], 'consigne', [`theme:${e.themeId}`]);
      return { ok: true, publish: false, msg: 'Validée : l’agent s’en souviendra.' };
    }
    // (05/12, Hugo) « C'est bon » : la carte va bien telle quelle (ou est déjà réparée à la main) — la fiche est rangée
    // (« Image gardée »), une proposition du bot en attente est refusée, les signalements ouverts sont traités. Rien ne
    // change chez les joueurs : aucune image en ligne n'est touchée.
    if (a.action === 'cestbon' && job && job.status !== 'attente') {
      if (fix?.state === 'proposee' || fix?.state === 'annulee') await ctx.db.patch(fix._id, { state: 'annulee', feedback: text || 'ancienne image gardée (équipe)', updatedAt: now });
      await ctx.db.patch(job._id, { status: 'gardee', note: `c’est bon (équipe)${text ? ` : ${text}` : ''}`, updatedAt: now });
      for (const r of await openReports(ctx, job.cardId)) await ctx.db.patch(r._id, { status: 'traitee', adminNote: 'image jugée bonne par l’équipe (réparateur)', updatedAt: now });
      return { ok: true, publish: false, msg: 'C’est noté : fiche rangée, image gardée.' };
    }
    if (a.action === 'relancer' && job && job.status !== 'attente') {
      await ctx.db.patch(job._id, { status: 'attente', nextAt: now, retries: 0, runs: Math.min(job.runs, MAX_RUNS_CARD - 1), fixes: Math.min(job.fixes, MAX_FIXES_CARD - 1), hint: text || undefined, updatedAt: now });
      await ctx.scheduler.runAfter(0, internal.imageAgentRun.work, {});
      return { ok: true, publish: false, msg: 'Relancée : l’agent repasse dans un instant, tu auras un MP.' };
    }
    return { ok: false, publish: false, msg: 'Rien à faire (déjà traité ?).' };
  },
});

/**
 * (14/12, Hugo) « 🚀 Mettre en ligne » du lanceur : une image posée à la main (cardFixes) passe chez les joueurs sans patch,
 * par le même index R2 que le réparateur. Ligne à poser, ou la raison pour laquelle elle ne peut pas l'être.
 */
export const mainAPoser = internalQuery({
  args: { id: v.string() },
  handler: async (ctx, { id }): Promise<{ ok: false; cardId: string; msg: string } | { ok: true; cardId: string; url: string; rev: number }> => {
    const fid = ctx.db.normalizeId('cardFixes', id);
    const f = fid ? await ctx.db.get(fid) : null;
    const non = (msg: string) => ({ ok: false as const, cardId: f?.cardId ?? '', msg });
    if (!f || f.status !== 'afaire') return non('ligne introuvable (déjà en ligne ?)');
    const e = catalogEntry(f.cardId);
    if (!e) return non('carte inconnue');
    if (e.themeId === 'bebous' || f.cardId.startsWith('mrv-')) return non('Merveille ou Bébou : pas d’image posée ici');
    const url = f.imageStorageId ? await ctx.storage.getUrl(f.imageStorageId) : f.imageUrl;
    if (!url) return non('pas d’image');
    const job = await ctx.db.query('imageJobs').withIndex('by_card', (q) => q.eq('cardId', f.cardId)).unique();
    if (job?.status === 'encours') return non('le bot travaille sur cette carte : réessaie dans quelques minutes');
    return { ok: true, cardId: f.cardId, url, rev: f.updatedAt };
  },
});

/** l'image est dans R2 : elle remplace ce qui était montré, la ligne est fermée, les signalements traités */
export const poserMain = internalMutation({
  args: { id: v.string(), rev: v.number(), file: v.string(), thumb: v.string() },
  handler: async (ctx, a): Promise<{ ok: boolean; msg: string }> => {
    const now = Date.now();
    const fid = ctx.db.normalizeId('cardFixes', a.id);
    const f = fid ? await ctx.db.get(fid) : null;
    // changée ou retirée pendant l'envoi : on ne publie pas l'ancienne
    if (!f || f.status !== 'afaire' || f.updatedAt !== a.rev) return { ok: false, msg: 'image changée pendant l’envoi : relance' };
    const job = await ctx.db.query('imageJobs').withIndex('by_card', (q) => q.eq('cardId', f.cardId)).unique();
    if (job?.status === 'encours') return { ok: false, msg: 'le bot travaille sur cette carte : réessaie dans quelques minutes' };
    const prev = catalogEntry(f.cardId)?.file;
    if (prev === undefined) return { ok: false, msg: 'carte inconnue' };
    for (const x of await ctx.db.query('imageFixes').withIndex('by_card', (q) => q.eq('cardId', f.cardId)).order('desc').take(6))
      if (LIVE_FIX.includes(x.state) || x.state === 'proposee') await ctx.db.patch(x._id, { state: 'remplacee', updatedAt: now });
    await ctx.db.insert('imageFixes', { cardId: f.cardId, file: a.file, thumb: a.thumb, prev, art: 'c', state: 'validee', diagnosis: 'image choisie par l’équipe', rationale: `posée à la main par ${f.byName}`, provenance: 'équipe', source: f.imageUrl ?? 'photo envoyée', lessons: [], cost: 0, createdAt: now, updatedAt: now });
    if (f.imageStorageId) await ctx.storage.delete(f.imageStorageId).catch(() => undefined);
    await ctx.db.patch(f._id, { status: 'fait', imageStorageId: undefined, updatedAt: now });
    if (job) await ctx.db.patch(job._id, { status: 'remplacee', pending: 0, note: `image posée à la main par ${f.byName}`, updatedAt: now });
    for (const r of await openReports(ctx, f.cardId)) await ctx.db.patch(r._id, { status: 'traitee', adminNote: `image remplacée à la main par ${f.byName}`, updatedAt: now });
    await bumpIndex(ctx);
    return { ok: true, msg: 'en ligne' };
  },
});

/** journal : retirer une leçon de la mémoire (Tom) */
export const deleteLesson = internalMutation({
  args: { lessonId: v.string() },
  handler: async (ctx, { lessonId }) => {
    const id = ctx.db.normalizeId('imageLessons', lessonId);
    if (!id || !(await ctx.db.get(id))) return false;
    await ctx.db.delete(id);
    return true;
  },
});

export const journalData = internalQuery({
  args: {},
  handler: async (ctx) => {
    const s = await getState(ctx);
    if (!s) return null;
    const jobs: Doc<'imageJobs'>[] = [];
    for (const st of ['encours', 'attente', 'doute', 'echec', 'remplacee', 'gardee'] as const) jobs.push(...(await ctx.db.query('imageJobs').withIndex('by_status', (q) => q.eq('status', st)).order('desc').take(40)));
    jobs.sort((a, b) => b.updatedAt - a.updatedAt);
    const lessons = (await ctx.db.query('imageLessons').take(300)).sort((a, b) => b.weight - a.weight);
    return {
      secret: s.secret,
      state: { pausedUntil: s.pausedUntil ?? 0, pauseReason: s.pauseReason ?? '', runsToday: s.runsToday, costToday: s.costToday, costMonth: s.costMonth, month: s.month },
      jobs: jobs.slice(0, 60).map((j) => ({ id: j._id as string, cardId: j.cardId, name: catalogEntry(j.cardId)?.name ?? j.cardId, status: j.status, diagnosis: j.diagnosis ?? '', note: j.note ?? '', runs: j.runs, cost: j.cost, at: j.updatedAt })),
      lessons: lessons.map((l) => ({ id: l._id as string, text: l.text, scope: l.scope, weight: l.weight, wins: l.wins, fails: l.fails, origin: l.origin })),
    };
  },
});

/** fiche d'une réflexion seule (après une annulation simple) : le remplacement et sa carte */
export const fixForReflect = internalQuery({
  args: { fixId: v.id('imageFixes') },
  handler: async (ctx, { fixId }) => {
    const f = await ctx.db.get(fixId);
    if (!f) return null;
    const card = cardContext(f.cardId, null);
    if (!card) return null;
    return { fix: fixView(f), card, lessons: await lessonsFor(ctx, card) };
  },
});

/**
 * (30/11, lanceur › Admin) une étape du passage en cours, lue en direct par le lanceur Claude (`convex/lanceurAdmin.ts`).
 * Quelques écritures par passage (une par outil appelé) : coût négligeable. 40 étapes gardées au plus.
 */
export const STEPS_MAX = 40;
export const step = internalMutation({
  args: { jobId: v.id('imageJobs'), text: v.string() },
  handler: async (ctx, { jobId, text }) => {
    const job = await ctx.db.get(jobId);
    if (!job) return;
    // « 1796056894395|🔎 Commons : … » : l'heure est mise en forme par le lanceur
    await ctx.db.patch(jobId, { steps: [...(job.steps ?? []), `${Date.now()}|${text.replace(/\s+/g, ' ').trim().slice(0, 240)}`].slice(-STEPS_MAX) });
  },
});
