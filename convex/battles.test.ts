/// <reference types="vite/client" />
/**
 * Tests de la Battle (16/12) : règles pures (src/core/battle.ts) et serveur (convex/battles.ts).
 *   npx vitest run convex/battles.test.ts
 */
import { convexTest } from 'convex-test';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { api, internal } from './_generated/api';
import schema from './schema';
import type { Id } from './_generated/dataModel';
import { battlePickShare, battlePrice, battleResult, canStart, formatProblem, seatFor } from '../src/core/battle';
import type { GameCard } from '../src/core/games';
import type { RarityId } from '../src/core/rarity';

const modules = import.meta.glob(['./**/*.ts', './**/*.js', '!./**/*.test.ts', '!./**/*.d.ts']);

async function setup(names: string[], coins = 10_000) {
  vi.useFakeTimers();
  const t = convexTest(schema, modules);
  const u: Record<string, { userId: Id<'users'>; token: string }> = {};
  for (const name of names)
    u[name] = await t.run(async (ctx) => {
      const userId = await ctx.db.insert('users', { discordId: name, username: name, displayName: name, packBalance: 15, lastDailyClaimAt: 0, totalPacksOpened: 0, lastSeenAt: Date.now(), packRegenAt: Date.now(), coins });
      const token = `tok-${name}`;
      await ctx.db.insert('sessions', { token, userId, createdAt: Date.now(), expiresAt: Date.now() + 86400000 });
      return { userId, token };
    });
  return { t, u };
}
const coins = (t: Awaited<ReturnType<typeof setup>>['t'], id: Id<'users'>) => t.run(async (ctx) => (await ctx.db.get(id))!.coins ?? 0);
const card = (rarity: RarityId, id = 'x'): GameCard => ({ cardId: id, cardName: id, rarity, mintNumber: 1, foilSeed: 1 });

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
/** le tirage est programmé (convex/games.ts `resolveBattle`) : on laisse passer les tâches lancées tout de suite */
const settle = async (t: Awaited<ReturnType<typeof setup>>['t']) => {
  vi.advanceTimersByTime(1);
  await t.finishInProgressScheduledFunctions();
};

describe('règles pures', () => {
  test('formats, prix, places', () => {
    expect(formatProblem({ teams: 2, size: 1 })).toBeNull();
    expect(formatProblem({ teams: 8, size: 1 })).toBeNull();
    expect(formatProblem({ teams: 2, size: 4 })).toBeNull();
    expect(formatProblem({ teams: 9, size: 1 })).not.toBeNull();
    expect(formatProblem({ teams: 3, size: 2 })).not.toBeNull();
    expect(battlePrice([{ kind: 'bebou' }, { kind: 'theme', themeId: 'gaming' }, { kind: 'theme', eventId: 'e' }])).toBe(300 + 300 + 3000);
    const f = { teams: 2, size: 2 };
    expect(seatFor(f, [{ team: 0 }])).toBe(1);
    expect(seatFor(f, [{ team: 0 }], 0)).toBe(0);
    expect(seatFor(f, [{ team: 0 }, { team: 0 }, { team: 1 }, { team: 1 }])).toBeNull();
    expect(canStart(f, [{ team: 0 }, { team: 0 }])).toBe(false);
    expect(canStart(f, [{ team: 0 }, { team: 1 }])).toBe(true);
  });

  test('chacun pour soi : le gagnant prend tout', () => {
    const r = battleResult([[card('common'), card('rare')], [card('epic')], [card('uncommon')]], [0, 1, 2], 3, Math.random);
    expect(r.stars).toEqual([4, 4, 2]);
    expect(r.winners).toEqual([0, 1]); // ex æquo : partagé entre 0 et 1
    expect(r.awarded[2]).toEqual([]);
    expect(r.awarded[0].length + r.awarded[1].length).toBe(4);
  });

  test('équipe : le meilleur prend les 6★, le reste à parts égales', () => {
    // équipe 0 : joueurs 0 (6★ + 1★ = 7) et 1 (3★) ; équipe 1 : joueurs 2 (2★) et 3 (2★)
    const cards = [[card('mythic', 'm'), card('common')], [card('rare')], [card('uncommon')], [card('uncommon')]];
    const r = battleResult(cards, [0, 0, 1, 1], 2, Math.random);
    expect(r.teamScore).toEqual([10, 4]);
    expect(r.winners).toEqual([0]);
    expect(r.awarded[0].some((c) => c.cardId === 'm')).toBe(true);
    expect(r.awarded[1].some((c) => c.cardId === 'm')).toBe(false);
    expect(r.awarded[2]).toEqual([]);
    // hors 6★ : 3★, 2★, 2★, 1★ → 4 et 4
    const s = (l: GameCard[]) => l.filter((c) => c.rarity !== 'mythic').reduce((a, c) => a + ({ common: 1, uncommon: 2, rare: 3 } as Record<string, number>)[c.rarity], 0);
    expect(s(r.awarded[0])).toBe(4);
    expect(s(r.awarded[1])).toBe(4);
  });

  test('équipes incomplètes : moyenne par joueur', () => {
    const r = battleResult([[card('rare')], [card('rare')], [card('legendary')]], [0, 0, 1], 2, Math.random);
    expect(r.teamScore).toEqual([3, 5]);
    expect(r.winners).toEqual([1]);
  });
});

