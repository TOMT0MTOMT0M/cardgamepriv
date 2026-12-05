import { describe, expect, test } from 'vitest';
import { prefsOf, PREFS_MK, PREFS_V3 } from './push';

describe('notifications « Marché » à part des échanges (05/12, Hugo)', () => {
  test('rien réglé : tout, marché compris', () => expect(prefsOf({})).toContain('market'));
  test('réglages d’avant avec Échanges : le marché suit', () => {
    expect(prefsOf({ notifPrefs: ['trade', PREFS_V3] })).toContain('market');
    expect(prefsOf({ notifPrefs: ['trade'] })).toContain('market');
  });
  test('réglages d’avant sans Échanges : pas de marché', () => expect(prefsOf({ notifPrefs: ['news', PREFS_V3] })).not.toContain('market'));
  test('réglages d’après : la liste fait foi', () => {
    expect(prefsOf({ notifPrefs: ['trade', PREFS_V3, PREFS_MK] })).toEqual(['trade']);
    expect(prefsOf({ notifPrefs: ['market', PREFS_V3, PREFS_MK] })).toEqual(['market']);
  });
});
