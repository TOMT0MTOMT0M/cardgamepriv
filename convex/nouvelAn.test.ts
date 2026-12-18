/// <reference types="vite/client" />
/**
 * (18/12, Hugo) Nouvel An 2027 : recharge ×2 pour tout le monde du 31/12 12 h au 01/01 12 h (Paris), et le premier
 * booster ouvert en 2027 est un god pack (une fois par joueur).
 */
import { convexTest } from 'convex-test';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { api } from './_generated/api';
import schema from './schema';
import type { Id } from './_generated/dataModel';
import { GLOBAL_BOOSTS, PACK_REGEN_MS, applyRegen, boostLeft, fullAt } from '../src/core/packRegen';
import { eventRegen } from '../src/core/events';

const modules = import.meta.glob(['./**/*.ts', './**/*.js', '!./**/*.test.ts', '!./**/*.d.ts']);
const R = PACK_REGEN_MS;
const [S, E] = GLOBAL_BOOSTS[0];

describe('recharge ×2 du Nouvel An', () => {
  test('créneau : 31/12 12 h → 01/01 12 h, heure de Paris', () => {
    expect(new Date(S).toISOString()).toBe('2026-12-31T11:00:00.000Z');
    expect(new Date(E).toISOString()).toBe('2027-01-01T11:00:00.000Z');
  });
  test('avant : vitesse normale ; pendant : 2 min 30 ; à cheval : les deux', () => {
    expect(applyRegen(0, S - 10 * R, S)).toEqual({ balance: 10, regenAt: S, nextAt: S + R / 2 });
    expect(applyRegen(0, S, S + 3 * R)).toEqual({ balance: 6, regenAt: S + 3 * R, nextAt: S + 3.5 * R });
    // départ R/2 avant le créneau : le 1er booster arrive à S + R/4
    expect(applyRegen(0, S - R / 2, S - R / 2 + 1).nextAt).toBe(S + R / 4);
    // fin du créneau : 0,25 R réel en boost (= 0,5 R) puis 0,5 R normal
    expect(applyRegen(0, E - R / 4, E - R / 4 + 1).nextAt).toBe(E + R / 2);
    expect(applyRegen(0, E, E + 2.5 * R)).toEqual({ balance: 2, regenAt: E + 2 * R, nextAt: E + 3 * R });
  });
  test('boost d’arrivée qui chevauche le créneau : pas de ×4', () => {
    expect(applyRegen(0, S, S + 3 * R, S + R)).toEqual(applyRegen(0, S, S + 3 * R));
  });
  test('réserve pleine, bulle ×2, et pas pour la réserve d’un événement', () => {
    expect(fullAt(10, S, S)).toBe(S + 2.5 * R);
    expect(boostLeft(undefined, S + 1000)).toBe(E - S - 1000);
    expect(boostLeft(undefined, E)).toBe(0);
    const ev = eventRegen({ id: 'e', n: 0, at: S, ahead: 0 }, { id: 'e', startAt: S - 1, endAt: E + 1 }, S + 3_600_000, 3);
    expect(ev.balance).toBe(1);
  });
});

async function setup() {
  const t = convexTest(schema, modules);
  const userId = await t.run(async (ctx) => {
    const id = await ctx.db.insert('users', { discordId: 'a', username: 'a', displayName: 'alice', packBalance: 5, lastDailyClaimAt: 0, totalPacksOpened: 0, lastSeenAt: Date.now(), packRegenAt: Date.now(), coins: 100 });
    await ctx.db.insert('sessions', { token: 'tok', userId: id, createdAt: Date.now(), expiresAt: Date.now() + 40 * 86400000 });
    return id;
  });
  return { t, userId, token: 'tok' };
}
type T = Awaited<ReturnType<typeof setup>>['t'];
const user = (t: T, id: Id<'users'>) => t.run(async (ctx) => (await ctx.db.get(id))!);

describe('god pack du premier booster de 2027', () => {
  afterEach(() => vi.useRealTimers());

  test('31/12 à 23 h 59 (Paris) : booster normal, rien de marqué', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.UTC(2026, 11, 31, 22, 59));
    const { t, userId, token } = await setup();
    await t.mutation(api.packs.preparePack, { sessionToken: token, packKind: 'bebou' });
    expect((await user(t, userId)).nyGod).toBeUndefined();
  });

  test('01/01 à 0 h (Paris) : le premier est un god pack, le suivant non ; l’Avent attend son tour', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.UTC(2026, 11, 31, 23, 0, 1));
    const { t, userId, token } = await setup();
    await t.run((ctx) => ctx.db.patch(userId, { godPacks: 1 }));
    const pack = await t.mutation(api.packs.preparePack, { sessionToken: token, packKind: 'bebou' });
    expect(pack.god).toBe(true);
    expect(pack.cards.some((c) => c.rarity === 'mythic')).toBe(true);
    let u = await user(t, userId);
    expect(u.nyGod).toBe(2027);
    expect(u.godPacks).toBe(1);
    await t.mutation(api.packs.revealPack, { sessionToken: token, packId: pack._id });
    // le suivant : god pack de l'Avent en attente
    const p2 = await t.mutation(api.packs.preparePack, { sessionToken: token, packKind: 'bebou' });
    expect(p2.god).toBe(true);
    u = await user(t, userId);
    expect(u.godPacks).toBe(0);
    expect(u.nyGod).toBe(2027);
    await t.mutation(api.packs.revealPack, { sessionToken: token, packId: p2._id });
    await t.mutation(api.packs.preparePack, { sessionToken: token, packKind: 'bebou' });
    expect((await user(t, userId)).nyGod).toBe(2027);
  });
});
