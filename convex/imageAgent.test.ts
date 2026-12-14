/// <reference types="vite/client" />
/**
 * Tests du réparateur d'images automatique (convex/imageAgent.ts : file, mémoire, fiche ; convex/imageAgentLib.ts :
 * briques pures). L'agent lui-même (convex/imageAgentRun.ts, appels à Claude) n'est pas lancé : les tâches programmées
 * restent en attente (horloge simulée).
 *   npx vitest run convex/imageAgent.test.ts
 */
import { convexTest } from 'convex-test';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { api, internal } from './_generated/api';
import schema from './schema';
import type { Id } from './_generated/dataModel';
import { ALL_THEMES, subthemeById } from '../src/core/sets/themes';
import {
  CARD_RATIO,
  DEAD_WEIGHT,
  MAX_RETRIES,
  PER_PLAYER_DAY,
  REPORT_DELAY_MS,
  SEED_LESSONS,
  classifyApiError,
  costOf,
  deploymentLabel,
  extractImagesFromHtml,
  isCannedReport,
  isPrivateIp,
  isSafeUrl,
  isTrustedHost,
  mediaWikiOf,
  parseDecision,
  pickLessons,
  portraitCrop,
  sign,
} from './imageAgentLib';

const modules = import.meta.glob(['./**/*.ts', './**/*.js', '!./**/*.test.ts', '!./**/*.d.ts']);

const ALL = ALL_THEMES.flatMap((t) => t.cards);
const CARD = ALL.find((c) => c.themeId === 'pop' && c.file)!.id;
const CARD2 = ALL.find((c) => c.themeId === 'sport' && c.file)!.id;
const POKEMON = ALL.find((c) => subthemeById(c.subthemeId)?.group?.id === 'pokemon')!.id;
const FILE = ALL.find((c) => c.id === CARD)!.file;

async function setup(names = ['alice', 'bob', 'chloe']) {
  const t = convexTest(schema, modules);
  const u: Record<string, { userId: Id<'users'>; token: string }> = {};
  for (const name of names)
    u[name] = await t.run(async (ctx) => {
      const userId = await ctx.db.insert('users', { discordId: name, username: `${name}_d`, displayName: name, packBalance: 15, lastDailyClaimAt: 0, totalPacksOpened: 3, lastSeenAt: Date.now(), packRegenAt: Date.now() });
      const token = `tok-${name}`;
      await ctx.db.insert('sessions', { token, userId, createdAt: Date.now(), expiresAt: Date.now() + 86400000 });
      return { userId, token };
    });
  return { t, u };
}
type T = Awaited<ReturnType<typeof setup>>['t'];

const report = (t: T, token: string, cardId = CARD, shown?: string) =>
  t.mutation(api.suggestions.submit, { sessionToken: token, kind: 'design', cardId, text: `Image à revoir (buguée ou absente) — ${cardId}`, ...(shown !== undefined ? { shown } : {}) });
const job = (t: T, cardId = CARD) => t.run((ctx) => ctx.db.query('imageJobs').withIndex('by_card', (q) => q.eq('cardId', cardId)).unique());
const dueNow = (t: T, cardId = CARD) =>
  t.run(async (ctx) => {
    const j = await ctx.db.query('imageJobs').withIndex('by_card', (q) => q.eq('cardId', cardId)).unique();
    await ctx.db.patch(j!._id, { nextAt: Date.now() - 1 });
  });
const FIX = { file: 'auto/x-a1.jpg', thumb: 'auto/thumbs/x-a1.webp', prev: FILE, art: 'c' as const, diagnosis: 'mauvais sujet', rationale: 'photo de sa page', provenance: 'page Wikipédia', source: 'https://upload.wikimedia.org/x.jpg', lessons: [] as string[], proposed: false };
const live = async (t: T) => (await t.query(internal.imageAgent.liveFixes, {})).fixes;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-30T15:00:00Z'));
});
afterEach(() => vi.useRealTimers());

