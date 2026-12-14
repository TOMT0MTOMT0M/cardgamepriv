/** (14/12) fête d'album fini : jamais pour les albums déjà finis avant l'ouverture du jeu */
import { expect, test } from 'vitest';
import { ALBUMS_AT_ONCE, createAlbumWatch } from '../src/core/albumWatch';

const many = (n: number) => new Set(Array.from({ length: n }, (_, i) => `a${i}`));

test('le joueur arrive avant sa collection : aucun album déjà fini n’est fêté', () => {
  const w = createAlbumWatch();
  expect(w.next('u', 0, new Set())).toEqual([]);
  expect(w.next('u', 900, many(3))).toEqual([]);
  expect(w.next('u', 901, new Set([...many(3), 'dofus']))).toEqual(['dofus']);
  expect(w.next('u', 902, new Set([...many(3), 'dofus']))).toEqual([]);
});

test('collection vidée puis revenue (reconnexion), autre joueur, resynchronisation : rien', () => {
  const w = createAlbumWatch();
  w.next('u', 900, many(3));
  expect(w.next('u', 0, new Set())).toEqual([]);
  expect(w.next('u', 900, many(3))).toEqual([]);
  expect(w.next('v', 900, many(5))).toEqual([]);
  expect(w.next('v', 2000, many(5 + ALBUMS_AT_ONCE + 1))).toEqual([]);
});

test('plusieurs albums finis d’un coup : tous rendus, une seule fois', () => {
  const w = createAlbumWatch();
  w.next('u', 10, many(1));
  expect(w.next('u', 20, many(3))).toEqual(['a1', 'a2']);
  expect(w.next('u', 21, many(3))).toEqual([]);
});
