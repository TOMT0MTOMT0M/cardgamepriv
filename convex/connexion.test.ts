/// <reference types="vite/client" />
/** (v3.0.13, audit du 01/12) connexion : adresses de retour Discord, verrou de mot de passe sous essais simultanés. */
import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vitest';
import { internal } from './_generated/api';
import schema from './schema';
import { isAllowedReturnOrigin } from './returnOrigin';

const modules = import.meta.glob(['./**/*.ts', './**/*.js', '!./**/*.test.ts', '!./**/*.d.ts']);

describe('retour de la connexion Discord', () => {
  const ok = (u: string) => isAllowedReturnOrigin(u, 'https://mon-jeu.example');
  test('le jeu, ses aperçus, FRONTEND_URL et le développement local', () => {
    for (const u of ['https://cardgamepriv.pages.dev/jeu/', 'https://v2.cardgamepriv.pages.dev/jeu/', 'https://mon-jeu.example/jeu/', 'http://localhost:5173/', 'http://192.168.1.20:5173/jeu/']) expect(ok(u), u).toBe(true);
  });
  test('aucun autre site', () => {
    for (const u of ['https://pirate.pages.dev/', 'https://cardgamepriv.pages.dev.pirate.com/', 'https://xcardgamepriv.pages.dev/', 'https://cardgamepriv.pages.dev@pirate.com/', 'http://cardgamepriv.pages.dev/', 'http://10.evil.com/', 'javascript://localhost/%0aalert(1)', 'pas une adresse', '']) expect(ok(u), u).toBe(false);
  });
});

test('verrou : un bon mot de passe arrivé pendant le verrou est refusé (essais simultanés)', async () => {
  const t = convexTest(schema, modules);
  await t.mutation(internal.accounts.createPw, { loginKey: 'sam', displayName: 'Sam', pwHash: 's1$a$b' });
  const f = (await t.query(internal.accounts.findPw, { loginKey: 'sam' }))!;
  for (let i = 0; i < 8; i++) await t.mutation(internal.accounts.pwAttempt, { userId: f.userId, ok: false });
  const until = (await t.query(internal.accounts.findPw, { loginKey: 'sam' }))!.lockedUntil;
  expect(await t.mutation(internal.accounts.pwAttempt, { userId: f.userId, ok: true })).toEqual({ token: null, locked: true });
  // un essai raté pendant le verrou ne le prolonge pas
  await t.mutation(internal.accounts.pwAttempt, { userId: f.userId, ok: false });
  expect((await t.query(internal.accounts.findPw, { loginKey: 'sam' }))!.lockedUntil).toBe(until);
  await t.run((ctx) => ctx.db.patch(f.userId, { pwLockUntil: Date.now() - 1 }));
  expect((await t.mutation(internal.accounts.pwAttempt, { userId: f.userId, ok: true })).token).toMatch(/^[0-9a-f]{64}$/);
});
