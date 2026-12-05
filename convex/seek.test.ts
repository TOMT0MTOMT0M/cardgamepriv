/** (05/12, Hugo) « Je cherche cet album » : un album réel, un seul à la fois, visible dans le profil */
import { convexTest } from 'convex-test';
import { expect, test } from 'vitest';
import { api } from './_generated/api';
import schema from './schema';

const modules = import.meta.glob(['./**/*.ts', './**/*.js', '!./**/*.test.ts', '!./**/*.d.ts']);

test('setSeek : pose, remplace, retire ; album inconnu refusé', async () => {
  const t = convexTest(schema, modules);
  const id = await t.run(async (ctx) => {
    const u = await ctx.db.insert('users', { discordId: 'a', username: 'a', displayName: 'A', packBalance: 0, lastDailyClaimAt: 0, totalPacksOpened: 0, lastSeenAt: Date.now() });
    await ctx.db.insert('sessions', { token: 'tok', userId: u, createdAt: Date.now(), expiresAt: Date.now() + 86400000 });
    return u;
  });
  await t.mutation(api.profiles.setSeek, { sessionToken: 'tok', subId: 'pkm-kanto' });
  expect((await t.query(api.profiles.profile, { userId: id }))?.seekSub).toBe('pkm-kanto');
  await expect(t.mutation(api.profiles.setSeek, { sessionToken: 'tok', subId: 'nimporte-quoi' })).rejects.toThrow(/⟦(profiles\.9)[⟧{]/);
  await t.mutation(api.profiles.setSeek, { sessionToken: 'tok' });
  expect((await t.query(api.profiles.profile, { userId: id }))?.seekSub).toBeUndefined();
});