describe('choix des 6★ (Hugo, 16/12)', () => {
  test('plusieurs 6★ : mises de côté pour le meilleur ; une seule : il a l’ascendant', () => {
    const two = battleResult([[card('mythic', 'm1'), card('secret', 's1'), card('rare')], [card('common')], [card('common')], [card('common')]], [0, 0, 1, 1], 2, () => 0.5);
    expect(two.pick?.by).toBe(0);
    expect(two.pick?.cards.map((c) => c.cardId).sort()).toEqual(['m1', 's1']);
    expect(two.awarded.flat().some((c) => c.cardId === 'm1' || c.cardId === 's1')).toBe(false);
    const one = battleResult([[card('mythic', 'm1'), card('rare')], [card('common')], [card('common')], [card('common')]], [0, 0, 1, 1], 2, () => 0.5);
    expect(one.pick).toBeUndefined();
    expect(one.awarded[0].some((c) => c.cardId === 'm1')).toBe(true);
  });
  test('il garde ce qu’il veut, le reste va au coéquipier le moins servi', () => {
    const pick = { by: 0, cards: [card('mythic', 'm1'), card('secret', 's1'), card('mythic', 'm2')] };
    const add = battlePickShare(pick, [0, 1, 2], [[card('rare')], [card('rare')], [card('common')]], [1]);
    expect(add[0].map((c) => c.cardId)).toEqual(['s1']);
    expect([...add[1], ...add[2]].map((c) => c.cardId).sort()).toEqual(['m1', 'm2']);
    expect(add[1].length).toBe(1);
    expect(add[2].length).toBe(1);
  });
});

