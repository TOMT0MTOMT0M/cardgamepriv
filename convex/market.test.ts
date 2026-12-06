/// <reference types="vite/client" />
/**
 * Marché (retours Hugo 10/11) : vente à prix fixe en pièces, séquestre de la carte, achat atomique, retrait.
 *   npx vitest run convex/market.test.ts
 */
import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vitest';
import { api } from './_generated/api';
import schema from './schema';
import type { Id } from './_generated/dataModel';
import { CATALOG_CARDS } from './cardsCatalog';

const modules = import.meta.glob(['./**/*.ts', './**/*.js', '!./**/*.test.ts', '!./**/*.d.ts']);

async function setup() {
  const t = convexTest(schema, modules);
  const mk = async (name: string, coins: number) =>
    t.run(async (ctx) => {
      const userId = await ctx.db.insert('users', { discordId: name, username: name, displayName: name, packBalance: 5, lastDailyClaimAt: 0, totalPacksOpened: 0, lastSeenAt: Date.now(), coins });
      const token = `tok-${name}`;
      await ctx.db.insert('sessions', { token, userId, createdAt: Date.now(), expiresAt: Date.now() + 86400000 });
      return { userId, token };
    });
  return { t, alice: await mk('alice', 0), bob: await mk('bob', 100), carol: await mk('carol', 3) };
}
type T = Awaited<ReturnType<typeof setup>>['t'];
const [A] = CATALOG_CARDS.filter((c) => c.subthemeId === 'pkm-kanto' && c.baseRarity === 'common').map((c) => c.id);
const give = (t: T, userId: Id<'users'>, cardId: string, count: number) =>
  t.run((ctx) => ctx.db.insert('inventory', { userId, cardId, rarity: 'common', count, bestMintNumber: 3, foilSeed: 1, firstPulledAt: 0, lastPulledAt: 0 }));
const countOf = async (t: T, token: string) => (await t.query(api.inventory.myCollection, { sessionToken: token })).find((c) => c.cardId === A)?.count ?? 0;
const coinsOf = (t: T, id: Id<'users'>) => t.run(async (ctx) => (await ctx.db.get(id))?.coins ?? 0);

