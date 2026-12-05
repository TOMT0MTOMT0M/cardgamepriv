import { expect, test } from 'vitest';
import { STREAK_DAILY, claimStreak, streakCoinsDue, streakPacksDue, touchStreak, type StreakState } from '../src/core/streak';

// (05/12, Hugo) série de connexion : un cadeau chaque jour, les boosters du 7e jour ne se perdent plus
const at = (d: string) => Date.parse(`${d}T12:00:00+01:00`);

test('jours 1 à 6 : les pièces du jour, une fois ; jour 7 : 10 boosters', () => {
  let s: StreakState | undefined;
  const days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07'];
  days.forEach((d, i) => {
    s = touchStreak(s, at(d)) ?? s;
    const r = claimStreak(s);
    if (typeof r === 'string') throw new Error(r);
    expect(r.coins).toBe(i < 6 ? STREAK_DAILY[i] : 0);
    expect(r.packs).toBe(i === 6 ? 10 : 0);
    s = r.state;
    expect(typeof claimStreak(s)).toBe('string'); // rien de plus le même jour
  });
});

test('boosters du 7e jour non réclamés : toujours là le 8e, et gardés si la série casse', () => {
  let s: StreakState = { count: 7, day: '2026-12-07', rewardedAt: 0 };
  s = touchStreak(s, at('2026-12-08'))!;
  expect(streakPacksDue(s)).toBe(10);
  expect(streakCoinsDue(s)).toBe(STREAK_DAILY[0]);
  const cassee = touchStreak(s, at('2026-12-11'))!;
  expect(cassee.count).toBe(1);
  expect(streakPacksDue(cassee)).toBe(10);
  const r = claimStreak(cassee);
  if (typeof r === 'string') throw new Error(r);
  expect(r.packs).toBe(10);
  expect(streakPacksDue(r.state)).toBe(0);
});

test('longue série jamais réclamée : un seul cycle dû (pas de rattrapage)', () => {
  expect(streakPacksDue({ count: 30, day: '2026-12-05', rewardedAt: 0 })).toBe(10);
});