describe('serveur', () => {
  test('1v1 : mise débitée, départ quand c’est plein, cartes au gagnant', async () => {
    const { t, u } = await setup(['a', 'b']);
    const id = await t.mutation(api.games.battleCreate, { sessionToken: u.a.token, packs: [{ kind: 'bebou' }, { kind: 'bebou' }], teams: 2, size: 1, hours: 3, friendsOnly: false });
    expect(await coins(t, u.a.userId)).toBe(10_000 - 600);
    await expect(t.mutation(api.games.battleJoin, { sessionToken: u.a.token, battleId: id })).rejects.toThrow();
    await t.mutation(api.games.battleJoin, { sessionToken: u.b.token, battleId: id });
    await settle(t);
    const b = (await t.query(api.battles.get, { sessionToken: u.a.token, battleId: id }))!;
    expect(b.status).toBe('done');
    expect(b.result!.cards).toHaveLength(2);
    expect(b.result!.cards[0]).toHaveLength(2);
    expect(b.ready).toBe(true);
    expect(b.winners).toBeUndefined(); // pas encore vue : résultat caché
    const all = b.result!.awarded.flat().length;
    expect(all).toBe(b.result!.cards.flat(2).length);
    await t.mutation(api.battles.markSeen, { sessionToken: u.a.token, battleId: id });
    const seen = (await t.query(api.battles.get, { sessionToken: u.a.token, battleId: id }))!;
    expect(seen.ready).toBe(false);
    expect(seen.winners).toBeDefined();
    // pity et boosters ouverts : inchangés
    const a = await t.run(async (ctx) => ctx.db.get(u.a.userId));
    expect(a!.totalPacksOpened).toBe(0);
    expect(a!.pityCount ?? 0).toBe(0);
  });

  test('échéance : seul → annulée et remboursée ; à deux sur trois places → part', async () => {
    const { t, u } = await setup(['a', 'b']);
    const lone = await t.mutation(api.games.battleCreate, { sessionToken: u.a.token, packs: [{ kind: 'bebou' }], teams: 3, size: 1, hours: 1, friendsOnly: false });
    await t.mutation(internal.games.battleExpire, { battleId: lone });
    expect((await t.query(api.battles.get, { sessionToken: u.a.token, battleId: lone }))!.status).toBe('cancelled');
    expect(await coins(t, u.a.userId)).toBe(10_000);
    const two = await t.mutation(api.games.battleCreate, { sessionToken: u.a.token, packs: [{ kind: 'bebou' }], teams: 3, size: 1, hours: 1, friendsOnly: false });
    await t.mutation(api.games.battleJoin, { sessionToken: u.b.token, battleId: two });
    expect((await t.query(api.battles.get, { sessionToken: u.a.token, battleId: two }))!.status).toBe('open');
    await t.mutation(internal.games.battleExpire, { battleId: two });
    await settle(t);
    expect((await t.query(api.battles.get, { sessionToken: u.a.token, battleId: two }))!.status).toBe('done');
  });

  test('amis seulement, pièces insuffisantes, format refusé', async () => {
    const { t, u } = await setup(['a', 'b']);
    const id = await t.mutation(api.games.battleCreate, { sessionToken: u.a.token, packs: [{ kind: 'bebou' }], teams: 2, size: 1, hours: 1, friendsOnly: true });
    await expect(t.mutation(api.games.battleJoin, { sessionToken: u.b.token, battleId: id })).rejects.toThrow(/amis/);
    const lobbyB = await t.query(api.battles.lobby, { sessionToken: u.b.token });
    expect(lobbyB.open).toHaveLength(0);
    await t.run(async (ctx) => ctx.db.insert('friendships', { requesterId: u.a.userId, addresseeId: u.b.userId, status: 'accepted', createdAt: 0 }));
    expect((await t.query(api.battles.lobby, { sessionToken: u.b.token })).open).toHaveLength(1);
    await t.run(async (ctx) => ctx.db.patch(u.b.userId, { coins: 100 }));
    await expect(t.mutation(api.games.battleJoin, { sessionToken: u.b.token, battleId: id })).rejects.toThrow();
    await expect(t.mutation(api.games.battleCreate, { sessionToken: u.a.token, packs: [{ kind: 'bebou' }], teams: 3, size: 2, hours: 1, friendsOnly: false })).rejects.toThrow(/Format/);
    await expect(t.mutation(api.games.battleCreate, { sessionToken: u.a.token, packs: [{ kind: 'bebou' }], teams: 2, size: 1, hours: 2, friendsOnly: false })).rejects.toThrow(/Délai/);
  });

  test('2v2 complet : départ automatique, 6★ annoncées avec la marque BATTLE', async () => {
    const { t, u } = await setup(['a', 'b', 'c', 'd']);
    const id = await t.mutation(api.games.battleCreate, { sessionToken: u.a.token, packs: [{ kind: 'bebou' }], teams: 2, size: 2, hours: 1, friendsOnly: false });
    await t.mutation(api.games.battleJoin, { sessionToken: u.b.token, battleId: id, team: 0 });
    await t.mutation(api.games.battleJoin, { sessionToken: u.c.token, battleId: id });
    await t.mutation(api.games.battleJoin, { sessionToken: u.d.token, battleId: id });
    await settle(t);
    const b = (await t.query(api.battles.get, { sessionToken: u.a.token, battleId: id }))!;
    expect(b.status).toBe('done');
    expect(b.players.map((p) => p.team)).toEqual([0, 0, 1, 1]);
    const feed = await t.run(async (ctx) => ctx.db.query('activityFeed').collect());
    for (const f of feed.filter((x) => x.big)) expect(f.via).toBe('battle');
    expect(feed.some((f) => f.kind === 'game')).toBe(true);
  });

  test('Gros tirages : une 6★ gagnée en battle garde sa marque (lot 3)', async () => {
    const { t, u: users } = await setup(['zoe']);
    const u = users.zoe.userId;
    const card = { cardId: 'x1', cardName: 'X', rarity: 'mythic' as const, mintNumber: 3 };
    await t.run(async (ctx) => {
      const { pushBigPull } = await import('./feed');
      const id = await ctx.db.insert('activityFeed', { userId: u, displayName: 'Zoé', kind: 'mythic_pull', big: true, via: 'battle', ...card, message: 'm', createdAt: 1 } as never);
      await pushBigPull(ctx, id); // première fois : résumé construit depuis l'index
      const id2 = await ctx.db.insert('activityFeed', { userId: u, displayName: 'Zoé', kind: 'mythic_pull', big: true, ...card, message: 'm', createdAt: 2 } as never);
      await pushBigPull(ctx, id2); // ensuite : ajoutée en tête
    });
    const rows = await t.query(api.feed.bigPulls, {});
    expect(rows.map((r) => r.via ?? null)).toEqual([null, 'battle']);
  });

  test('classement : victoires et plus gros gain (lot 4)', async () => {
    const { t, u } = await setup(['a', 'b']);
    for (let k = 0; k < 2; k++) {
      const id = await t.mutation(api.games.battleCreate, { sessionToken: u.a.token, packs: [{ kind: 'bebou' }], teams: 2, size: 1, hours: 3, friendsOnly: false });
      await t.mutation(api.games.battleJoin, { sessionToken: u.b.token, battleId: id });
      await settle(t);
    }
    const r = await t.query(api.battles.ranking, {});
    const rows = await t.run(async (ctx) => ctx.db.query('battleStats').collect());
    expect(rows.map((x) => x.played)).toEqual([2, 2]);
    expect(rows.reduce((a, x) => a + x.wins, 0)).toBeGreaterThanOrEqual(2);
    expect(r.wins.length).toBeGreaterThan(0);
    expect(r.best[0].best).toBeGreaterThan(0);
  });

  test('migration : Pack Battle / Battle Royale ouverts annulés, rien d’autre (lot 4)', async () => {
    const { t, u } = await setup(['a']);
    const ids = await t.run(async (ctx) => {
      const side = { userId: u.a.userId, name: 'a', packs: [{ kind: 'bebou' as const }], stake: { coins: 0, cards: [] }, ready: false };
      const open = await ctx.db.insert('duels', { creatorId: u.a.userId, status: 'open', sides: [side], createdAt: 1 } as never);
      const done = await ctx.db.insert('duels', { creatorId: u.a.userId, status: 'done', sides: [side], createdAt: 1 } as never);
      const ro = await ctx.db.insert('royales', { creatorId: u.a.userId, status: 'open', players: [{ userId: u.a.userId, name: 'a', pack: { kind: 'bebou' } }], createdAt: 1 } as never);
      return { open, done, ro };
    });
    expect(await t.mutation(internal.migrations.closeOldGames, {})).toEqual({ duels: 1, royales: 1 });
    expect(await t.mutation(internal.migrations.closeOldGames, {})).toEqual({ duels: 0, royales: 0 });
    const st = await t.run(async (ctx) => [(await ctx.db.get(ids.open))!.status, (await ctx.db.get(ids.done))!.status, (await ctx.db.get(ids.ro))!.status]);
    expect(st).toEqual(['cancelled', 'done', 'cancelled']);
    expect(await coins(t, u.a.userId)).toBe(10_000);
  });

  test('choix des 6★ : seul le meilleur choisit, une fois ; sinon il garde tout à l’échéance', async () => {
    const { t, u } = await setup(['a', 'b', 'c', 'd']);
    const mk = (keepPick: boolean) =>
      t.run(async (ctx) => {
        const players = (['a', 'b', 'c', 'd'] as const).map((n, i) => ({ userId: u[n].userId, name: n, team: i < 2 ? 0 : 1 }));
        const pick = { by: 0, cards: [card('mythic', 'm1'), card('secret', 's1')], until: Date.now() + 1000 };
        return ctx.db.insert('battles', { creatorId: u.a.userId, status: 'done', teams: 2, size: 2, packs: [{ kind: 'bebou' }], price: 300, friendsOnly: false, deadline: 0, players, result: { cards: [], stars: [13, 1, 1, 1], teamScore: [14, 2], winners: [0], awarded: [[], [], [], []], ...(keepPick ? { pick } : {}) }, seenBy: [], createdAt: 0 } as never);
      });
    const id = await mk(true);
    await expect(t.mutation(api.games.battlePick, { sessionToken: u.b.token, battleId: id, keep: [0] })).rejects.toThrow();
    await t.mutation(api.games.battlePick, { sessionToken: u.a.token, battleId: id, keep: [1] });
    const r = (await t.run(async (ctx) => ctx.db.get(id)))!.result!;
    expect(r.pick).toBeUndefined();
    expect(r.awarded[0].map((c) => c.cardId)).toEqual(['s1']);
    expect(r.awarded[1].map((c) => c.cardId)).toEqual(['m1']);
    await expect(t.mutation(api.games.battlePick, { sessionToken: u.a.token, battleId: id, keep: [0, 1] })).rejects.toThrow();
    const feed = await t.run(async (ctx) => ctx.db.query('activityFeed').collect());
    expect(feed.filter((f) => f.via === 'battle').map((f) => f.cardId).sort()).toEqual(['m1', 's1']);
    // échéance : il garde tout
    const id2 = await mk(true);
    await t.mutation(internal.games.battlePickExpire, { battleId: id2 });
    const r2 = (await t.run(async (ctx) => ctx.db.get(id2)))!.result!;
    expect(r2.awarded[0].map((c) => c.cardId)).toEqual(['m1', 's1']);
  });
});