describe('marché', () => {
  test('(17/11) historique : la vente chez le vendeur, l’achat chez l’acheteur, avec le nom de l’autre ; rien sans session', async () => {
    const { t, alice, bob } = await setup();
    await give(t, alice.userId, A, 2);
    await t.mutation(api.market.sell, { sessionToken: alice.token, cardId: A, rarity: 'common', price: 7 });
    const [m] = (await t.query(api.market.board, {})).open;
    expect(await t.query(api.market.history, { sessionToken: alice.token })).toHaveLength(0); // encore en vente
    await t.mutation(api.market.buy, { sessionToken: bob.token, id: m.id, price: 7 });
    const ha = await t.query(api.market.history, { sessionToken: alice.token });
    expect(ha).toHaveLength(1);
    expect(ha[0]).toMatchObject({ cardId: A, price: 7, sellerName: 'alice', buyerName: 'bob', status: 'sold' });
    const hb = await t.query(api.market.history, { sessionToken: bob.token });
    expect(hb).toHaveLength(1);
    expect(hb[0]).toMatchObject({ sellerName: 'alice', buyerName: 'bob' });
    expect(await t.query(api.market.history, {})).toHaveLength(0);
  });

  test('vente : la carte quitte la collection, l’annonce est visible de tous ; prix bornés ; retrait = la carte revient', async () => {
    const { t, alice, bob } = await setup();
    await give(t, alice.userId, A, 1);
    await expect(t.mutation(api.market.sell, { sessionToken: alice.token, cardId: A, rarity: 'common', price: 0 })).rejects.toThrow(/⟦(market\.9)[⟧{]/);
    await expect(t.mutation(api.market.sell, { sessionToken: alice.token, cardId: A, rarity: 'common', price: 51 })).rejects.toThrow(/⟦(market\.10)[⟧{]/);
    await t.mutation(api.market.sell, { sessionToken: alice.token, cardId: A, rarity: 'common', price: 8 });
    expect(await countOf(t, alice.token)).toBe(0);
    const b = await t.query(api.market.board, { sessionToken: bob.token });
    expect(b.open).toHaveLength(1);
    expect(b.open[0]).toMatchObject({ cardId: A, price: 8, sellerName: 'alice', mintNumber: 3 });
    // plus d'exemplaire : impossible de la vendre deux fois
    await expect(t.mutation(api.market.sell, { sessionToken: alice.token, cardId: A, rarity: 'common', price: 8 })).rejects.toThrow();
    await expect(t.mutation(api.market.cancel, { sessionToken: bob.token, id: b.open[0].id })).rejects.toThrow(/introuvable/);
    await t.mutation(api.market.cancel, { sessionToken: alice.token, id: b.open[0].id });
    expect(await countOf(t, alice.token)).toBe(1);
    expect((await t.query(api.market.board, {})).open).toHaveLength(0);
  });

  test('(v3.0.24) achat groupé en un appel : dans l’ordre, arrêt au premier refus, le déjà acheté reste acheté', async () => {
    const { t, alice, bob } = await setup();
    await give(t, alice.userId, A, 3);
    for (const p of [5, 6, 7]) await t.mutation(api.market.sell, { sessionToken: alice.token, cardId: A, rarity: 'common', price: p });
    const open = (await t.query(api.market.board, {})).open.sort((a, b) => a.price - b.price);
    // la 2e annonce au mauvais prix : la 1re est achetée, la 3e non
    const r = await t.mutation(api.market.buyMany, { sessionToken: bob.token, items: [{ id: open[0].id, price: 5 }, { id: open[1].id, price: 1 }, { id: open[2].id, price: 7 }] });
    expect(r.got).toBe(1);
    expect(r.err).toMatch(/⟦market\.6/);
    expect(await coinsOf(t, bob.userId)).toBe(95);
    expect(await countOf(t, bob.token)).toBe(1);
    const r2 = await t.mutation(api.market.buyMany, { sessionToken: bob.token, items: [{ id: open[1].id, price: 6 }, { id: open[2].id, price: 7 }] });
    expect(r2).toEqual({ got: 2, err: null });
    expect(await coinsOf(t, bob.userId)).toBe(82);
    expect(await coinsOf(t, alice.userId)).toBe(18);
    expect(await countOf(t, bob.token)).toBe(3);
  });

  test('achat : pièces de l’acheteur au vendeur, carte à l’acheteur, une seule fois ; pas assez de pièces = refus', async () => {
    const { t, alice, bob, carol } = await setup();
    await give(t, alice.userId, A, 2);
    await t.mutation(api.market.sell, { sessionToken: alice.token, cardId: A, rarity: 'common', price: 9 });
    const [m] = (await t.query(api.market.board, {})).open;
    await expect(t.mutation(api.market.buy, { sessionToken: alice.token, id: m.id, price: 9 })).rejects.toThrow(/⟦(market\.5)[⟧{]/);
    await expect(t.mutation(api.market.buy, { sessionToken: carol.token, id: m.id, price: 9 })).rejects.toThrow(/⟦(econLib\.2|economy\.8)[⟧{]/);
    await expect(t.mutation(api.market.buy, { sessionToken: bob.token, id: m.id, price: 5 })).rejects.toThrow(/⟦(market\.6)[⟧{]/);
    await t.mutation(api.market.buy, { sessionToken: bob.token, id: m.id, price: 9 });
    expect(await coinsOf(t, bob.userId)).toBe(91);
    expect(await coinsOf(t, alice.userId)).toBe(9);
    expect(await countOf(t, bob.token)).toBe(1);
    expect(await countOf(t, alice.token)).toBe(1);
    await expect(t.mutation(api.market.buy, { sessionToken: bob.token, id: m.id, price: 9 })).rejects.toThrow(/⟦(market\.4)[⟧{]/);
    const ab = await t.query(api.market.board, { sessionToken: alice.token });
    expect(ab.open).toHaveLength(0);
    expect(ab.sold).toHaveLength(1);
    expect((await t.query(api.market.board, { sessionToken: bob.token })).bought).toHaveLength(1);
  });

  test('une carte engagée dans un échange en attente ne se vend pas ; pas de Bébou', async () => {
    const { t, alice, bob } = await setup();
    await give(t, alice.userId, A, 1);
    await t.mutation(api.trades.propose, { sessionToken: alice.token, toUserId: bob.userId, offered: [{ cardId: A, rarity: 'common', count: 1 }], requested: [] });
    await expect(t.mutation(api.market.sell, { sessionToken: alice.token, cardId: A, rarity: 'common', price: 5 })).rejects.toThrow(/⟦(econLib\.13|econLib\.6|listings\.8|listings\.9|trades\.21|trades\.6)[⟧{]/);
    const bebou = CATALOG_CARDS.find((c) => c.baseRarity === 'secret');
    if (bebou) await expect(t.mutation(api.market.sell, { sessionToken: alice.token, cardId: bebou.id, rarity: 'secret', price: 5 })).rejects.toThrow(/⟦(deals\.5|market\.7)[⟧{]/);
  });
});

describe('changer le prix de sa vente (05/12, Hugo)', () => {
  test('seulement le vendeur, bornes du marché, l’acheteur paie le prix affiché', async () => {
    const t = convexTest(schema, modules);
    const mk = (name: string) =>
      t.run(async (ctx) => {
        const id = await ctx.db.insert('users', { discordId: name, username: name, displayName: name, packBalance: 0, lastDailyClaimAt: 0, totalPacksOpened: 0, lastSeenAt: Date.now() });
        await ctx.db.insert('sessions', { token: `tok-${name}`, userId: id, createdAt: Date.now(), expiresAt: Date.now() + 86400000 });
        return id;
      });
    const sel = await mk('sel');
    await mk('bob');
    const id = await t.run((ctx) => ctx.db.insert('market', { sellerId: sel, cardId: 'x', rarity: 'common', mintNumber: 1, price: 10, status: 'open', createdAt: Date.now() }));
    await expect(t.mutation(api.market.reprice, { sessionToken: 'tok-bob', id, price: 12 })).rejects.toThrow(/⟦(market\.11)[⟧{]/);
    await expect(t.mutation(api.market.reprice, { sessionToken: 'tok-sel', id, price: 0 })).rejects.toThrow();
    await t.mutation(api.market.reprice, { sessionToken: 'tok-sel', id, price: 12 });
    expect((await t.run((ctx) => ctx.db.get(id)))!.price).toBe(12);
    await expect(t.mutation(api.market.buy, { sessionToken: 'tok-bob', id, price: 10 })).rejects.toThrow(/⟦(market\.6)[⟧{]/);
  });
});
