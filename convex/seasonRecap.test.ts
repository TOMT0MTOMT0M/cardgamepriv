/// <reference types="vite/client" />
/**
 * (30/11) Récap de la saison 0 (« Wrapped ») : calculé à la clôture de la saison (convex/seasonRecap.ts), lu par le
 * joueur, montré d'office une seule fois. Règles pures : src/core/seasonRecap.ts.
 */
import { convexTest } from 'convex-test';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { api, internal } from './_generated/api';
import schema from './schema';
import { beatPct, invSummary, rankIn, topThemeOf } from '../src/core/seasonRecap';

const modules = import.meta.glob(['./**/*.ts', './**/*.js', '!./**/*.test.ts', '!./**/*.d.ts']);
const paris = (iso: string) => Date.parse(`${iso}+01:00`);

describe('récap : règles pures', () => {
  test('jours joués, plus grosse journée, 6★ triées, plus belle carte, après la clôture ignoré', () => {
    const at = (d: string) => paris(`2026-11-${d}T20:00:00`);
    const s = invSummary(
      [
        { cardId: 'a', rarity: 'common', bestMintNumber: 50, firstPulledAt: at('08'), lastPulledAt: at('12') },
        { cardId: 'b', rarity: 'mythic', bestMintNumber: 9, firstPulledAt: at('08'), lastPulledAt: at('08') },
        { cardId: 'c', rarity: 'mythic', bestMintNumber: 2, firstPulledAt: at('09'), lastPulledAt: at('09') },
        { cardId: 'd', rarity: 'legendary', bestMintNumber: 1, firstPulledAt: at('08'), lastPulledAt: at('08') },
        { cardId: 'z', rarity: 'secret', bestMintNumber: 1, firstPulledAt: paris('2026-12-01T00:10:00'), lastPulledAt: 0 },
      ],
      paris('2026-12-01T00:00:00'),
    );
    expect(s.days).toBe(3); // 08, 09, 12
    expect(s.bestDay).toEqual({ day: '2026-11-08', cards: 3 });
    expect(s.sixes).toBe(2);
    expect(s.sixCards.map((c) => c.cardId)).toEqual(['c', 'b']);
    expect(s.best).toEqual({ cardId: 'c', rarity: 'mythic', mint: 2 });
    expect([s.fives, s.secrets]).toEqual([1, 0]);
    expect(s.firstAt).toBe(at('08'));
  });
  test('comparaisons', () => {
    expect(beatPct(10, [10, 5, 20, 1])).toBe(67);
    expect(beatPct(10, [10])).toBe(0);
    expect(rankIn(20, [10, 20, 30, 20])).toBe(2);
    expect(topThemeOf({ worldUniques: 3, gamingUniques: 9 })).toEqual({ id: 'gaming', uniques: 9 });
    expect(topThemeOf({})).toBeNull();
  });
});

