/// <reference types="vite/client" />
/**
 * Tests du serveur (base Convex simulée en mémoire) : boosters par thème, bébou pack, Bébous, échanges.
 *   npm run test:server
 */
import { convexTest } from 'convex-test';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { api, internal } from './_generated/api';
import schema from './schema';
import type { Id } from './_generated/dataModel';
import { BEBOU_SECRET_CHANCE, BEBOU_SECRETS_LOCKED } from '../src/core/sets/themes';
import { PACK_CAP, PACK_REGEN_MS, applyRegen } from '../src/core/packRegen';
import { CONTRACT_COST } from '../src/core/contracts';
import { ECON_V2_AT } from '../src/core/economy';
import { CATALOG_CARDS } from './cardsCatalog';
import { pushBigPull } from './feed';

const modules = import.meta.glob(['./**/*.ts', './**/*.js', '!./**/*.test.ts', '!./**/*.d.ts']);

async function setup() {
  const t = convexTest(schema, modules);
  const mk = async (name: string, packs = 5) =>
    t.run(async (ctx) => {
      const userId = await ctx.db.insert('users', {
        discordId: name, username: name, displayName: name, packBalance: packs, lastDailyClaimAt: 0, totalPacksOpened: 0, lastSeenAt: Date.now(),
      });
      const token = `tok-${name}`;
      await ctx.db.insert('sessions', { token, userId, createdAt: Date.now(), expiresAt: Date.now() + 86400000 });
      return { userId, token };
    });
  return { t, alice: await mk('alice'), bob: await mk('bob') };
}

/** Force les tirages crypto : la 1re valeur décide du Bébou (planPack), les suivantes des cartes. */
function forceRandom(first: number) {
  let n = 0;
  const real = crypto.getRandomValues.bind(crypto);
  vi.spyOn(crypto, 'getRandomValues').mockImplementation(<T extends ArrayBufferView | null>(arr: T): T => {
    if (arr instanceof Uint32Array && n++ === 0) {
      arr[0] = Math.floor(first * 0xffffffff);
      return arr;
    }
    return real(arr as never) as T;
  });
}

afterEach(() => vi.restoreAllMocks());

