import { afterEach, describe, expect, it } from 'vitest';
import { ALBUMS_JEUX } from '../src/core/sets/albumsJeux';
import { CATALOG_EN } from '../src/core/sets/catalog.en';
import { ALL_THEMES, LICENCES, SUBTHEMES, cardFamily, catalogEntry, licenceOf, setCatalogLang, subthemeById } from '../src/core/sets/themes';
import { cardQuery } from '../src/core/cardSearch';
import { completionSets } from '../src/core/economy';
import { eventCards } from '../src/core/events';
import { statsFrom } from '../src/core/cosmetics';
import { famCards, wantsCard } from '../src/core/wishFams';
import { UNIQUE_TITLES, uniqueTitleSet } from '../src/core/uniqueTitles';

const jv = SUBTHEMES.filter((s) => s.group?.id === 'jeux-video');

describe('gros albums « Jeux vidéo » (14/12)', () => {
  afterEach(() => setCatalogLang(null));

  it('chaque carte est dans un seul album, rien ne manque, numéros 1..N sans trou', () => {
    const ids = jv.flatMap((s) => s.cards.map((c) => c.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(ALL_THEMES.find((t) => t.id === 'gaming')!.cards.filter((c) => c.id.startsWith('jv-')).length);
    for (const s of jv) {
      expect(s.cards.map((c) => c.num).sort((a, b) => a - b), s.id).toEqual(s.cards.map((_, i) => i + 1));
      for (const c of s.cards) expect(c.subthemeId).toBe(s.id);
    }
    expect(jv.length).toBeLessThan(45);
    expect(Math.min(...jv.map((s) => s.cards.length))).toBeGreaterThanOrEqual(20);
  });

  it('la table est propre : ids et codes uniques, une licence dans un seul album, exceptions connues', () => {
    const uniq = (a: readonly string[]) => expect(new Set(a).size).toBe(a.length);
    uniq(ALBUMS_JEUX.map((a) => a.id));
    uniq(jv.map((s) => s.code));
    uniq(ALBUMS_JEUX.flatMap((a) => a.licences));
    uniq(ALBUMS_JEUX.flatMap((a) => a.cartes ?? []));
    for (const id of ALBUMS_JEUX.flatMap((a) => a.cartes ?? [])) expect(catalogEntry(id)?.licence, id).toBeTruthy();
  });

  it('la licence reste imprimée en grand, l’album en bas ; la recherche trouve les deux, en français et en anglais', () => {
    const kirby = LICENCES.find((l) => l.id === 'jv-kirby')!.cards[0];
    expect(cardFamily(kirby.id)).toEqual({ family: 'Kirby', sub: 'Héros Nintendo' });
    expect(cardQuery('kirby').test(kirby)).toBe(true);
    expect(cardQuery('heros nintendo').test(kirby)).toBe(true);
    setCatalogLang(CATALOG_EN);
    expect(cardFamily(kirby.id)).toEqual({ family: 'Kirby', sub: 'Nintendo Heroes' });
    expect(subthemeById('jv-mario')?.label).toBe('Mario & Donkey Kong');
    const mario = LICENCES.find((l) => l.id === 'jv-mario')!.cards[0];
    expect(licenceOf(mario)?.label).toBe('Mario');
  });

  it('envies, « je cherche » et événements posés sur un ancien petit album marchent toujours', () => {
    const kirby = LICENCES.find((l) => l.id === 'jv-kirby')!;
    expect(famCards('s:jv-kirby').length).toBe(kirby.cards.length);
    expect(wantsCard([], ['s:jv-kirby'], kirby.cards[0].id)).toBe(true);
    expect(wantsCard([], ['s:jv-album-nintendo'], kirby.cards[0].id)).toBe(true);
    expect(wantsCard([], ['s:jv-metroid'], kirby.cards[0].id)).toBe(false);
    expect(subthemeById('jv-kirby')?.label).toBe('Kirby');
    expect(eventCards({ subthemes: ['jv-kirby'] }).map((c) => c.id).sort()).toEqual(kirby.cards.map((c) => c.id).sort());
  });

  it('un ancien petit album fini compte toujours dans les albums complétés, et sa prime d’album est nouvelle', () => {
    const kirby = LICENCES.find((l) => l.id === 'jv-kirby')!;
    const stats = statsFrom(kirby.cards.map((c) => ({ cardId: c.id, rarity: c.rarity })) as never, {} as never);
    expect(stats.fullSubthemes).toBe(1);
    const sets = completionSets().map((s) => s.id);
    expect(sets).toContain('sub:jv-album-nintendo');
    expect(sets).not.toContain('sub:jv-kirby');
    for (const t of UNIQUE_TITLES) expect(uniqueTitleSet(t)?.cards.length, t.id).toBeGreaterThan(0);
  });
});

describe('gros albums « Pop Culture » (15/12)', () => {
  it('table propre, chaque licence dans son album, numéros 1..N, licence imprimée sur la carte', async () => {
    const { ALBUMS_POP } = await import('../src/core/sets/albumsPop');
    const uniq = (a: readonly string[]) => expect(new Set(a).size).toBe(a.length);
    uniq([...ALBUMS_JEUX, ...ALBUMS_POP].map((a) => a.id));
    uniq(ALBUMS_POP.flatMap((a) => a.licences));
    for (const a of ALBUMS_POP) {
      const st = subthemeById(a.id)!;
      expect(st, a.id).toBeTruthy();
      expect(st.themeId).toBe('pop');
      expect(st.cards.map((c) => c.num).sort((x, y) => x - y), a.id).toEqual(st.cards.map((_, i) => i + 1));
      for (const l of a.licences) expect(LICENCES.some((x) => x.id === l), l).toBe(true);
    }
    const shrek = LICENCES.find((l) => l.id === 'shrek')!.cards[0];
    expect(cardFamily(shrek.id)?.family).toBe('Shrek');
  });
});