describe('récap : clôture de la saison 0', () => {
  afterEach(() => vi.useRealTimers());

  test('calculé à minuit pour chaque joueur, lu, vu une fois ; pas de récap sans booster ouvert', async () => {
    vi.useFakeTimers();
    const t = convexTest(schema, modules);
    const mk = (name: string, opened: number) =>
      t.run(async (ctx) => {
        const userId = await ctx.db.insert('users', { discordId: name, username: name, displayName: name, packBalance: 5, lastDailyClaimAt: 0, totalPacksOpened: opened, lastSeenAt: Date.now() });
        await ctx.db.insert('sessions', { token: `tok-${name}`, userId, createdAt: Date.now(), expiresAt: Date.now() + 86_400_000 * 30 });
        return userId;
      });
    const alice = await mk('alice', 300);
    const bob = await mk('bob', 40);
    const idle = await mk('idle', 0);
    const day = (d: string) => paris(`2026-11-${d}T21:00:00`);
    await t.run(async (ctx) => {
      const inv = (userId: typeof alice, cardId: string, rarity: 'common' | 'mythic', d: string, mint: number) =>
        ctx.db.insert('inventory', { userId, cardId, rarity, count: 1, bestMintNumber: mint, foilSeed: 1, firstPulledAt: day(d), lastPulledAt: day(d) });
      await inv(alice, 'c1', 'common', '10', 40);
      await inv(alice, 'c2', 'mythic', '11', 3);
      await inv(alice, 'c3', 'common', '20', 12);
      await inv(bob, 'c1', 'common', '15', 41);
      await ctx.db.insert('rankRows', { userId: alice, row: { name: 'alice', uniques: 3, packsOpened: 300 }, stats: { uniques: 3, total: 100, gamingUniques: 2 }, updatedAt: 0 });
      await ctx.db.insert('rankRows', { userId: bob, row: { name: 'bob', uniques: 1, packsOpened: 40 }, stats: { uniques: 1, total: 100, popUniques: 1 }, updatedAt: 0 });
      await ctx.db.insert('seasons', { key: '2026-11', status: 'open', startAt: 0, bases: [alice, bob, idle].map((userId) => ({ userId, uniques: 0, packs: 0 })) });
    });

    // avant la clôture : rien
    expect(await t.query(api.seasonRecap.mine, { sessionToken: 'tok-alice' })).toBeNull();
    await t.mutation(internal.seasons.advance, { now: paris('2026-12-01T00:00:05') });
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    const a = (await t.query(api.seasonRecap.mine, { sessionToken: 'tok-alice' }))!;
    expect(a.seen).toBe(false);
    expect(a.data).toMatchObject({ key: '2026-11', name: 'alice', rank: 1, ranked: 2, gained: 3, reward: 1, god: true, packs: 300, packsBeat: 100, days: 3, sixes: 1, uniques: 3, total: 100, overallRank: 1, players: 2 });
    expect(a.data.topTheme).toEqual({ id: 'gaming', uniques: 2 });
    expect(a.data.best).toEqual({ cardId: 'c2', rarity: 'mythic', mint: 3 });
    const b = (await t.query(api.seasonRecap.mine, { sessionToken: 'tok-bob' }))!;
    expect(b.data).toMatchObject({ rank: 2, reward: 20, god: false, packsBeat: 0, overallRank: 2, sixes: 0, best: { cardId: 'c1' } });
    expect(await t.query(api.seasonRecap.mine, { sessionToken: 'tok-idle' })).toBeNull();
    expect(await t.query(api.seasonRecap.mine, {})).toBeNull();

    await t.mutation(api.seasonRecap.markSeen, { sessionToken: 'tok-alice' });
    expect((await t.query(api.seasonRecap.mine, { sessionToken: 'tok-alice' }))!.seen).toBe(true);
    // recalcul à la main : chiffres refaits, « vu » gardé
    await t.mutation(internal.seasonRecap.build, { key: '2026-11' });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect((await t.query(api.seasonRecap.mine, { sessionToken: 'tok-alice' }))!.seen).toBe(true);
    expect(await t.run(async (ctx) => (await ctx.db.query('seasonRecaps').collect()).length)).toBe(2);
  });

  test('saison pas encore fermée : rien n\'est calculé', async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => ctx.db.insert('seasons', { key: '2026-11', status: 'open', startAt: 0, bases: [] }));
    expect(await t.mutation(internal.seasonRecap.build, { key: '2026-11' })).toEqual({ skipped: 'saison 2026-11 pas encore fermée' });
  });
});

describe('récap de chaque saison (05/12, Hugo)', () => {
  test('mine / markSeen : le récap de la DERNIÈRE saison close', async () => {
    const t = convexTest(schema, modules);
    const userId = await t.run(async (ctx) => {
      const u = await ctx.db.insert('users', { discordId: 'r', username: 'r', displayName: 'R', packBalance: 0, lastDailyClaimAt: 0, totalPacksOpened: 0, lastSeenAt: Date.now() });
      await ctx.db.insert('sessions', { token: 'tok-r', userId: u, createdAt: Date.now(), expiresAt: Date.now() + 86400000 });
      await ctx.db.insert('seasonRecaps', { userId: u, key: '2026-11', data: { key: '2026-11' }, builtAt: 1, seenAt: 2 });
      await ctx.db.insert('seasonRecaps', { userId: u, key: '2026-12', data: { key: '2026-12' }, builtAt: 3 });
      return u;
    });
    const r = await t.query(api.seasonRecap.mine, { sessionToken: 'tok-r' });
    expect(r?.data.key).toBe('2026-12');
    expect(r?.seen).toBe(false);
    await t.mutation(api.seasonRecap.markSeen, { sessionToken: 'tok-r' });
    expect((await t.query(api.seasonRecap.mine, { sessionToken: 'tok-r' }))?.seen).toBe(true);
    expect(userId).toBeTruthy();
  });
});