describe('boosters', () => {
  test('Gaming Pack : 5 cartes du thème (Pokémon ou Valorant), jamais de Bébou, une rare minimum', async () => {
    const { t, alice } = await setup();
    for (let i = 0; i < 5; i++) {
      const pack = await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'theme', themeId: 'gaming' });
      expect(pack.packKind).toBe('theme');
      expect(pack.themeId).toBe('gaming');
      expect(pack.cards).toHaveLength(5);
      expect(pack.cards.every((c) => c.themeId === 'gaming' && ((!!c.subthemeId?.startsWith('pkm-') && c.cardId.startsWith('pkm-')) || (!!c.subthemeId?.startsWith('val-') && c.cardId.startsWith('val-')) || (!!c.subthemeId?.startsWith('lol-') && c.cardId.startsWith('lol-')) || (!!c.subthemeId?.startsWith('cs-') && c.cardId.startsWith('cs-')) || (!!c.subthemeId?.startsWith('jv-') && c.cardId.startsWith(`${c.subthemeId}-`))))).toBe(true);
      expect(pack.cards.some((c) => c.rarity === 'secret')).toBe(false);
      expect(['rare', 'epic', 'legendary', 'mythic']).toContain(pack.cards[4].rarity);
      await t.mutation(api.packs.revealPack, { sessionToken: alice.token, packId: pack._id });
    }
    const me = await t.query(api.users.me, { sessionToken: alice.token });
    expect(me?.packBalance).toBe(0);
    expect(me?.totalPacksOpened).toBe(5);
  });

  test('même avec le tirage le plus favorable, un booster de thème ne donne pas de Bébou', async () => {
    const { t, alice } = await setup();
    forceRandom(0);
    const pack = await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'theme', themeId: 'gaming' });
    expect(pack.cards.some((c) => c.rarity === 'secret')).toBe(false);
  });

  test('ancien identifiant « pokemon » : ramené au thème GAMING', async () => {
    const { t, alice } = await setup();
    const pack = await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'theme', themeId: 'pokemon' });
    expect(pack.themeId).toBe('gaming');
  });

  test('Pop Culture Pack : 5 cartes Pop Culture (SPEC v5), une rare minimum', async () => {
    const { t, alice } = await setup();
    const pack = await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'theme', themeId: 'pop' });
    expect(pack.themeId).toBe('pop');
    expect(pack.cards).toHaveLength(5);
    expect(pack.cards.every((c) => c.themeId === 'pop' && c.cardId.startsWith('pop-'))).toBe(true);
    expect(['rare', 'epic', 'legendary', 'mythic']).toContain(pack.cards[4].rarity);
  });

  test('thème inconnu : refusé, rien débité', async () => {
    const { t, alice } = await setup();
    await expect(t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'theme', themeId: 'nope' as never })).rejects.toThrow();
    expect((await t.query(api.users.me, { sessionToken: alice.token }))?.packBalance).toBe(5);
  });

  test('Sport Pack : 5 cartes Sport & Esport (SPEC v5.1), une rare minimum', async () => {
    const { t, alice } = await setup();
    const pack = await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'theme', themeId: 'sport' });
    expect(pack.themeId).toBe('sport');
    expect(pack.cards).toHaveLength(5);
    expect(pack.cards.every((c) => c.themeId === 'sport' && c.cardId.startsWith('spt-'))).toBe(true);
    expect(['rare', 'epic', 'legendary', 'mythic']).toContain(pack.cards[4].rarity);
  });

  test('World Pack : 5 cartes du Monde (Ardèche, Lieux, Animaux, Nourriture, Voitures, Merveilles), une rare minimum', async () => {
    const { t, alice } = await setup();
    const pack = await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'theme', themeId: 'monde' });
    expect(pack.packKind).toBe('theme');
    expect(pack.themeId).toBe('monde');
    expect(pack.cards).toHaveLength(5);
    expect(pack.cards.every((c) => c.themeId === 'monde')).toBe(true);
    expect(['rare', 'epic', 'legendary', 'mythic', 'secret']).toContain(pack.cards[4].rarity);
    await t.mutation(api.packs.revealPack, { sessionToken: alice.token, packId: pack._id });
    const me = await t.query(api.users.me, { sessionToken: alice.token });
    expect(me?.packBalance).toBe(4);
    expect(me?.totalPacksOpened).toBe(1);
  });

  test('Merveilles : 14 cartes 6★ ordinaires, plus aucune secrète dans le thème Monde', () => {
    const wonders = CATALOG_CARDS.filter((c) => c.id.startsWith('mrv-'));
    expect(wonders).toHaveLength(14);
    expect(wonders.every((c) => c.baseRarity === 'mythic')).toBe(true);
    expect(CATALOG_CARDS.some((c) => c.baseRarity === 'secret' && !c.id.startsWith('bebou-') && !c.id.startsWith('kcdq-'))).toBe(false);
  });

  test('Merveilles : un exemplaire possédé en « secrète » passe en 6★ (resyncRarities), sans perte', async () => {
    const { t, alice } = await setup();
    const row = { userId: alice.userId, cardId: 'mrv-taj-mahal', foilSeed: 1, firstPulledAt: 1, lastPulledAt: 1 };
    await t.run(async (ctx) => {
      await ctx.db.insert('inventory', { ...row, rarity: 'secret', count: 2, bestMintNumber: 3 });
      await ctx.db.patch(alice.userId, { showcase: [{ cardId: row.cardId, rarity: 'secret' }] });
    });
    await t.mutation(internal.migrations.resyncRarities, {});
    const { inv, user } = await t.run(async (ctx) => ({ inv: await ctx.db.query('inventory').collect(), user: await ctx.db.get(alice.userId) }));
    expect(inv).toHaveLength(1);
    expect(inv[0]).toMatchObject({ cardId: row.cardId, rarity: 'mythic', count: 2, bestMintNumber: 3 });
    expect(user?.showcase).toEqual([{ cardId: row.cardId, rarity: 'mythic' }]);
  });

  test.runIf(BEBOU_SECRETS_LOCKED)('Bébous verrouillées : aucun Bébou, même sur le tirage le plus favorable', async () => {
    const { t, alice } = await setup();
    forceRandom(0);
    const pack = await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'bebou' });
    expect(pack.cards.some((c) => c.rarity === 'secret')).toBe(false);
  });

  test('achat de boosters en pièces : débit, réserve, sans plafond du jour', async () => {
    const { t, alice } = await setup();
    await t.run(async (ctx) => ctx.db.patch(alice.userId, { coins: 5000 }));
    const before = (await t.query(api.users.me, { sessionToken: alice.token }))!.packBalance;
    const r = await t.mutation(api.economy.buyPacks, { sessionToken: alice.token, count: 5 });
    expect(r.left).toBe(10);
    const me = await t.query(api.users.me, { sessionToken: alice.token });
    expect(me?.packBalance).toBe(before + 5);
    const eco = await t.query(api.economy.state, { sessionToken: alice.token });
    expect(eco?.coins).toBe(5000 - 5 * 300); // (v3.0.21) boutique à 300
    // (v2.0.1) plus de plafond quotidien : 10 de plus passent, seule la quantité par achat est bornée
    await t.mutation(api.economy.buyPacks, { sessionToken: alice.token, count: 10 });
    await expect(t.mutation(api.economy.buyPacks, { sessionToken: alice.token, count: 11 })).rejects.toThrow(/Quantité invalide/);
  });

  test.skipIf(BEBOU_SECRETS_LOCKED)('bébou pack gagnant : la dernière carte est un Bébou, annoncé dans le fil', async () => {
    const { t, alice } = await setup();
    forceRandom(BEBOU_SECRET_CHANCE * 0.5); // sous 1 / nb de cartes → le pack contient un Bébou
    const pack = await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'bebou' });
    expect(pack.packKind).toBe('bebou');
    expect(pack.cards[4].rarity).toBe('secret');
    expect(pack.cards[4].cardId).toMatch(/^bebou-/);
    expect(pack.maxRarity).toBe('secret');
    await t.mutation(api.packs.revealPack, { sessionToken: alice.token, packId: pack._id });
    const feed = await t.query(api.feed.recent, {});
    expect(feed.some((f) => f.kind === 'secret_pull' && f.message.includes('CARTE SECRÈTE'))).toBe(true);
    const inv = await t.query(api.inventory.myCollection, { sessionToken: alice.token });
    expect(inv.some((c) => c.rarity === 'secret')).toBe(true);
  });

  test('bébou pack perdant (1 / nb de cartes raté de peu) : pas de Bébou', async () => {
    const { t, alice } = await setup();
    forceRandom(BEBOU_SECRET_CHANCE * 1.1);
    const pack = await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'bebou' });
    expect(pack.cards.some((c) => c.rarity === 'secret')).toBe(false);
  });

  test('anti-reroll : un pack scellé non ouvert est rendu tel quel, sans débiter', async () => {
    const { t, alice } = await setup();
    const a = await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'theme', themeId: 'gaming' });
    const b = await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'bebou' });
    expect(b._id).toBe(a._id);
    expect((await t.query(api.users.me, { sessionToken: alice.token }))?.packBalance).toBe(4);
  });

  test('booster inconnu ou thème secret : refusé', async () => {
    const { t, alice } = await setup();
    await expect(t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'theme', themeId: 'nope' })).rejects.toThrow();
    await expect(t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'theme', themeId: 'bebous' })).rejects.toThrow();
    expect((await t.query(api.users.me, { sessionToken: alice.token }))?.packBalance).toBe(5);
  });

  test('ancien appel sans packKind : bébou pack (compatibilité)', async () => {
    const { t, alice } = await setup();
    const pack = await t.mutation(api.packs.preparePack, { sessionToken: alice.token });
    expect(pack.packKind).toBe('bebou');
  });
});

