import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vitest';
import { internal } from './_generated/api';
import schema from './schema';

const modules = import.meta.glob(['./**/*.ts', './**/*.js', '!./**/*.test.ts', '!./**/*.d.ts']);

describe('lanceur › économie (05/12, Hugo)', () => {
  test('pièces créées / détruites par jour, circulation', async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      const base = { username: 'x', displayName: 'X', packBalance: 0, lastDailyClaimAt: 0, totalPacksOpened: 0, lastSeenAt: Date.now() };
      const a = await ctx.db.insert('users', { ...base, discordId: 'a', coins: 300 });
      await ctx.db.insert('users', { ...base, discordId: 'b', coins: 100 });
      const now = Date.now();
      await ctx.db.insert('coinTx', { userId: a, amount: 50, reason: 'mission', label: '', createdAt: now });
      await ctx.db.insert('coinTx', { userId: a, amount: -20, reason: 'burn', label: '', createdAt: now });
    });
    const r = await t.query(internal.lanceurAdmin.economie, {});
    expect(r.circulation).toBe(400);
    expect(r.jours[0].cree).toBe(50);
    expect(r.jours[0].detruit).toBe(20);
    expect(r.motifs.burn).toBe(-20);
  });
});