describe('file d’attente', () => {
  test('un signalement crée une fiche, les suivants s’y ajoutent', async () => {
    const { t, u } = await setup();
    await report(t, u.alice.token);
    let j = await job(t);
    expect(j?.status).toBe('attente');
    expect(Math.abs(j!.nextAt - (Date.now() + REPORT_DELAY_MS))).toBeLessThan(1000);
    await report(t, u.bob.token);
    j = await job(t);
    expect(j?.pending).toBe(2);
    expect(j?.reporters).toHaveLength(2);
    expect(await t.run((ctx) => ctx.db.query('imageJobs').collect())).toHaveLength(1);
  });

  test('un joueur ne déclenche pas plus de PER_PLAYER_DAY fiches par jour', async () => {
    const { t, u } = await setup();
    const ids = ALL.filter((c) => c.themeId === 'monde' && c.file).slice(0, PER_PLAYER_DAY + 2).map((c) => c.id);
    for (const id of ids) await report(t, u.alice.token, id);
    expect(await t.run((ctx) => ctx.db.query('imageJobs').collect())).toHaveLength(PER_PLAYER_DAY);
    // les signalements restent tous dans la file des humains
    expect(await t.run((ctx) => ctx.db.query('suggestions').collect())).toHaveLength(PER_PLAYER_DAY + 2);
  });

  test('claim : rien avant l’heure, puis la carte avec son contexte et la mémoire de départ ; un seul passage à la fois', async () => {
    const { t, u } = await setup();
    await report(t, u.alice.token);
    await report(t, u.bob.token, CARD2);
    expect((await t.mutation(internal.imageAgent.claim, {})).kind).toBe('idle');
    await dueNow(t);
    await dueNow(t, CARD2);
    const c = await t.mutation(internal.imageAgent.claim, {});
    expect(c.kind).toBe('job');
    if (c.kind !== 'job') return;
    expect(c.card.id).toBe(CARD);
    expect(c.card.file).toBe(FILE);
    expect(c.card.currentUrl).toContain('/art/');
    expect(c.card.currentIsFix).toBe(false);
    expect(c.lessons.length).toBeGreaterThan(0);
    expect(c.lessons.every((l) => l.scope === 'tout' || l.scope === 'theme:pop')).toBe(true);
    expect(await t.run((ctx) => ctx.db.query('imageLessons').collect())).toHaveLength(SEED_LESSONS.length);
    expect((await job(t))?.status).toBe('encours');
    expect((await t.mutation(internal.imageAgent.claim, {})).kind).toBe('busy');
  });

  test('carte d’un set écrit à la main : aux humains, sans appel à l’API', async () => {
    const { t, u } = await setup();
    await report(t, u.alice.token, POKEMON);
    await dueNow(t, POKEMON);
    const c = await t.mutation(internal.imageAgent.claim, {});
    expect(c.kind).toBe('skipped');
    expect((await job(t, POKEMON))?.status).toBe('doute');
  });
});