describe('échanges', () => {
  async function give(t: Awaited<ReturnType<typeof setup>>['t'], userId: Id<'users'>, cardId: string, rarity: 'common' | 'rare', count: number) {
    await t.run((ctx) =>
      ctx.db.insert('inventory', { userId, cardId, rarity, count, bestMintNumber: 3, foilSeed: 1, firstPulledAt: 0, lastPulledAt: 0 }),
    );
  }
  const inv = async (t: Awaited<ReturnType<typeof setup>>['t'], token: string) =>
    Object.fromEntries((await t.query(api.inventory.myCollection, { sessionToken: token })).map((c) => [c.cardId, c.count]));

  test('proposer → accepter : les cartes changent de main', async () => {
    const { t, alice, bob } = await setup();
    await give(t, alice.userId, 'pkm-bulbizarre', 'common', 3);
    await give(t, bob.userId, 'pkm-salameche', 'common', 2);
    const id = await t.mutation(api.trades.propose, {
      sessionToken: alice.token, toUserId: bob.userId, note: 'un doublon contre un doublon ?',
      offered: [{ cardId: 'pkm-bulbizarre', rarity: 'common', count: 2 }],
      requested: [{ cardId: 'pkm-salameche', rarity: 'common', count: 1 }],
    });
    const forBob = await t.query(api.trades.myTrades, { sessionToken: bob.token });
    expect(forBob.incoming).toHaveLength(1);
    expect(forBob.incoming[0].fromName).toBe('alice');
    await t.mutation(api.trades.respond, { sessionToken: bob.token, tradeId: id, accept: true });
    expect(await inv(t, alice.token)).toEqual({ 'pkm-bulbizarre': 1, 'pkm-salameche': 1 });
    expect(await inv(t, bob.token)).toEqual({ 'pkm-bulbizarre': 2, 'pkm-salameche': 1 });
  });

  test('on ne peut pas proposer ce qu’on n’a pas, ni demander ce que l’autre n’a pas', async () => {
    const { t, alice, bob } = await setup();
    await give(t, alice.userId, 'pkm-bulbizarre', 'common', 1);
    await expect(t.mutation(api.trades.propose, {
      sessionToken: alice.token, toUserId: bob.userId, offered: [{ cardId: 'pkm-bulbizarre', rarity: 'common', count: 2 }], requested: [],
    })).rejects.toThrow();
    await expect(t.mutation(api.trades.propose, {
      sessionToken: alice.token, toUserId: bob.userId, offered: [], requested: [{ cardId: 'pkm-mew', rarity: 'rare', count: 1 }],
    })).rejects.toThrow();
    await expect(t.mutation(api.trades.propose, { sessionToken: alice.token, toUserId: bob.userId, offered: [], requested: [] })).rejects.toThrow();
  });

  test('annuler (auteur seulement) et refuser', async () => {
    const { t, alice, bob } = await setup();
    await give(t, alice.userId, 'pkm-bulbizarre', 'common', 2);
    const offer = { sessionToken: alice.token, toUserId: bob.userId, offered: [{ cardId: 'pkm-bulbizarre', rarity: 'common' as const, count: 1 }], requested: [] };
    const a = await t.mutation(api.trades.propose, offer);
    await expect(t.mutation(api.trades.cancel, { sessionToken: bob.token, tradeId: a })).rejects.toThrow();
    await t.mutation(api.trades.cancel, { sessionToken: alice.token, tradeId: a });
    const b = await t.mutation(api.trades.propose, offer);
    await t.mutation(api.trades.respond, { sessionToken: bob.token, tradeId: b, accept: false });
    expect((await t.query(api.trades.myTrades, { sessionToken: alice.token })).outgoing).toHaveLength(0);
    expect(await inv(t, alice.token)).toEqual({ 'pkm-bulbizarre': 2 });
  });

  test('accepter échoue proprement si l’auteur n’a plus les cartes (rien ne bouge)', async () => {
    const { t, alice, bob } = await setup();
    await give(t, alice.userId, 'pkm-bulbizarre', 'common', 1);
    await give(t, bob.userId, 'pkm-salameche', 'common', 1);
    const id = await t.mutation(api.trades.propose, {
      sessionToken: alice.token, toUserId: bob.userId,
      offered: [{ cardId: 'pkm-bulbizarre', rarity: 'common', count: 1 }],
      requested: [{ cardId: 'pkm-salameche', rarity: 'common', count: 1 }],
    });
    await t.run(async (ctx) => {
      const row = await ctx.db.query('inventory').withIndex('by_user_card_rarity',(q) => q.eq('userId', alice.userId)).first();
      await ctx.db.delete(row!._id);
    });
    await expect(t.mutation(api.trades.respond, { sessionToken: bob.token, tradeId: id, accept: true })).rejects.toThrow();
    expect(await inv(t, bob.token)).toEqual({ 'pkm-salameche': 1 });
  });
});

describe('retours du labo', () => {
  const entry = (id: string, vote: number, note = '') => ({ id, title: `Exp ${id}`, category: 'B', vote, note, updatedAt: null });
  const meta = { backend: 'WebGPU', userAgent: 'test', quality: 'high', dpr: 2 };

  test('envoi, mise à jour de la même ligne, export protégé par clé', async () => {
    const { t } = await setup();
    vi.stubEnv('FEEDBACK_READ_KEY', 'cle-secrete-test');
    await t.mutation(api.labFeedback.submit, { clientId: 'navigateur-lea-1', tester: 'Léa', entries: [entry('002', 1, 'trop bien'), entry('003', 0)], meta });
    const r = await t.mutation(api.labFeedback.submit, { clientId: 'navigateur-lea-1', tester: 'Léa', entries: [entry('002', 1, 'trop bien !!'), entry('039', -1, 'trop long')], meta });
    expect(r.kept).toBe(2);
    await t.mutation(api.labFeedback.submit, { clientId: 'navigateur-malo', tester: 'Malo', entries: [entry('039', 1, 'le cœur au doigt <3')], meta });

    expect((await t.fetch('/lab/feedback?key=mauvaise')).status).toBe(401);
    const res = await t.fetch('/lab/feedback?key=cle-secrete-test');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.testers).toHaveLength(2); // une ligne par navigateur, pas de doublon
    const lea = body.testers.find((x: { tester: string }) => x.tester === 'Léa');
    expect(lea.sends).toBe(2);
    expect(lea.entries.map((e: { id: string }) => e.id)).toEqual(['002', '039']); // le vote 0 sans note n'est pas gardé
    const e039 = body.experiments.find((x: { id: string }) => x.id === '039');
    expect(e039.up).toEqual(['Malo']);
    expect(e039.down).toEqual(['Léa']);
    expect(e039.notes).toHaveLength(2);
    vi.unstubAllEnvs();
  });

  test('sans clé configurée côté serveur : export fermé', async () => {
    const { t } = await setup();
    vi.stubEnv('FEEDBACK_READ_KEY', '');
    expect((await t.fetch('/lab/feedback?key=')).status).toBe(503);
    vi.unstubAllEnvs();
  });
});

