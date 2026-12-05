/** (05/12, Hugo) album : qui a en double les cartes qui me manquent (doublons proposables seulement) */
import { convexTest } from 'convex-test';
import { expect, test } from 'vitest';
import { api } from './_generated/api';
import schema from './schema';
import { CATALOG_CARDS } from './cardsCatalog';

const modules = import.meta.glob(['./**/*.ts', './**/*.js', '!./**/*.test.ts', '!./**/*.d.ts']);

test('albumDups : seulement les doublons des autres, protégées exclues, pas moi', async () => {
  const t = convexTest(schema, modules);
  const [A, B, C] = CATALOG_CARDS.filter((c) => c.subthemeId === 'pkm-kanto' && c.baseRarity === 'common').map((c) => c.id);
  const mk = (name: string, extra: Record<string, unknown> = {}) =>
    t.run(async (ctx) => {
      const id = await ctx.db.insert('users', { discordId: name, username: name, displayName: name, packBalance: 0, lastDailyClaimAt: 0, totalPacksOpened: 0, lastSeenAt: Date.now(), ...extra });
      await ctx.db.insert('sessions', { token: `tok-${name}`, userId: id, createdAt: Date.now(), expiresAt: Date.now() + 86400000 });
      return id;
    });
  const me = await mk('moi');
  const bob = await mk('bob');
  const zoe = await mk('zoe', { tradeProtected: [C] });
  const inv = (userId: typeof me, cardId: string, count: number) => t.run((ctx) => ctx.db.insert('inventory', { userId, cardId, rarity: 'common', count, bestMintNumber: 1, foilSeed: 1, firstPulledAt: 0, lastPulledAt: 0 }));
  await inv(bob, A, 3); // doublon : oui
  await inv(bob, B, 1); // un seul exemplaire : non
  await inv(zoe, C, 4); // protégée : non
  await inv(me, A, 5); // moi : jamais
  const r = await t.query(api.deals.albumDups, { sessionToken: 'tok-moi', cardIds: [A, B, C] });
  expect(r.cards.map((c) => c.cardId)).toEqual([A]);
  expect(r.cards[0].owners.map((o) => o.name)).toEqual(['bob']);
  expect((await t.query(api.deals.albumDups, { cardIds: [A] })).cards).toEqual([]);
});