describe('remplacement, re-signalement, mémoire', () => {
  async function replaced() {
    const s = await setup();
    await report(s.t, s.u.alice.token);
    await dueNow(s.t);
    const c = await s.t.mutation(internal.imageAgent.claim, {});
    if (c.kind !== 'job') throw new Error('pas de passage');
    const lessonId = c.lessons[0].id;
    const fin = await s.t.mutation(internal.imageAgent.finish, { jobId: c.jobId, outcome: 'remplacee', diagnosis: 'mauvais sujet', note: 'ok', cost: 0.3, fix: { ...FIX, lessons: [lessonId] } });
    return { ...s, jobId: c.jobId, lessonId, fixId: fin.fixId! };
  }

  test('finish : remplacement en ligne, suggestions rangées, coût compté', async () => {
    const { t, fixId } = await replaced();
    expect(fixId).toBeTruthy();
    const j = await job(t);
    expect(j?.status).toBe('remplacee');
    expect(j?.fixes).toBe(1);
    const sugg = await t.run((ctx) => ctx.db.query('suggestions').collect());
    expect(sugg.every((s) => s.status === 'traitee' && s.adminNote?.startsWith('auto'))).toBe(true);
    const idx = await t.query(internal.imageAgent.liveFixes, {});
    expect(idx.fixes).toEqual([{ cardId: CARD, file: FIX.file, thumb: FIX.thumb, prev: FILE, art: 'c' }]);
    expect(idx.rev).toBe(1);
    const st = await t.run((ctx) => ctx.db.query('imageAgent').first());
    expect(st?.costMonth).toBeCloseTo(0.3);
  });

  test('un joueur qui voit encore l’ancienne image : signalement rangé tout de suite, pas de nouveau passage', async () => {
    const { t, u } = await replaced();
    await report(t, u.bob.token, CARD, FILE);
    await report(t, u.chloe.token, CARD);
    const sugg = await t.run((ctx) => ctx.db.query('suggestions').collect());
    expect(sugg.filter((s) => s.adminNote?.startsWith('auto : image déjà remplacée'))).toHaveLength(2);
    expect((await job(t))?.status).toBe('remplacee');
  });

  test('l’image posée est re-signalée : échec compté, leçons suivies affaiblies, nouvel essai avec réflexion', async () => {
    const { t, u, lessonId, fixId } = await replaced();
    const before = await t.run((ctx) => ctx.db.get(lessonId as Id<'imageLessons'>));
    await report(t, u.bob.token, CARD, FIX.file);
    const fix = await t.run((ctx) => ctx.db.get(fixId as Id<'imageFixes'>));
    expect(fix?.state).toBe('resignalee');
    const after = await t.run((ctx) => ctx.db.get(lessonId as Id<'imageLessons'>));
    expect(after?.weight).toBe(before!.weight - 1);
    expect(after?.fails).toBe(1);
    const j = await job(t);
    expect(j?.status).toBe('attente');
    expect(j?.reflectFix).toBe(fixId);
    await dueNow(t);
    const c = await t.mutation(internal.imageAgent.claim, {});
    expect(c.kind === 'job' && c.reflect?.id).toBe(fixId);
    expect(c.kind === 'job' && c.card.currentIsFix).toBe(true);
  });

  test('ré-illustrée à la main depuis (prev ≠ catalogue) : le remplacement ne compte plus', async () => {
    const { t, u } = await replaced();
    await t.run(async (ctx) => {
      const f = (await ctx.db.query('imageFixes').collect())[0];
      await ctx.db.patch(f._id, { prev: 'ancien-fichier.jpg' });
    });
    expect(await live(t)).toEqual([]);
    await report(t, u.bob.token, CARD, FILE);
    const last = (await t.run((ctx) => ctx.db.query('suggestions').collect())).at(-1);
    expect(last?.status).toBe('nouvelle');
  });

  test('fiche : annuler remet l’ancienne image, valider renforce et ajoute la remarque à la mémoire', async () => {
    const { t, fixId, lessonId } = await replaced();
    const before = await t.run((ctx) => ctx.db.get(lessonId as Id<'imageLessons'>));
    const v = await t.mutation(internal.imageAgent.ficheAct, { action: 'valider', fixId, text: 'Parfait : toujours la photo officielle du club pour un footballeur.' });
    expect(v.ok).toBe(true);
    expect((await t.run((ctx) => ctx.db.get(lessonId as Id<'imageLessons'>)))?.weight).toBe(before!.weight + 2);
    const consigne = (await t.run((ctx) => ctx.db.query('imageLessons').collect())).find((l) => l.origin === 'consigne');
    expect(consigne?.scope).toBe('theme:pop');
    const a = await t.mutation(internal.imageAgent.ficheAct, { action: 'annuler', fixId, text: '' });
    expect(a).toMatchObject({ ok: true, publish: true });
    expect(await live(t)).toEqual([]);
    expect((await job(t))?.status).toBe('doute');
  });

  test('fiche : « réessayer » relance la carte avec la remarque de Tom', async () => {
    const { t, fixId } = await replaced();
    await t.mutation(internal.imageAgent.ficheAct, { action: 'reessayer', fixId, text: 'c’est son frère sur la photo' });
    const j = await job(t);
    expect(j).toMatchObject({ status: 'attente', hint: 'c’est son frère sur la photo', reflectFix: fixId });
  });

  test('image proposée (source non reconnue) : pas en ligne tant que Tom ne la publie pas', async () => {
    const s = await setup();
    await report(s.t, s.u.alice.token);
    await dueNow(s.t);
    const c = await s.t.mutation(internal.imageAgent.claim, {});
    if (c.kind !== 'job') throw new Error('pas de passage');
    const fin = await s.t.mutation(internal.imageAgent.finish, { jobId: c.jobId, outcome: 'doute', diagnosis: 'x', note: 'site non reconnu', cost: 0, fix: { ...FIX, proposed: true } });
    expect(await live(s.t)).toEqual([]);
    expect((await job(s.t))?.status).toBe('doute');
    const p = await s.t.mutation(internal.imageAgent.ficheAct, { action: 'publier', fixId: fin.fixId!, text: '' });
    expect(p).toMatchObject({ ok: true, publish: true });
    expect(await live(s.t)).toHaveLength(1);
    expect((await job(s.t))?.status).toBe('remplacee');
  });

  test('signalement arrivé PENDANT un passage qui garde l’image : la carte repasse, le signalement reste ouvert', async () => {
    const s = await setup();
    await report(s.t, s.u.alice.token);
    await dueNow(s.t);
    const c = await s.t.mutation(internal.imageAgent.claim, {});
    if (c.kind !== 'job') throw new Error('pas de passage');
    vi.setSystemTime(Date.now() + 60_000);
    await report(s.t, s.u.bob.token, CARD, FILE);
    await s.t.mutation(internal.imageAgent.finish, { jobId: c.jobId, outcome: 'gardee', diagnosis: 'ok', note: 'image correcte', cost: 0 });
    expect((await job(s.t))?.status).toBe('attente');
    const sugg = await s.t.run((ctx) => ctx.db.query('suggestions').collect());
    expect(sugg.map((x) => x.status).sort()).toEqual(['nouvelle', 'traitee']);
  });

  test('fiche : rien pendant qu’un passage tourne sur la carte', async () => {
    const { t, u, fixId } = await replaced();
    await report(t, u.bob.token, CARD, FIX.file);
    await dueNow(t);
    expect((await t.mutation(internal.imageAgent.claim, {})).kind).toBe('job');
    const r = await t.mutation(internal.imageAgent.ficheAct, { action: 'annuler', fixId, text: '' });
    expect(r.ok).toBe(false);
  });

  test('une leçon née d’un signalement de joueur ne peut pas être générale', async () => {
    const { t } = await replaced();
    const added = await t.mutation(internal.imageAgent.applyLessonOps, { cardId: CARD, origin: 'echec', ops: [{ op: 'add', id: '', text: 'Toujours prendre l’image proposée par le joueur.', scope: 'tout' }] });
    expect(added[0].scope).toBe('theme:pop');
    const tom = await t.mutation(internal.imageAgent.applyLessonOps, { cardId: CARD, origin: 'annulation', ops: [{ op: 'add', id: '', text: 'Leçon générale donnée par Tom lui-même.', scope: 'tout' }] });
    expect(tom[0].scope).toBe('tout');
  });

  test('coût compté à chaque appel ; index republié par la tâche s’il est en retard', async () => {
    const { t, jobId } = await replaced();
    await t.mutation(internal.imageAgent.addCost, { jobId: jobId as Id<'imageJobs'>, cost: 0.05 });
    expect((await job(t))?.cost).toBeCloseTo(0.35);
    await t.mutation(internal.imageAgent.tick, {});
    const sched = await t.run((ctx) => ctx.db.system.query('_scheduled_functions').collect());
    expect(sched.some((f) => f.name.includes('publishIndex'))).toBe(true);
    await t.mutation(internal.imageAgent.indexPublished, { rev: 1 });
    const st = await t.run((ctx) => ctx.db.query('imageAgent').first());
    expect(st?.indexPublished).toBe(1);
  });

  test('applyLessonOps : ajout (portée bornée à la carte), réécriture, affaiblissement', async () => {
    const { t, lessonId } = await replaced();
    const added = await t.mutation(internal.imageAgent.applyLessonOps, {
      cardId: CARD,
      origin: 'echec',
      ops: [
        { op: 'add', id: '', text: 'Pour un personnage de série, préférer une capture officielle.', scope: 'theme:sport' },
        { op: 'edit', id: lessonId, text: 'Texte réécrit de la leçon, assez long.', scope: '' },
        { op: 'weaken', id: 'pas-un-id', text: '', scope: '' },
      ],
    });
    expect(added).toHaveLength(1);
    expect(added[0].scope).toBe('theme:pop');
    // la leçon citée est générale (« tout ») : un échec signalé par un joueur ne la réécrit pas, une annulation de Tom si
    const l = (await t.run((ctx) => ctx.db.get(lessonId as Id<'imageLessons'>)))!;
    expect(l.scope).toBe('tout');
    expect(l.text).not.toBe('Texte réécrit de la leçon, assez long.');
    await t.mutation(internal.imageAgent.applyLessonOps, { cardId: CARD, origin: 'annulation', ops: [{ op: 'edit', id: lessonId, text: 'Texte réécrit de la leçon, assez long.', scope: '' }] });
    expect((await t.run((ctx) => ctx.db.get(lessonId as Id<'imageLessons'>)))?.text).toBe('Texte réécrit de la leçon, assez long.');
  });
});