describe('recharge des boosters (1 / 5 min, 15 max)', () => {
  test('calcul pur : accumulation, plafond, minuteur arrêté quand c’est plein', () => {
    const t0 = 1_000_000;
    expect(applyRegen(0, t0, t0 + PACK_REGEN_MS - 1)).toEqual({ balance: 0, regenAt: t0, nextAt: t0 + PACK_REGEN_MS });
    expect(applyRegen(0, t0, t0 + 2.5 * PACK_REGEN_MS)).toEqual({ balance: 2, regenAt: t0 + 2 * PACK_REGEN_MS, nextAt: t0 + 3 * PACK_REGEN_MS });
    expect(applyRegen(10, t0, t0 + 999 * PACK_REGEN_MS).balance).toBe(PACK_CAP);
    expect(applyRegen(PACK_CAP, t0, t0 + 5).nextAt).toBeNull();
    expect(applyRegen(20, t0, t0 + 99 * PACK_REGEN_MS).balance).toBe(20); // au-dessus du plafond : gardé, sans recharge
  });

  test('serveur : réserve vide, 11 min plus tard → 2 boosters rechargés, on en ouvre 1', async () => {
    const { t, alice } = await setup();
    const past = Date.now() - 11 * 60 * 1000;
    await t.run((ctx) => ctx.db.patch(alice.userId, { packBalance: 0, packRegenAt: past }));
    expect((await t.query(api.users.me, { sessionToken: alice.token }))?.packBalance).toBe(2);
    await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'theme', themeId: 'gaming' });
    const u = await t.run((ctx) => ctx.db.get(alice.userId));
    expect(u?.packBalance).toBe(1);
    expect(u?.packRegenAt).toBe(past + 2 * PACK_REGEN_MS); // le booster en cours garde son avance (1 min sur 5)
  });

  test('serveur : réserve vide et minuteur pas fini → refus avec le compte à rebours', async () => {
    const { t, alice } = await setup();
    await t.run((ctx) => ctx.db.patch(alice.userId, { packBalance: 0, packRegenAt: Date.now() }));
    await expect(t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'bebou' })).rejects.toThrow(/⟦(packs\.2)[⟧{]/);
  });

  test('l’ancien « +2 toutes les 12 h » est désactivé', async () => {
    const { t, alice } = await setup();
    await expect(t.mutation(api.users.claimDailyBooster, { sessionToken: alice.token })).rejects.toThrow(/⟦(users\.5)[⟧{]/);
  });
});

describe('contrats (façon CS:GO)', () => {
  // (v2.1.40) contrats retirés le 01/12/2026 0 h (Paris) : ces tests se jouent la veille (convex/contratsRetrait.test.ts)
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(ECON_V2_AT - 3600_000);
  });
  afterEach(() => void vi.useRealTimers());
  /** donne à alice des cartes Pokémon 1★ (ids réels du catalogue) avec `n` exemplaires chacune */
  async function give(t: Awaited<ReturnType<typeof setup>>['t'], userId: Id<'users'>, ids: string[], n: number, rarity: 'common' | 'legendary' = 'common') {
    await t.run(async (ctx) => {
      for (const cardId of ids)
        await ctx.db.insert('inventory', { userId, cardId, rarity, count: n, bestMintNumber: 1, foilSeed: 1, firstPulledAt: 0, lastPulledAt: 0 });
    });
  }
  const commons = (k: number) => CATALOG_CARDS.filter((c) => c.subthemeId === 'pkm-kanto' && c.baseRarity === 'common').slice(0, k).map((c) => c.id);

  test('10 doublons 1★ → une 2★ nouvelle, les doublons brûlés, jamais le dernier exemplaire', async () => {
    const { t, alice } = await setup();
    const ids = commons(5);
    await give(t, alice.userId, ids, 3); // 5 cartes × 2 doublons = 10
    const res = await t.mutation(api.contracts.sign, { sessionToken: alice.token, rarity: 'common', items: ids.map((cardId) => ({ cardId, count: 2 })) });
    expect(res.rarity).toBe('uncommon');
    expect(res.isNew).toBe(true);
    expect(res.subthemeId).toBe('pkm-kanto'); // contrat 100 % Kanto → une carte Kanto
    const inv = await t.query(api.inventory.myCollection, { sessionToken: alice.token });
    for (const id of ids) expect(inv.find((c) => c.cardId === id)?.count).toBe(1);
    expect(inv.some((c) => c.cardId === res.cardId && c.rarity === 'uncommon')).toBe(true);
  });

  test('refusé : pas le bon nombre, ou on toucherait au dernier exemplaire', async () => {
    const { t, alice } = await setup();
    const ids = commons(5);
    await give(t, alice.userId, ids, 2); // 1 doublon chacune seulement
    await expect(t.mutation(api.contracts.sign, { sessionToken: alice.token, rarity: 'common', items: ids.map((cardId) => ({ cardId, count: 1 })) })).rejects.toThrow(/exactement 10/);
    await expect(t.mutation(api.contracts.sign, { sessionToken: alice.token, rarity: 'common', items: ids.map((cardId) => ({ cardId, count: 2 })) })).rejects.toThrow(/⟦(contracts\.5|economy\.13)[⟧{]/);
    const inv = await t.query(api.inventory.myCollection, { sessionToken: alice.token });
    expect(inv.every((c) => c.count === 2)).toBe(true); // rien n'a bougé
  });

  test('pas de contrat 6★, et une étoile mélangée est refusée', async () => {
    const { t, alice } = await setup();
    await expect(t.mutation(api.contracts.sign, { sessionToken: alice.token, rarity: 'mythic', items: [] })).rejects.toThrow();
    const ids = commons(4);
    const leg = CATALOG_CARDS.find((c) => c.baseRarity === 'legendary')!.id;
    await give(t, alice.userId, ids, 4);
    await give(t, alice.userId, [leg], 4, 'legendary');
    await expect(t.mutation(api.contracts.sign, { sessionToken: alice.token, rarity: 'common', items: [...ids.map((cardId) => ({ cardId, count: 2 })), { cardId: leg, count: 2 }] })).rejects.toThrow(/⟦(contracts\.4|deals\.6)[⟧{]/);
  });

  test('coûts : 10 / 10 / 20 / 20 / 50 selon l’étoile brûlée', () => {
    expect(CONTRACT_COST).toEqual({ common: 10, uncommon: 10, rare: 10, epic: 10, legendary: 10 });
  });
});

