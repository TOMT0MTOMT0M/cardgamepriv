/// <reference types="vite/client" />
import { convexTest } from 'convex-test';
import { expect, test } from 'vitest';
import { api } from './_generated/api';
import schema from './schema';

const modules = import.meta.glob(['./**/*.ts', './**/*.js', '!./**/*.test.ts', '!./**/*.d.ts']);

// (05/12, Hugo) « Encore ×10 : le deuxième n'en ouvre que 9, il en reste un en réserve » (abonné, 20 en réserve)
const cases = [
  { name: 'abonné, 20 pleins depuis des heures', bal: 20, sub: true, regenAgo: 5 * 3_600_000, single: false },
  { name: 'non abonné, 20', bal: 20, sub: false, regenAgo: 0, single: false },
  { name: 'non abonné, 21, un booster seul avant', bal: 21, sub: false, regenAgo: 0, single: true },
];
for (const c of cases) {
  test(`deux séries de 10 d'affilée (${c.name}) : 10 puis 10`, async () => {
    const t = convexTest(schema, modules);
    const now = Date.now();
    await t.run(async (ctx) => {
      const userId = await ctx.db.insert('users', { discordId: 'a', username: 'a', displayName: 'A', packBalance: c.bal, lastDailyClaimAt: 0, totalPacksOpened: 0, lastSeenAt: now, packRegenAt: now - c.regenAgo, ...(c.sub ? { subUntil: now + 30 * 86_400_000 } : {}) });
      await ctx.db.insert('sessions', { userId, token: 'tok', createdAt: now, expiresAt: now + 86_400_000 });
    });
    const sessionToken = 'tok';
    if (c.single) {
      const one = await t.mutation(api.packs.preparePack, { sessionToken, packKind: 'bebou' });
      await t.mutation(api.packs.openPack, { sessionToken, packId: one._id, next: true });
    }
    for (let s = 0; s < 2; s++) {
      const packs = await t.mutation(api.packs.preparePacks, { sessionToken, packKind: 'bebou', count: 10 });
      expect(packs, `série ${s + 1}`).toHaveLength(10);
      // le client : `next` vrai seulement au dernier (série vide)
      for (let i = 0; i < packs.length; i++) await t.mutation(api.packs.openPack, { sessionToken, packId: packs[i]._id, next: i === packs.length - 1 });
    }
  });
}

// le cas de Hugo : un booster de thème ouvert avant laisse un booster de thème scellé d'avance, compté dans la réserve
// affichée ; la série de Bebou Packs doit le prendre quand la réserve libre est vide (comme le fait un booster seul)
test("réserve de 20 dont un booster d'avance d'une autre sorte : 10 puis 10, réserve vide", async () => {
  const t = convexTest(schema, modules);
  const now = Date.now();
  const userId = await t.run(async (ctx) => {
    const userId = await ctx.db.insert('users', { discordId: 'a', username: 'a', displayName: 'A', packBalance: 21, lastDailyClaimAt: 0, totalPacksOpened: 0, lastSeenAt: now, packRegenAt: now });
    await ctx.db.insert('sessions', { userId, token: 'tok', createdAt: now, expiresAt: now + 86_400_000 });
    return userId;
  });
  const sessionToken = 'tok';
  const one = await t.mutation(api.packs.preparePack, { sessionToken, packKind: 'theme', themeId: 'gaming' });
  await t.mutation(api.packs.openPack, { sessionToken, packId: one._id, next: true });
  expect((await t.run((ctx) => ctx.db.get(userId)))!.packBalance).toBe(20);
  for (let s = 0; s < 2; s++) {
    const packs = await t.mutation(api.packs.preparePacks, { sessionToken, packKind: 'bebou', count: 10 });
    expect(packs, `série ${s + 1}`).toHaveLength(10);
    for (let i = 0; i < packs.length; i++) await t.mutation(api.packs.openPack, { sessionToken, packId: packs[i]._id, next: i === packs.length - 1 });
  }
  const u = (await t.run((ctx) => ctx.db.get(userId)))!;
  expect(u.packBalance).toBe(0);
  expect(u.totalPacksOpened).toBe(21);
});
