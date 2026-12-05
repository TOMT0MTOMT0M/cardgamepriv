/** (05/12, Hugo) album fini : vérifié carte par carte, annoncé une seule fois dans le fil */
import { convexTest } from 'convex-test';
import { expect, test } from 'vitest';
import { api } from './_generated/api';
import schema from './schema';
import { CATALOG_CARDS } from './cardsCatalog';

const modules = import.meta.glob(['./**/*.ts', './**/*.js', '!./**/*.test.ts', '!./**/*.d.ts']);

test('albumDone : refusé tant qu’il manque une carte, puis une ligne dans le fil, une seule fois', async () => {
  const t = convexTest(schema, modules);
  const sub = 'pkm-kanto';
  const cards = CATALOG_CARDS.filter((c) => c.subthemeId === sub && c.baseRarity !== 'secret');
  const userId = await t.run(async (ctx) => {
    const id = await ctx.db.insert('users', { discordId: 'a', username: 'a', displayName: 'Alice', packBalance: 0, lastDailyClaimAt: 0, totalPacksOpened: 0, lastSeenAt: Date.now() });
    await ctx.db.insert('sessions', { token: 'tok', userId: id, createdAt: Date.now(), expiresAt: Date.now() + 86400000 });
    for (const c of cards.slice(1)) await ctx.db.insert('inventory', { userId: id, cardId: c.id, rarity: c.baseRarity, count: 1, bestMintNumber: 1, foilSeed: 1, firstPulledAt: 0, lastPulledAt: 0 });
    return id;
  });
  const feed = () => t.run((ctx) => ctx.db.query('activityFeed').collect());
  expect((await t.mutation(api.profiles.albumDone, { sessionToken: 'tok', subId: sub })).posted).toBe(false);
  expect(await feed()).toHaveLength(0);
  await t.run((ctx) => ctx.db.insert('inventory', { userId, cardId: cards[0].id, rarity: cards[0].baseRarity, count: 1, bestMintNumber: 1, foilSeed: 1, firstPulledAt: 0, lastPulledAt: 0 }));
  expect((await t.mutation(api.profiles.albumDone, { sessionToken: 'tok', subId: sub })).posted).toBe(true);
  expect((await t.mutation(api.profiles.albumDone, { sessionToken: 'tok', subId: sub })).posted).toBe(false);
  const f = await feed();
  expect(f).toHaveLength(1);
  expect(f[0].message).toMatch(/Alice a fini l’album/);
});