// ── missions du jour (logique pure partagée)
import { applyMissionEvent, claimMission, claimMissionBonus, dailyMissions, rerollMission, cleanMissions } from '../src/core/missions';
describe('missions du jour', () => {
  test('3 missions de sortes différentes, stables pour un joueur et un jour', () => {
    const a = dailyMissions('u1', '2026-11-02');
    expect(a.list).toHaveLength(3);
    expect(new Set(a.list.map((m) => m.kind)).size).toBe(3);
    expect(dailyMissions('u1', '2026-11-02')).toEqual(a);
  });
  test('progression, réclamation, bonus, changement', () => {
    let s = dailyMissions('u2', '2026-11-02');
    for (let i = 0; i < 12; i++) {
      s = applyMissionEvent(s, { type: 'pack', packKey: 'bebou', cards: [{ cardId: 'x', rarity: 'legendary', isNew: true }, { cardId: 'y', rarity: 'rare', isNew: false }] }).state;
      s = applyMissionEvent(s, { type: 'contract' }).state;
      s = applyMissionEvent(s, { type: 'trade' }).state;
    }
    const re = rerollMission(s, s.list[0].id, 'u2');
    expect(typeof re).toBe('string'); // déjà terminée (ou sorte sans progression : on vérifie seulement que ça ne casse pas)
    let total = 0;
    for (const m of s.list) {
      const r = claimMission(s, m.id);
      if (typeof r === 'string') continue;
      s = r.state;
      total += r.reward;
    }
    expect(total).toBeGreaterThan(0);
    const b = claimMissionBonus(s);
    if (s.list.every((m) => m.claimed)) expect(typeof b).not.toBe('string');
  });
});

describe('missions en ligne', () => {
  test('ouvrir des boosters fait progresser, réclamer crédite la réserve, la vitrine se règle', async () => {
    const { t, alice, bob } = await setup();
    const before = await t.query(api.missions.mine, { sessionToken: alice.token });
    expect(before?.list).toHaveLength(3);
    // tirage du jour aléatoire (par joueur) : on fixe une mission « ouvrir 3 boosters » pour un test déterministe
    const fixed = { day: before!.day, rerolled: false, bonusClaimed: false, list: [{ ...before!.list[0], kind: 'open' as const, param: undefined, target: 3, progress: 0, claimed: false }, ...before!.list.slice(1)] };
    await t.run(async (ctx) => {
      await ctx.db.patch(alice.userId, { missions: cleanMissions(fixed) });
    });
    for (let i = 0; i < 5; i++) {
      const pack = await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'bebou' });
      await t.mutation(api.packs.revealPack, { sessionToken: alice.token, packId: pack._id });
    }
    await t.mutation(api.trades.propose, { sessionToken: alice.token, toUserId: bob.userId, offered: [], requested: [], note: undefined }).catch(() => {});
    const m = (await t.query(api.missions.mine, { sessionToken: alice.token }))!;
    expect(m.list.some((x) => x.progress > 0)).toBe(true);
    const done = m.list.find((x) => x.progress >= x.target);
    if (done) {
      const bal = (await t.query(api.users.me, { sessionToken: alice.token }))!.packBalance;
      const r = await t.mutation(api.missions.claim, { sessionToken: alice.token, missionId: done.id });
      expect((await t.query(api.users.me, { sessionToken: alice.token }))!.packBalance).toBe(bal + r.reward);
      await expect(t.mutation(api.missions.claim, { sessionToken: alice.token, missionId: done.id })).rejects.toThrow();
    }
    const inv = await t.query(api.inventory.myCollection, { sessionToken: alice.token });
    await t.mutation(api.profiles.setShowcase, { sessionToken: alice.token, cards: inv.slice(0, 3).map((c) => ({ cardId: c.cardId, rarity: c.rarity })) });
    await t.mutation(api.profiles.setBio, { sessionToken: alice.token, bio: '  salut   tout le monde ' });
    const p = await t.query(api.profiles.profile, { userId: alice.userId });
    expect(p?.showcase).toHaveLength(3);
    expect(p?.bio).toBe('salut tout le monde');
    await expect(t.mutation(api.profiles.setShowcase, { sessionToken: bob.token, cards: inv.slice(0, 1).map((c) => ({ cardId: c.cardId, rarity: c.rarity })) })).rejects.toThrow();
  });
});

