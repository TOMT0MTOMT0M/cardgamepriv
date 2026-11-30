/// <reference types="vite/client" />
/**
 * (V3, 30/11) Course aux titres uniques (convex/titleRace.ts) : le meneur de chaque titre, tiré des compteurs du
 * classement (rankInc) sans relire de collection ; dépassement, égalité, meneur qui perd des cartes, joueur banni.
 */
import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vitest';
import { api, internal } from './_generated/api';
import schema from './schema';
import type { Id } from './_generated/dataModel';
import { UNIQUE_TITLES, uniqueTitle, uniqueTitleSet } from '../src/core/uniqueTitles';
import { incFromRows, raceApply, raceCounts, raceLead, updateRace, type RaceRow, type RankInc } from './rankInc';
import { dropInv } from './invRev';

const modules = import.meta.glob(['./**/*.ts', './**/*.js', '!./**/*.test.ts', '!./**/*.testlib.ts', '!./**/*.d.ts']);

const U = (s: string) => s as Id<'users'>;

describe('calcul pur', () => {
  test('chaque titre : toutes les cartes de son album = son total (mêmes ensembles que la page Succès)', () => {
    const now = Date.now();
    for (const ut of UNIQUE_TITLES) {
      const cards = [...new Set(uniqueTitleSet(ut)!.cards.map((c) => c.id))];
      const inc = incFromRows(cards.map((cardId) => ({ cardId, rarity: 'common' as const, rev: 0, _creationTime: 0 })), [], now)!;
      const counts = raceCounts(inc);
      expect(counts[ut.id], ut.id).toBe(cards.length);
      // une carte en moins : une de moins
      const inc2 = incFromRows(cards.slice(1).map((cardId) => ({ cardId, rarity: 'common' as const, rev: 0, _creationTime: 0 })), [], now)!;
      expect(raceCounts(inc2)[ut.id], ut.id).toBe(cards.length - 1);
    }
  });

  test('dépasser prend la tête ; égalité : le meneur en place la garde ; le meneur qui perd des cartes est à recalculer', () => {
    let rows: RaceRow[] = [];
    rows = raceApply(rows, { u: U('a'), n: 'A', counts: { hokage: 10, radiant: 0 } }).rows;
    expect(rows.map((r) => [r.t, r.u, r.h])).toEqual([['hokage', 'a', 10]]);
    rows = raceApply(rows, { u: U('b'), n: 'B', counts: { hokage: 10, radiant: 3 } }).rows;
    expect(rows.map((r) => [r.t, r.u, r.h])).toEqual([['radiant', 'b', 3], ['hokage', 'a', 10]]);
    rows = raceApply(rows, { u: U('b'), n: 'B', counts: { hokage: 11 } }).rows;
    expect(rows.find((r) => r.t === 'hokage')).toMatchObject({ u: 'b', n: 'B', h: 11 });
    const r = raceApply(rows, { u: U('b'), n: 'B', counts: { hokage: 4 } });
    expect(r.dirty).toEqual(['hokage']);
    const lead = raceLead([{ u: U('a'), counts: { hokage: 10 } }, { u: U('b'), counts: { hokage: 4 } }, { u: U('c'), counts: { hokage: 10 } }], ['hokage', 'radiant'], new Map([['hokage', U('c')]]));
    expect(lead.get('hokage')).toEqual({ u: 'c', h: 10 });
    expect(lead.has('radiant')).toBe(false);
  });
});

