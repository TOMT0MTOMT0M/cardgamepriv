/// <reference types="vite/client" />
/**
 * Tests de convex/lanceurAdmin.ts (lanceur Claude › Admin, appelé par `npx convex run`) : passage en direct avec ses
 * étapes, vue du réparateur (avant / après), validation d'une image proposée des 6★ tirés.
 *   npx vitest run convex/lanceurAdmin.test.ts
 */
import { convexTest } from 'convex-test';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { internal } from './_generated/api';
import schema from './schema';
import { ALL_THEMES } from '../src/core/sets/themes';
import { STEPS_MAX } from './imageAgent';

const modules = import.meta.glob(['./**/*.ts', './**/*.js', '!./**/*.test.ts', '!./**/*.d.ts']);
const CARD = ALL_THEMES.flatMap((t) => t.cards).find((c) => c.themeId === 'pop' && c.file)!;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-30T15:00:00Z'));
});
afterEach(() => vi.useRealTimers());

async function job(t: ReturnType<typeof convexTest>, status: 'encours' | 'doute') {
  return await t.run(async (ctx) => {
    const now = Date.now();
    const userId = await ctx.db.insert('users', { discordId: 'tom', username: 'tom_d', displayName: 'Tom', isAdmin: true, packBalance: 1, lastDailyClaimAt: 0, totalPacksOpened: 0, lastSeenAt: now, packRegenAt: now });
    const jobId = await ctx.db.insert('imageJobs', { cardId: CARD.id, status, pending: 0, reporters: [userId], runs: 1, fixes: 0, nextAt: now, runStartedAt: now, steps: [], cost: 0.1, createdAt: now, updatedAt: now });
    return { jobId, userId };
  });
}

test('direct : le passage en cours et ses étapes, gardées dans la limite', async () => {
  const t = convexTest(schema, modules);
  const { jobId } = await job(t, 'encours');
  for (let i = 0; i < STEPS_MAX + 5; i++) await t.mutation(internal.imageAgent.step, { jobId, text: `🔎 étape ${i}` });
  const d = await t.query(internal.lanceurAdmin.direct, {});
  expect(d.running).toHaveLength(1);
  expect(d.running[0].name).toBe(CARD.name);
  expect(d.running[0].art).toContain('https://');
  expect(d.running[0].steps).toHaveLength(STEPS_MAX);
  expect(d.running[0].steps.at(-1)).toMatch(/^\d+\|🔎 étape 44$/);
});

test('bot : une carte en doute avec sa proposition (image avant et après)', async () => {
  const t = convexTest(schema, modules);
  const { jobId } = await job(t, 'doute');
  await t.run(async (ctx) => {
    const now = Date.now();
    await ctx.db.insert('imageFixes', { cardId: CARD.id, file: 'auto/x-a1.jpg', thumb: 'auto/thumbs/x-a1.webp', prev: CARD.file, art: 'c', state: 'proposee', diagnosis: 'mauvais sujet', rationale: 'site non reconnu', provenance: 'page du film', source: 'https://exemple.org/x.jpg', lessons: [], cost: 0.2, createdAt: now, updatedAt: now });
  });
  const b = await t.query(internal.lanceurAdmin.bot, {});
  const j = b.jobs.find((x) => x.id === jobId)!;
  expect(j.status).toBe('doute');
  expect(j.fix?.state).toBe('proposee');
  expect(j.fix?.after).toMatch(/\/art\/auto\/x-a1\.jpg$/);
  expect(j.art).not.toBe(j.fix?.after);
});

test('valider : une image proposée part au prochain patch, puis la validation se retire', async () => {
  const t = convexTest(schema, modules);
  const id = await t.run(async (ctx) => ctx.db.insert('cardFixes', { cardId: CARD.id, note: 'Nouvelle image (6★ tirés)', imageUrl: 'https://exemple.org/y.jpg', status: 'afaire', byName: 'Tom', createdAt: Date.now(), updatedAt: Date.now() }));
  expect(await t.mutation(internal.lanceurAdmin.valider, { id, ok: true, by: 'Hugo' })).toContain('prochain patch');
  expect((await t.run((ctx) => ctx.db.get(id)))?.validatedBy).toBe('Hugo');
  expect((await t.query(internal.adminDash.imagesToApply, {})).map((x) => x.cardId)).toEqual([CARD.id]);
  await t.mutation(internal.lanceurAdmin.valider, { id, ok: false, by: 'Hugo' });
  expect(await t.query(internal.adminDash.imagesToApply, {})).toEqual([]);
  await expect(t.mutation(internal.lanceurAdmin.valider, { id: 'nimporte', ok: true, by: 'Hugo' })).rejects.toThrow(/introuvable/);
});

test('equipier : seul un membre de l’équipe signe une proposition', async () => {
  const t = convexTest(schema, modules);
  await job(t, 'doute');
  expect((await t.query(internal.lanceurAdmin.equipier, { name: 'tom' })).name).toBe('Tom');
  await expect(t.query(internal.lanceurAdmin.equipier, { name: 'inconnu' })).rejects.toThrow(/équipe/);
});

test("(05/12) design validé : la carte sort de la liste des 6★ tirés, même tirée à nouveau ; « ok: false » l'y remet", async () => {
  const t = convexTest(schema, modules);
  const { userId } = await job(t, 'doute');
  const tirer = () => t.run(async (ctx) => { await ctx.db.insert('dropShots', { userId, displayName: 'Tom', cardId: CARD.id, cardName: CARD.name, rarity: 'mythic', mintNumber: 1, createdAt: Date.now() }); });
  await tirer();
  expect((await t.query(internal.lanceurAdmin.drops, {})).drops).toHaveLength(1);
  expect(await t.mutation(internal.lanceurAdmin.designOk, { cardId: CARD.id, ok: true, by: 'Hugo' })).toMatch(/design validé/);
  await t.mutation(internal.lanceurAdmin.designOk, { cardId: CARD.id, ok: true, by: 'Hugo' }); // deux clics : une seule ligne
  expect(await t.run((ctx) => ctx.db.query('designOk').collect())).toHaveLength(1);
  await tirer();
  expect((await t.query(internal.lanceurAdmin.drops, {})).drops).toHaveLength(0);
  await t.mutation(internal.lanceurAdmin.designOk, { cardId: CARD.id, ok: false, by: 'Hugo' });
  expect((await t.query(internal.lanceurAdmin.drops, {})).drops).toHaveLength(2);
});

test("(05/12) c'est bon : la fiche en doute est rangée (image gardée), la proposition du bot refusée", async () => {
  const t = convexTest(schema, modules);
  const { jobId } = await job(t, 'doute');
  const fixId = await t.run(async (ctx) => {
    const now = Date.now();
    return await ctx.db.insert('imageFixes', { cardId: CARD.id, file: 'auto/x-a1.jpg', thumb: 'auto/thumbs/x-a1.webp', prev: CARD.file, art: 'c', state: 'proposee', diagnosis: 'd', rationale: 'r', provenance: 'p', source: 'https://exemple.org/x.jpg', lessons: [], cost: 0.2, createdAt: now, updatedAt: now });
  });
  const r = await t.mutation(internal.imageAgent.ficheAct, { action: 'cestbon', jobId, fixId, text: '' });
  expect(r.ok).toBe(true);
  expect(r.publish).toBe(false);
  const [j, f] = await t.run(async (ctx) => [await ctx.db.get(jobId), await ctx.db.get(fixId)] as const);
  expect(j!.status).toBe('gardee');
  expect(f!.state).toBe('annulee');
});