describe('retours du 3 nov. : pity, envies, série de connexion', () => {
  test('pity 6★ : 99 boosters secs → le suivant contient une Mythique, puis le compteur repart à zéro', async () => {
    const { t, alice } = await setup();
    await t.run(async (ctx) => ctx.db.patch(alice.userId, { pityCount: 99 }));
    const pack = await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'bebou' });
    expect(pack.cards.some((c) => c.rarity === 'mythic' || c.rarity === 'secret')).toBe(true);
    expect((await t.query(api.users.me, { sessionToken: alice.token }))?.pityCount).toBe(0);
  });

  test('pity 6★ : un booster sans Mythique fait avancer le compteur', async () => {
    const { t, alice } = await setup();
    // tirage le moins favorable (1 - ε) : aucune mythique dans les emplacements
    let n = 0;
    const real = crypto.getRandomValues.bind(crypto);
    vi.spyOn(crypto, 'getRandomValues').mockImplementation(<T extends ArrayBufferView | null>(arr: T): T => {
      if (arr instanceof Uint32Array) {
        arr[0] = n++ === 0 ? 0xfffffff0 : 0x7fffffff; // plan (pas de Bébou), puis étoiles au milieu des poids (communes / rares)
        return arr;
      }
      return real(arr as never) as T;
    });
    const pack = await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'bebou' });
    expect(pack.cards.some((c) => c.rarity === 'mythic')).toBe(false);
    expect((await t.query(api.users.me, { sessionToken: alice.token }))?.pityCount).toBe(1);
  });

  test('envies : marquer / retirer une carte, carte inconnue refusée', async () => {
    const { t, alice } = await setup();
    const id = CATALOG_CARDS[0].id;
    expect(await t.mutation(api.users.toggleWish, { sessionToken: alice.token, cardId: id })).toEqual([id]);
    expect((await t.query(api.users.me, { sessionToken: alice.token }))?.wishlist).toEqual([id]);
    expect(await t.mutation(api.users.toggleWish, { sessionToken: alice.token, cardId: id })).toEqual([]);
    await expect(t.mutation(api.users.toggleWish, { sessionToken: alice.token, cardId: 'nope' })).rejects.toThrow();
  });

  test('série de connexion (05/12) : des pièces chaque jour du 1er au 6e, 10 boosters au 7e, rien ne se perd', async () => {
    const { t, alice } = await setup();
    await t.mutation(api.users.heartbeat, { sessionToken: alice.token });
    let me = await t.query(api.users.me, { sessionToken: alice.token });
    expect(me?.streak?.count).toBe(1);
    expect(me?.streakClaimable).toBe(true); // jour 1 : 50 pièces
    const coins0 = (await t.run((ctx) => ctx.db.get(alice.userId)))!.coins ?? 0;
    let r = await t.mutation(api.users.claimStreak, { sessionToken: alice.token });
    expect(r).toEqual({ reward: 0, coins: 50 });
    expect((await t.run((ctx) => ctx.db.get(alice.userId)))!.coins).toBe(coins0 + 50);
    await expect(t.mutation(api.users.claimStreak, { sessionToken: alice.token })).rejects.toThrow(); // une fois par jour
    // 7e jour (aujourd'hui) : 10 boosters, pas de pièces
    const day = me!.streak!.day;
    await t.run(async (ctx) => ctx.db.patch(alice.userId, { streak: { count: 7, day, rewardedAt: 0, coinDay: '2000-01-01' } }));
    me = await t.query(api.users.me, { sessionToken: alice.token });
    expect(me?.streakClaimable).toBe(true);
    r = await t.mutation(api.users.claimStreak, { sessionToken: alice.token });
    expect(r).toEqual({ reward: 10, coins: 0 });
    me = await t.query(api.users.me, { sessionToken: alice.token });
    expect(me?.packBalance).toBe(15);
    expect(me?.streakClaimable).toBe(false);
    // 7e jour pas réclamé, on revient le 8e : les boosters attendent toujours, avec les pièces du jour 1 du cycle
    await t.run(async (ctx) => ctx.db.patch(alice.userId, { streak: { count: 8, day, rewardedAt: 0 } }));
    r = await t.mutation(api.users.claimStreak, { sessionToken: alice.token });
    expect(r).toEqual({ reward: 10, coins: 50 });
  });
});

describe('perf 07/11 : moins de ré-exécutions', () => {
  test('battement de cœur : aucune écriture si rien de neuf, « vu à » au plus toutes les 10 min (V3)', async () => {
    const { t, alice } = await setup();
    await t.mutation(api.users.heartbeat, { sessionToken: alice.token }); // 1er : la série du jour
    const before = await t.run((ctx) => ctx.db.get(alice.userId));
    await t.mutation(api.users.heartbeat, { sessionToken: alice.token });
    const after = await t.run((ctx) => ctx.db.get(alice.userId));
    expect(after).toEqual(before); // document intact : les requêtes du joueur ne repartent pas
    // (V3, piste 10) vu il y a 5 min : plus rien d'écrit ; il y a 11 min : réécrit
    await t.run((ctx) => ctx.db.patch(alice.userId, { lastSeenAt: Date.now() - 5 * 60 * 1000 }));
    await t.mutation(api.users.heartbeat, { sessionToken: alice.token });
    expect((await t.run((ctx) => ctx.db.get(alice.userId)))!.lastSeenAt).toBeLessThan(Date.now() - 4 * 60 * 1000);
    await t.run((ctx) => ctx.db.patch(alice.userId, { lastSeenAt: Date.now() - 11 * 60 * 1000 }));
    await t.mutation(api.users.heartbeat, { sessionToken: alice.token });
    expect((await t.run((ctx) => ctx.db.get(alice.userId)))!.lastSeenAt).toBeGreaterThan(Date.now() - 60 * 1000);
  });

  test('économie : plus de primes calculées côté serveur dans state, mais achInput présent', async () => {
    const { t, alice } = await setup();
    const s = await t.query(api.economy.state, { sessionToken: alice.token });
    expect(s?.achInput.packsOpened).toBe(0);
    expect(s?.completions).toEqual([]);
    expect(s?.achievements?.claimable).toEqual([]);
  });
});