describe('avec le cron du classement', () => {
  async function setup() {
    const t = convexTest(schema, modules);
    const [alice, bob] = await t.run(async (ctx) => {
      const out: Id<'users'>[] = [];
      for (const n of ['alice', 'bob']) out.push(await ctx.db.insert('users', { discordId: n, username: n, displayName: n, packBalance: 0, lastDailyClaimAt: 0, totalPacksOpened: 0, lastSeenAt: Date.now() }));
      return out;
    });
    return { t, alice, bob };
  }
  const hokage = () => [...new Set(uniqueTitleSet(uniqueTitle('hokage')!)!.cards.map((c) => c.id))];

  test('meneur tenu à jour, recalculé quand il perd des cartes ou est banni ; rien d’écrit si rien ne change', async () => {
    const { t, alice, bob } = await setup();
    const cards = hokage();
    const N = cards.length;
    await t.run(async (ctx) => {
      for (const [u, n] of [[alice, N - 3], [bob, N - 10]] as const)
        for (const cardId of cards.slice(0, n)) await ctx.db.insert('inventory', { userId: u, cardId, rarity: 'common', count: 1, bestMintNumber: 1, foilSeed: 1, firstPulledAt: 1, lastPulledAt: 1, rev: Date.now() });
    });
    expect(await t.query(api.titleRace.race, {})).toEqual([]);
    // (30/11) la page envoyait son jeton : il doit être accepté (avant : « extra field sessionToken », meneur jamais affiché)
    expect(await t.query(api.titleRace.race, { sessionToken: 'jeton' })).toEqual([]);
    await t.action(internal.profiles.refreshRanks, { all: true });
    const race1 = await t.query(api.titleRace.race, {});
    expect(race1.find((r) => r.titleId === 'hokage')).toEqual({ titleId: 'hokage', userId: alice, name: 'alice', have: N - 3, total: N });

    // rien n'a changé : le document n'est pas réécrit
    const at = () => t.run(async (ctx) => (await ctx.db.query('titleRace').collect()).map((d) => d.at));
    const at1 = await at();
    await t.action(internal.profiles.refreshRanks, { all: true });
    expect(await at()).toEqual(at1);
    expect(at1).toHaveLength(1);

    // alice perd 12 cartes (échange) : bob repasse devant (recalcul sur les compteurs de tout le monde)
    await t.run(async (ctx) => {
      const mine = await ctx.db.query('inventory').withIndex('by_user_card_rarity', (q) => q.eq('userId', alice)).collect();
      for (const r of mine.slice(0, 12)) await dropInv(ctx, r);
    });
    await t.action(internal.profiles.refreshRanks, { all: true });
    expect((await t.query(api.titleRace.race, {})).find((r) => r.titleId === 'hokage')).toMatchObject({ userId: bob, have: N - 10 });

    // bob banni : sa ligne quitte le classement, alice reprend la tête
    await t.run(async (ctx) => ctx.db.patch(bob, { bannedAt: Date.now() }));
    await t.action(internal.profiles.refreshRanks, { all: true });
    expect((await t.query(api.titleRace.race, {})).find((r) => r.titleId === 'hokage')).toMatchObject({ userId: alice, have: N - 15 });
  });

  test('premier passage sans document : tous les joueurs classés comptent, pas seulement ceux recalculés', async () => {
    const { t, alice, bob } = await setup();
    const cards = hokage();
    const N = cards.length;
    await t.run(async (ctx) => {
      for (const [u, n] of [[alice, N - 3], [bob, N - 10]] as const)
        for (const cardId of cards.slice(0, n)) await ctx.db.insert('inventory', { userId: u, cardId, rarity: 'common', count: 1, bestMintNumber: 1, foilSeed: 1, firstPulledAt: 1, lastPulledAt: 1, rev: Date.now() });
    });
    await t.action(internal.profiles.refreshRanks, { all: true });
    // le document disparaît (mise en ligne) ; seul bob est recalculé : alice, déjà classée, doit rester en tête
    await t.run(async (ctx) => {
      for (const d of await ctx.db.query('titleRace').collect()) await ctx.db.delete(d._id);
      const inc = (await ctx.db.query('rankInc').withIndex('by_user', (q) => q.eq('userId', bob)).first())!.inc as RankInc;
      await updateRace(ctx, [{ userId: bob, name: 'bob', inc }]);
    });
    expect((await t.query(api.titleRace.race, {})).find((r) => r.titleId === 'hokage')).toEqual({ titleId: 'hokage', userId: alice, name: 'alice', have: N - 3, total: N });
  });
});
