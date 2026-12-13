import { describe, expect, it } from 'vitest';
import { FSRS_WEIGHTS, newCard, nextInterval, review, wordStatus, type CardState, type Grade } from './fsrs';
import { DAY_MS, startOfDay } from './time';

const T0 = new Date(2026, 0, 5, 10, 0).getTime();
const R = 0.9;

function run(grades: [Grade, number][]): CardState {
  let c = newCard();
  for (const [g, day] of grades) c = review(c, g, T0 + day * DAY_MS, R);
  return c;
}

describe('FSRS', () => {
  it('%90 hedefte aralık kararlılığa eşittir', () => {
    expect(nextInterval(10, 0.9)).toBe(10);
    expect(nextInterval(0.2, 0.9)).toBe(1);
    expect(nextInterval(1e6, 0.9)).toBe(3650);
  });

  it('yüksek hedef oranı daha kısa aralık verir', () => {
    expect(nextInterval(20, 0.95)).toBeLessThan(nextInterval(20, 0.9));
    expect(nextInterval(20, 0.85)).toBeGreaterThan(nextInterval(20, 0.9));
  });

  it('ilk doğru cevap: başlangıç kararlılığı ve ertesi günlere planlama', () => {
    const c = review(newCard(), 3, T0, R);
    expect(c.s).toBeCloseTo(FSRS_WEIGHTS[2]);
    expect(c.ivl).toBe(3);
    expect(c.due).toBe(startOfDay(T0) + 3 * DAY_MS);
    expect(c).toMatchObject({ reps: 1, ok: 1, again: 0, lapses: 0, last: T0 });
  });

  it('yanlış cevap: kart hemen tekrar vadesine girer', () => {
    const c = review(newCard(), 1, T0, R);
    expect(c).toMatchObject({ ivl: 0, due: T0, again: 1, ok: 0 });
  });

  it('Hard, Good’dan daha kısa aralık verir', () => {
    const base = run([[3, 0]]);
    const hard = review(base, 2, T0 + 3 * DAY_MS, R);
    const good = review(base, 3, T0 + 3 * DAY_MS, R);
    expect(hard.ivl).toBeLessThan(good.ivl);
  });

  it('art arda doğrular aralığı büyütür, unutma kararlılığı düşürür', () => {
    const a = run([[3, 0], [3, 3]]);
    const b = review(a, 3, T0 + (3 + a.ivl) * DAY_MS, R);
    expect(b.ivl).toBeGreaterThan(a.ivl);
    const lapse = review(b, 1, T0 + (3 + a.ivl + b.ivl) * DAY_MS, R);
    expect(lapse.s).toBeLessThan(b.s);
    expect(lapse.lapses).toBe(1);
  });

  it('aynı gün tekrarında unutma sayılmaz', () => {
    const c = run([[1, 0], [3, 0.01]]);
    expect(c.lapses).toBe(0);
    expect(c.ok).toBe(1);
  });

  it('zorluk 1–10 arasında kalır', () => {
    let c = newCard();
    for (let i = 0; i < 30; i++) c = review(c, 1, T0 + i * DAY_MS, R);
    expect(c.d).toBeLessThanOrEqual(10);
    for (let i = 30; i < 80; i++) c = review(c, 3, T0 + i * 40 * DAY_MS, R);
    expect(c.d).toBeGreaterThanOrEqual(1);
  });

  it('girdi kartını değiştirmez', () => {
    const c = newCard();
    review(c, 3, T0, R);
    expect(c).toEqual(newCard());
  });
});

describe('wordStatus', () => {
  it('yeni / öğreniliyor / öğrenildi', () => {
    expect(wordStatus(undefined)).toBe('new');
    expect(wordStatus(newCard(T0))).toBe('new');
    expect(wordStatus({ ...newCard(), reps: 3, ok: 3, ivl: 6 })).toBe('learning');
    expect(wordStatus({ ...newCard(), reps: 3, ok: 2, ivl: 9 })).toBe('learning');
    expect(wordStatus({ ...newCard(), reps: 3, ok: 3, ivl: 7 })).toBe('learned');
  });
});