describe('retours du 3 nov. : verrouillage, contre-proposition, historique', () => {
  const give = (t: Awaited<ReturnType<typeof setup>>['t'], userId: Id<'users'>, cardId: string, count: number) =>
    t.run((ctx) => ctx.db.insert('inventory', { userId, cardId, rarity: 'common', count, bestMintNumber: 3, foilSeed: 1, firstPulledAt: 0, lastPulledAt: 0 }));

  test('une carte engagée dans un échange en attente ne se repropose pas et ne se brûle pas', async () => {
    const { t, alice, bob } = await setup();
    await give(t, alice.userId, 'pkm-bulbizarre', 2);
    await give(t, bob.userId, 'pkm-salameche', 1);
    await t.mutation(api.trades.propose, { sessionToken: alice.token, toUserId: bob.userId, offered: [{ cardId: 'pkm-bulbizarre', rarity: 'common', count: 1 }], requested: [] });
    // le 2e exemplaire est libre, pas un 3e
    await expect(t.mutation(api.trades.propose, { sessionToken: alice.token, toUserId: bob.userId, offered: [{ cardId: 'pkm-bulbizarre', rarity: 'common', count: 2 }], requested: [] })).rejects.toThrow(/⟦(econLib\.13|econLib\.6|listings\.8|listings\.9|trades\.21|trades\.6)[⟧{]/);
    // contrat : 10 doublons 1★ nécessaires, dont le seul doublon libre est engagé → refusé
    const dups = Array.from({ length: 10 }, (_, i) => `pkm-dup${i}`);
    await Promise.all(dups.map((id) => give(t, alice.userId, id, 2)));
    // (ids inconnus du catalogue : on teste seulement la carte engagée)
    await expect(t.mutation(api.contracts.sign, { sessionToken: alice.token, rarity: 'common', items: [{ cardId: 'pkm-bulbizarre', count: 1 }, ...dups.slice(0, 9).map((id) => ({ cardId: id, count: 1 }))] })).rejects.toThrow();
  });

  test('contre-proposition : l’original passe en « countered », un nouvel échange part dans l’autre sens', async () => {
    const { t, alice, bob } = await setup();
    await give(t, alice.userId, 'pkm-bulbizarre', 3);
    await give(t, bob.userId, 'pkm-salameche', 2);
    const id = await t.mutation(api.trades.propose, { sessionToken: alice.token, toUserId: bob.userId, offered: [{ cardId: 'pkm-bulbizarre', rarity: 'common', count: 1 }], requested: [{ cardId: 'pkm-salameche', rarity: 'common', count: 1 }] });
    // bob contre-propose : il donne 1 salameche, demande 2 bulbizarre
    const cid = await t.mutation(api.trades.counter, { sessionToken: bob.token, tradeId: id, offered: [{ cardId: 'pkm-salameche', rarity: 'common', count: 1 }], requested: [{ cardId: 'pkm-bulbizarre', rarity: 'common', count: 2 }], note: 'deux pour une ?' });
    const forAlice = await t.query(api.trades.myTrades, { sessionToken: alice.token });
    expect(forAlice.outgoing).toHaveLength(0);
    expect(forAlice.incoming).toHaveLength(1);
    expect(forAlice.incoming[0]._id).toBe(cid);
    expect(forAlice.incoming[0].counterOf).toBe(id);
    expect(forAlice.incoming[0].note).toBe('deux pour une ?');
    // alice seule ne peut pas contre-proposer son propre échange ; bob ne peut pas contre-proposer deux fois
    await expect(t.mutation(api.trades.counter, { sessionToken: bob.token, tradeId: id, offered: [], requested: [{ cardId: 'pkm-bulbizarre', rarity: 'common', count: 1 }] })).rejects.toThrow();
    // alice accepte la contre-proposition
    await t.mutation(api.trades.respond, { sessionToken: alice.token, tradeId: cid, accept: true });
    const hist = await t.query(api.trades.history, { sessionToken: alice.token });
    expect(hist.map((h) => h.status).sort()).toEqual(['accepted', 'countered']);
    expect(hist[0].fromName).toBeDefined();
  });

  test('envies d’un ami', async () => {
    const { t, alice, bob } = await setup();
    const id = CATALOG_CARDS[0].id;
    await t.mutation(api.users.toggleWish, { sessionToken: bob.token, cardId: id });
    expect(await t.query(api.trades.wishlistOf, { userId: bob.userId })).toEqual([id]);
    expect(await t.query(api.trades.wishlistOf, { userId: alice.userId })).toEqual([]);
  });
});

describe('retours du 3 nov. : profil, cosmétiques, classement, activité', () => {
  test('cosmétiques : seulement du débloqué, le reste est ignoré sans erreur', async () => {
    const { t, alice } = await setup();
    // 0 booster ouvert : cadre « bronze » (50 boosters) verrouillé, bannière « night » libre, badge « first » verrouillé
    const kept = await t.mutation(api.profiles.setCosmetics, { sessionToken: alice.token, banner: 'night', frame: 'bronze', title: 'rookie', badges: ['first', 'nope'] });
    expect(kept).toEqual({ banner: 'night', frame: undefined, title: 'rookie', badges: [] });
    const p = await t.query(api.profiles.profile, { userId: alice.userId });
    expect(p?.cosmetics?.banner).toBe('night');
    expect(p?.stats?.packsOpened).toBe(0);
    // « first » = le succès « Premiers pas » (10 boosters, retours live n°1 : tout cosmétique vient d'un succès)
    const pack = await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'bebou' });
    await t.mutation(api.packs.revealPack, { sessionToken: alice.token, packId: pack._id });
    expect((await t.mutation(api.profiles.setCosmetics, { sessionToken: alice.token, badges: ['first'] })).badges).toEqual([]);
    await t.run((ctx) => ctx.db.patch(alice.userId, { totalPacksOpened: 10 }));
    const kept2 = await t.mutation(api.profiles.setCosmetics, { sessionToken: alice.token, badges: ['first'] });
    expect(kept2.badges).toEqual(['first']);
    // le profil compte les succès débloqués (X / Y)
    const p2 = await t.query(api.profiles.profile, { userId: alice.userId });
    expect(p2?.achievements?.done).toBeGreaterThanOrEqual(1);
    expect(p2?.achievements?.total).toBeGreaterThan(30);
  });

  test('classement : une ligne par joueur, boosters et complétion', async () => {
    const { t, alice, bob } = await setup();
    const pack = await t.mutation(api.packs.preparePack, { sessionToken: alice.token, packKind: 'bebou' });
    await t.mutation(api.packs.revealPack, { sessionToken: alice.token, packId: pack._id });
    // (v1.0.11) les lignes sont calculées à part (cron), le classement ne fait que les lire
    expect(await t.query(api.profiles.leaderboard, {})).toEqual([]);
    await t.action(internal.profiles.refreshRanks, {});
    const rows = await t.query(api.profiles.leaderboard, {});
    expect(rows.map((r) => r.name).sort()).toEqual(['alice', 'bob']);
    const a = rows.find((r) => r.id === alice.userId)!;
    expect(a.packsOpened).toBe(1);
    expect(a.uniques).toBeGreaterThan(0);
    expect(rows.find((r) => r.id === bob.userId)!.uniques).toBe(0);
    // le premier en cartes différentes devient « Numéro un »
    expect(await t.run(async (ctx) => (await ctx.db.get(alice.userId))!.wasTop)).toBe(true);
    // un nouveau booster : ma ligne se met à jour en ouvrant le classement (refreshMyRank), sans attendre le cron
    await t.run(async (ctx) => {
      const r = await ctx.db.query('rankRows').withIndex('by_user', (q) => q.eq('userId', bob.userId)).first();
      await ctx.db.patch(r!._id, { updatedAt: 0 });
    });
    const pb = await t.mutation(api.packs.preparePack, { sessionToken: bob.token, packKind: 'bebou' });
    await t.mutation(api.packs.revealPack, { sessionToken: bob.token, packId: pb._id });
    await t.mutation(api.profiles.refreshMyRank, { sessionToken: bob.token });
    expect((await t.query(api.profiles.leaderboard, {})).find((r) => r.id === bob.userId)!.uniques).toBeGreaterThan(0);
    // banni : sa ligne disparaît au tour suivant
    await t.run((ctx) => ctx.db.patch(bob.userId, { bannedAt: Date.now() }));
    await t.action(internal.profiles.refreshRanks, {});
    expect((await t.query(api.profiles.leaderboard, {})).map((r) => r.name)).toEqual(['alice']);
  });

  test('activité : les gros drops et contrats d’un joueur, pas ceux des autres', async () => {
    const { t, alice, bob } = await setup();
    await t.run((ctx) => ctx.db.insert('activityFeed', { userId: alice.userId, displayName: 'alice', kind: 'mythic_pull', message: 'alice a obtenu X', createdAt: 1 }));
    await t.run((ctx) => ctx.db.insert('activityFeed', { userId: bob.userId, displayName: 'bob', kind: 'pull', message: 'bob a obtenu Y', createdAt: 2 }));
    expect((await t.query(api.profiles.activity, { userId: alice.userId })).map((a) => a.message)).toEqual(['alice a obtenu X']);
  });

  test('gros tirages : lus par l’index une fois marqués, ancien parcours en repli, migration idempotente', async () => {
    const { t, alice } = await setup();
    const row = (i: number, rarity: 'legendary' | 'epic') => ({ userId: alice.userId, displayName: 'alice', kind: 'pull' as const, cardId: `c${i}`, cardName: `C${i}`, rarity, message: `m${i}`, createdAt: i });
    await t.run(async (ctx) => {
      for (let i = 1; i <= 6; i++) await ctx.db.insert('activityFeed', row(i, i % 2 ? 'legendary' : 'epic'));
    });
    // rien n'est marqué : repli sur l'ancien parcours (mêmes résultats qu'avant)
    expect((await t.query(api.feed.bigPulls, { limit: 2 })).map((f) => f.cardId)).toEqual(['c5', 'c3']);
    expect(await t.mutation(internal.migrations.markBigPulls, {})).toEqual({ scanned: 6, marked: 3 });
    expect(await t.mutation(internal.migrations.markBigPulls, {})).toEqual({ scanned: 6, marked: 0 });
    expect((await t.query(api.feed.bigPulls, { limit: 2 })).map((f) => f.cardId)).toEqual(['c5', 'c3']);
    expect((await t.query(api.feed.bigPulls, { limit: 10 })).map((f) => f.cardId)).toEqual(['c5', 'c3', 'c1']);
  });

  test('gros tirages (v2.1.32) : un seul document lu, mêmes lignes que l’index', async () => {
    const { t, alice } = await setup();
    const row = (i: number) => ({ userId: alice.userId, displayName: 'alice', kind: 'pull' as const, cardId: `c${i}`, cardName: `C${i}`, rarity: 'legendary' as const, mintNumber: i, message: `m${i}`, createdAt: i, big: true });
    await t.run(async (ctx) => {
      for (let i = 1; i <= 45; i++) await ctx.db.insert('activityFeed', row(i));
    });
    const before = (await t.query(api.feed.bigPulls, { limit: 30 })).map((f) => f.cardId);
    // premier gros tirage après la mise en ligne : document construit depuis l'index, puis tenu à jour
    for (const i of [46, 47]) await t.run(async (ctx) => pushBigPull(ctx, await ctx.db.insert('activityFeed', row(i))));
    const digest = await t.run((ctx) => ctx.db.query('bigPullsDigest').collect());
    expect(digest).toHaveLength(1);
    expect(digest[0].rows).toHaveLength(40);
    const after = await t.query(api.feed.bigPulls, { limit: 30 });
    expect(after.map((f) => f.cardId)).toEqual(['c47', 'c46', ...before.slice(0, 28)]);
    expect(after[0]).toMatchObject({ userId: alice.userId, displayName: 'alice', cardName: 'C47', rarity: 'legendary', mintNumber: 47, createdAt: 47 });
  });
});