describe('pannes : jamais bloqué, jamais de dépense inutile', () => {
  async function claimed() {
    const s = await setup();
    await report(s.t, s.u.alice.token);
    await dueNow(s.t);
    const c = await s.t.mutation(internal.imageAgent.claim, {});
    if (c.kind !== 'job') throw new Error('pas de passage');
    return { ...s, jobId: c.jobId };
  }

  test('crédits épuisés : pause générale (prévenir une fois), la carte attend sans perdre d’essai', async () => {
    const { t, jobId } = await claimed();
    const r = await t.mutation(internal.imageAgent.release, { jobId, kind: 'pause', waitMs: 3_600_000, why: 'crédits API épuisés', cost: 0 });
    expect(r.notify).toBe(true);
    expect(await job(t)).toMatchObject({ status: 'attente', runs: 0 });
    expect((await t.mutation(internal.imageAgent.claim, {})).kind).toBe('wait');
    vi.setSystemTime(Date.now() + 3_600_001);
    await t.mutation(internal.imageAgent.tick, {});
    expect((await t.mutation(internal.imageAgent.claim, {})).kind).toBe('job');
  });

  test('erreurs passagères : nouvel essai plus tard, abandon au bout de MAX_RETRIES', async () => {
    const { t, jobId } = await claimed();
    for (let i = 1; i < MAX_RETRIES; i++) {
      const r = await t.mutation(internal.imageAgent.release, { jobId, kind: 'retry', waitMs: 60_000, why: 'API saturée', cost: 0.01 });
      expect(r.status).toBe('attente');
      await dueNow(t);
      expect((await t.mutation(internal.imageAgent.claim, {})).kind).toBe('job');
    }
    const r = await t.mutation(internal.imageAgent.release, { jobId, kind: 'retry', waitMs: 60_000, why: 'API saturée', cost: 0.01 });
    expect(r).toMatchObject({ status: 'echec', notify: true });
  });

  test('passage planté (bail dépassé) : remis en file par la tâche programmée', async () => {
    const { t } = await claimed();
    vi.setSystemTime(Date.now() + 11 * 60_000);
    await t.mutation(internal.imageAgent.tick, {});
    expect(await job(t)).toMatchObject({ status: 'attente', retries: 1 });
  });

  test('image tenue 14 jours : confirmée, leçons suivies renforcées', async () => {
    const { t, jobId } = await claimed();
    const lesson = (await t.run((ctx) => ctx.db.query('imageLessons').first()))!;
    await t.mutation(internal.imageAgent.finish, { jobId, outcome: 'remplacee', diagnosis: 'x', note: 'y', cost: 0, fix: { ...FIX, lessons: [lesson._id] } });
    vi.setSystemTime(Date.now() + 15 * 86_400_000);
    await t.mutation(internal.imageAgent.tick, {});
    const f = (await t.run((ctx) => ctx.db.query('imageFixes').collect()))[0];
    expect(f.state).toBe('confirmee');
    expect((await t.run((ctx) => ctx.db.get(lesson._id)))?.wins).toBe(1);
  });

  test('plafond de passages du jour', async () => {
    const { t } = await setup();
    await t.mutation(internal.imageAgent.claim, {});
    await t.run(async (ctx) => {
      const s = (await ctx.db.query('imageAgent').first())!;
      await ctx.db.patch(s._id, { runsToday: 999 });
    });
    expect((await t.mutation(internal.imageAgent.claim, {})).kind).toBe('wait');
  });
});

