/// <reference types="vite/client" />
/** (admin 30/11) Onglet « 6★ tirés » : liste sur 7 jours, image proposée (photo) → validée → appliquée au patch, purge. */
import { convexTest } from 'convex-test';
import { describe, expect, test, vi } from 'vitest';
import { api, internal } from './_generated/api';
import schema from './schema';
import { CATALOG_CARDS } from './cardsCatalog';

const modules = import.meta.glob(['./**/*.ts', './**/*.js', '!./**/*.test.ts', '!./**/*.d.ts']);
const DAY = 86_400_000;
async function setup() {
  const t = convexTest(schema, modules);
  const mk = async (name: string, extra: Record<string, unknown> = {}) =>
    t.run(async (ctx) => {
      const userId = await ctx.db.insert('users', { discordId: name, username: name, displayName: name, packBalance: 5, lastDailyClaimAt: 0, totalPacksOpened: 3, lastSeenAt: Date.now(), ...extra });
      const token = `tok-${name}`;
      await ctx.db.insert('sessions', { token, userId, createdAt: Date.now(), expiresAt: Date.now() + 86400000 });
      return { userId, token };
    });
  return { t, alice: await mk('alice'), hugo: await mk('hugo', { isModerator: true }) };
}
const six = CATALOG_CARDS.find((c) => c.baseRarity === 'mythic')!;

describe('admin : 6★ tirés', () => {
  test('réservé à l’équipe', async () => {
    const { t, alice } = await setup();
    await expect(t.query(api.adminDash.drops6, { sessionToken: alice.token })).rejects.toThrow(/équipe/);
    await expect(t.mutation(api.adminDash.imageUploadUrl, { sessionToken: alice.token })).rejects.toThrow(/équipe/);
  });

  test('liste des 7 jours, photo proposée → validée → appliquée, puis purge des vieux drops', async () => {
    vi.useFakeTimers();
    const { t, alice, hugo } = await setup();
    await t.run(async (ctx) => {
      await ctx.db.insert('dropShots', { userId: alice.userId, displayName: 'alice', cardId: six.id, cardName: six.name, rarity: 'mythic', mintNumber: 3, isNew: true, createdAt: Date.now(), postedAt: Date.now() });
    });
    let list = await t.query(api.adminDash.drops6, { sessionToken: hugo.token });
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ cardId: six.id, player: 'alice', mint: 3, isNew: true, fix: null });

    // photo envoyée depuis le téléphone (stockage Convex), puis proposée pour la carte
    const storageId = await t.run((ctx) => ctx.storage.store(new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' })));
    await t.action(api.adminDash.proposeImage, { sessionToken: hugo.token, cardId: six.id, storageId });
    list = await t.query(api.adminDash.drops6, { sessionToken: hugo.token });
    expect(list[0].fix).toMatchObject({ by: 'hugo' });
    expect(list[0].fix?.validatedAt).toBeUndefined();
    expect(await t.query(internal.adminDash.imagesToApply, {})).toHaveLength(0);

    await t.mutation(api.adminDash.validateImage, { sessionToken: hugo.token, id: list[0].fix!.id as never, ok: true });
    const todo = await t.query(internal.adminDash.imagesToApply, {});
    expect(todo).toHaveLength(1);
    expect(todo[0]).toMatchObject({ cardId: six.id, validatedBy: 'hugo' });

    await t.mutation(internal.adminDash.markApplied, { ids: [todo[0].id as never], patch: 'v2.9.9' });
    expect(await t.query(internal.adminDash.imagesToApply, {})).toHaveLength(0);
    expect(await t.run((ctx) => ctx.storage.getUrl(storageId))).toBeNull();

    // 8 jours plus tard : le drop est purgé avec le reste (migrations:purgeOld enchaîne boosters → fil → drops)
    vi.advanceTimersByTime(8 * DAY);
    await t.mutation(internal.migrations.purgeOld, { part: 'drops' });
    expect(await t.query(api.adminDash.drops6, { sessionToken: hugo.token })).toHaveLength(0);
    expect(await t.run((ctx) => ctx.db.query('dropShots').collect())).toHaveLength(0);
    vi.useRealTimers();
  });

  test('une photo qui n’est pas une image est refusée et retirée', async () => {
    const { t, hugo } = await setup();
    const storageId = await t.run((ctx) => ctx.storage.store(new Blob(['pas une image'], { type: 'text/plain' })));
    await expect(t.action(api.adminDash.proposeImage, { sessionToken: hugo.token, cardId: six.id, storageId })).rejects.toThrow(/Photo refusée/);
    expect(await t.run((ctx) => ctx.storage.getUrl(storageId))).toBeNull();
  });
});
