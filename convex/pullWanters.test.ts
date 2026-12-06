/** (v3.0.23, Hugo) récap : qui cherche mes cartes tirées · « Échanger avec… » : combien de mes envies chacun a en double */
import { convexTest } from 'convex-test';
import { expect, test } from 'vitest';
import { api } from './_generated/api';
import schema from './schema';
import { CATALOG_CARDS } from './cardsCatalog';

const modules = import.meta.glob(['./**/*.ts', './**/*.js', '!./**/*.test.ts', '!./**/*.d.ts']);

async function setup() {
  const t = convexTest(schema, modules);
  const [A, B, C] = CATALOG_CARDS.filter((c) => c.subthemeId === 'pkm-kanto' && c.baseRarity === 'common').map((c) => c.id);
  const mk = (name: string) =>
    t.run(async (ctx) => {
      const id = await ctx.db.insert('users', { discordId: name, username: name, displayName: name, packBalance: 0, lastDailyClaimAt: 0, totalPacksOpened: 0, lastSeenAt: Date.now() });
      await ctx.db.insert('sessions', { token: `tok-${name}`, userId: id, createdAt: Date.now(), expiresAt: Date.now() + 86400000 });
      return id;
    });
  const me = await mk('moi');
  const bob = await mk('bob');
  const zoe = await mk('zoe');
  const inv = (userId: typeof me, cardId: string, count: number) => t.run((ctx) => ctx.db.insert('inventory', { userId, cardId, rarity: 'common', count, bestMintNumber: 1, foilSeed: 1, firstPulledAt: 0, lastPulledAt: 0 }));
  const wish = (userId: typeof me, cardId: string) => t.run((ctx) => ctx.db.insert('wishes', { userId, cardId }));
  await t.run((ctx) => ctx.db.insert('appConfig', { key: 'wishesReady' }));
  return { t, A, B, C, me, bob, zoe, inv, wish };
}

test('pullWanters : ceux qui la cherchent et ne l’ont pas, jamais moi', async () => {
  const { t, A, B, me, bob, zoe, inv, wish } = await setup();
  await wish(bob, A); // la cherche, ne l'a pas : oui
  await wish(zoe, A);
  await inv(zoe, A, 1); // la cherche mais l'a déjà : non
  await wish(me, B); // moi : jamais
  const r = await t.query(api.deals.pullWanters, { sessionToken: 'tok-moi', cards: [{ cardId: A, rarity: 'common' }, { cardId: B, rarity: 'common' }] });
  expect(r.cards).toEqual([{ cardId: A, rarity: 'common', userIds: [bob] }]);
  expect((await t.query(api.deals.pullWanters, { cards: [{ cardId: A, rarity: 'common' }] })).cards).toEqual([]);
});

test('wishOwners : par joueur, mes envies qu’il a en double', async () => {
  const { t, A, B, C, me, bob, zoe, inv } = await setup();
  await inv(bob, A, 2);
  await inv(bob, B, 3);
  await inv(zoe, A, 1); // un seul exemplaire : ne compte pas
  await inv(zoe, C, 2);
  await inv(me, A, 4); // moi : jamais
  const r = await t.query(api.deals.wishOwners, { sessionToken: 'tok-moi', cardIds: [A, B, C] });
  const n = Object.fromEntries(r.users.map((u) => [u.userId, u.n]));
  expect(n).toEqual({ [bob]: 2, [zoe]: 1 });
});