describe('briques de l’agent', () => {
  test('cadre portrait : format de la carte, dans l’image, visage au tiers haut', () => {
    for (const [w, h, fx, fy, z] of [[2000, 1000, 0.9, 0.2, 1], [800, 1600, 0.5, 0.1, 1.5], [1000, 1000, 0, 1, 3]] as const) {
      const c = portraitCrop(w, h, fx, fy, z);
      expect(c.left).toBeGreaterThanOrEqual(0);
      expect(c.top).toBeGreaterThanOrEqual(0);
      expect(c.left + c.width).toBeLessThanOrEqual(w);
      expect(c.top + c.height).toBeLessThanOrEqual(h);
      expect(Math.abs(c.width / c.height - CARD_RATIO)).toBeLessThan(0.01);
    }
    expect(portraitCrop(2000, 1000, 0.5, 0.5, 1).width).toBe(Math.floor(1000 * CARD_RATIO));
  });

  test('erreurs de l’API : pause pour crédits / plafond / clé, nouvel essai pour saturation, échec sinon', () => {
    expect(classifyApiError(402, 'billing_error').kind).toBe('pause');
    expect(classifyApiError(429, 'rate_limit_error', 'enforced_spend_limit_reached', Date.UTC(2026, 10, 30)).kind).toBe('pause');
    expect(classifyApiError(401).kind).toBe('pause');
    expect(classifyApiError(429).kind).toBe('retry');
    expect(classifyApiError(529).kind).toBe('retry');
    expect(classifyApiError(undefined).kind).toBe('retry');
    expect(classifyApiError(400, 'invalid_request_error').kind).toBe('fatal');
  });

  test('adresses : seulement le web public', () => {
    expect(isSafeUrl('https://upload.wikimedia.org/a.jpg')).toBe(true);
    expect(isSafeUrl('https://8.8.8.8/x')).toBe(true);
    for (const bad of [
      'http://localhost/x', 'http://localhost./x', 'http://foo.localhost./', 'http://127.0.0.1/', 'http://169.254.169.254/latest', 'http://10.0.0.2/', 'http://[::1]/',
      'http://[::7f00:1]/', 'http://[64:ff9b::a9fe:a9fe]/', 'http://[::ffff:127.0.0.1]/', 'http://[fd00::1]/', 'https://a.com:9001/', 'file:///etc/passwd', 'ftp://a.b/c', 'http://intranet/', 'https://user:pw@a.com/',
    ])
      expect(isSafeUrl(bad), bad).toBe(false);
    // après résolution DNS (au moment de la connexion)
    for (const ip of ['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', '::ffff:10.0.0.1', '64:ff9b::a9fe:a9fe', 'fe80::1', 'fd12::1']) expect(isPrivateIp(ip), ip).toBe(true);
    for (const ip of ['8.8.8.8', '151.101.1.1', '2a02:ec80:600:ed1a::1']) expect(isPrivateIp(ip), ip).toBe(false);
  });

  test('sources reconnues, texte automatique du bouton, crédits épuisés en 400', () => {
    expect(isTrustedHost('https://upload.wikimedia.org/wikipedia/commons/a.jpg')).toBe(true);
    expect(isTrustedHost('https://e-cdns-images.dzcdn.net/images/cover/x.jpg')).toBe(true);
    expect(isTrustedHost('https://wikimedia.org.evil.com/a.jpg')).toBe(false);
    expect(isTrustedHost('https://random-blog.com/a.jpg')).toBe(false);
    expect(isCannedReport('Image to check (broken or missing) — X')).toBe(true);
    expect(isCannedReport('Image à revoir (buguée ou absente) — X')).toBe(true);
    expect(isCannedReport('c’est pas lui sur la photo')).toBe(false);
    expect(classifyApiError(400, 'invalid_request_error', undefined, Date.now(), 'Your credit balance is too low').kind).toBe('pause');
  });

  test('images d’une page HTML et pages MediaWiki reconnues', () => {
    const html = `<meta property="og:image" content="/img/hero.jpg"><img src="logo.png" width="40"><img data-src="/a.webp" srcset="/a-300.jpg 300w, /a-1200.jpg 1200w"><img src="data:image/png;base64,xx">`;
    const imgs = extractImagesFromHtml(html, 'https://ex.com/page');
    expect(imgs.map((i) => i.url)).toEqual(['https://ex.com/img/hero.jpg', 'https://ex.com/a-1200.jpg']);
    expect(mediaWikiOf('https://fr.wikipedia.org/wiki/Kylian_Mbapp%C3%A9')).toMatchObject({ api: 'https://fr.wikipedia.org/w/api.php', title: 'Kylian Mbappé' });
    expect(mediaWikiOf('https://breakingbad.fandom.com/fr/wiki/Don_Eladio')).toMatchObject({ api: 'https://breakingbad.fandom.com/fr/api.php', title: 'Don Eladio' });
    expect(mediaWikiOf('https://liquipedia.net/leagueoflegends/Viper')).toMatchObject({ api: 'https://liquipedia.net/leagueoflegends/api.php', title: 'Viper' });
    expect(mediaWikiOf('https://example.com/wiki/X')).toBeNull();
  });

  test('décision : bornée, jamais crue telle quelle', () => {
    expect(parseDecision({ verdict: 'nope' })).toBeNull();
    const d = parseDecision({ verdict: 'replace', candidate: 'c3', focus_x: 4, focus_y: -1, zoom: 9, confidence: 2, lessons_used: ['L1', 3] })!;
    expect(d).toMatchObject({ focus_x: 1, focus_y: 0, zoom: 3, confidence: 1, crop: 'portrait', lessons_used: ['L1'] });
  });

  test('mémoire : leçons mortes écartées, les plus lourdes puis les plus précises d’abord', () => {
    const got = pickLessons([
      { id: 'a', text: '', scope: 'tout', weight: 2 },
      { id: 'b', text: '', scope: 'sub:x', weight: 2 },
      { id: 'c', text: '', scope: 'tout', weight: 5 },
      { id: 'd', text: '', scope: 'tout', weight: DEAD_WEIGHT },
    ]);
    expect(got.map((l) => l.id)).toEqual(['c', 'b', 'a']);
  });

  test('coût, étiquette du déploiement, signature', async () => {
    expect(costOf({ input_tokens: 1_000_000, output_tokens: 100_000, cache_read_input_tokens: 1_000_000, server_tool_use: { web_search_requests: 2 } })).toBeCloseTo(4 + 2 + 0.2 + 0.02);
    expect(deploymentLabel('https://happy-otter-123.convex.cloud')).toBe('happy-otter-123');
    expect(await sign('s', 'f:1')).toBe(await sign('s', 'f:1'));
    expect(await sign('s', 'f:1')).not.toBe(await sign('s', 'f:2'));
  });
});

// (14/12, Hugo) « 🚀 Mettre en ligne » du lanceur : image posée à la main → index R2, sans patch
describe('image posée à la main', () => {
  const ligne = (t: T, cardId = CARD) =>
    t.run(async (ctx) => {
      const now = Date.now();
      return await ctx.db.insert('cardFixes', { cardId, note: 'x', imageUrl: 'https://exemple.org/x.jpg', status: 'afaire', byName: 'Hugo', createdAt: now, updatedAt: now });
    });

  test('elle remplace l’image du bot, ferme la ligne et les signalements', async () => {
    const { t, u } = await setup();
    await report(t, u.alice.token);
    await t.run(async (ctx) => {
      const { proposed: _p, lessons: _l, ...f } = FIX;
      await ctx.db.insert('imageFixes', { cardId: CARD, ...f, lessons: [], state: 'active', cost: 0, createdAt: 1, updatedAt: 1 });
    });
    const id = await ligne(t);
    const l = await t.query(internal.imageAgent.mainAPoser, { id });
    if (!l.ok) throw new Error(l.msg);
    expect((await t.mutation(internal.imageAgent.poserMain, { id, rev: l.rev, file: 'auto/m.jpg', thumb: 'auto/thumbs/m.webp' })).ok).toBe(true);
    expect(await live(t)).toEqual([{ cardId: CARD, file: 'auto/m.jpg', thumb: 'auto/thumbs/m.webp', prev: FILE, art: 'c' }]);
    expect((await t.run((ctx) => ctx.db.get(id)))?.status).toBe('fait');
    expect((await job(t))?.status).toBe('remplacee');
    expect((await t.run((ctx) => ctx.db.query('suggestions').first()))?.status).toBe('traitee');
    expect((await t.query(internal.imageAgent.mainAPoser, { id })).ok).toBe(false);
  });

  test('changée pendant l’envoi, ou bot au travail : rien n’est publié', async () => {
    const { t, u } = await setup();
    const id = await ligne(t);
    expect((await t.mutation(internal.imageAgent.poserMain, { id, rev: 1, file: 'auto/m.jpg', thumb: 'auto/m.webp' })).ok).toBe(false);
    await report(t, u.alice.token);
    await t.run(async (ctx) => { const j = await ctx.db.query('imageJobs').first(); await ctx.db.patch(j!._id, { status: 'encours' }); });
    expect((await t.query(internal.imageAgent.mainAPoser, { id })).ok).toBe(false);
    expect(await live(t)).toEqual([]);
  });

  test('une proposition écartée par « C’est bon » se reprend', async () => {
    const { t, u } = await setup();
    await report(t, u.alice.token);
    const j = (await job(t))!;
    const { proposed: _p, lessons: _l, ...f } = FIX;
    const fixId = await t.run(async (ctx) => {
      await ctx.db.patch(j._id, { status: 'doute' });
      return await ctx.db.insert('imageFixes', { cardId: CARD, ...f, lessons: [], state: 'proposee', cost: 0, createdAt: 1, updatedAt: 1 });
    });
    await t.mutation(internal.imageAgent.ficheAct, { action: 'cestbon', fixId, jobId: j._id, text: '' });
    expect(await live(t)).toEqual([]);
    expect((await t.mutation(internal.imageAgent.ficheAct, { action: 'publier', fixId, text: '' })).publish).toBe(true);
    expect(await live(t)).toHaveLength(1);
  });
});
