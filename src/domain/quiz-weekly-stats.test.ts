import { describe, expect, it } from 'vitest';
import { WORDS, getWord, wordsByLevel } from '../data/words';
import { newCard } from './fsrs';
import { buildQuiz, placementQuestions, placementResult, placementScores, scoreQuiz } from './quiz';
import { seededRng } from './random';
import { lastDays, percent, progressBy, statusCounts, sumLog } from './stats';
import { DAY_MS, dayKey } from './time';
import { isWeeklyDue, weeklyWordIds } from './weekly';

const NOW = new Date(2026, 8, 15, 12).getTime();

describe('kelime testi', () => {
  it('n benzersiz soru, her biri doğru cevabı içeren 4 seçenekle', () => {
    const q = buildQuiz(wordsByLevel('B2'), 50, WORDS, seededRng(1));
    expect(q).toHaveLength(50);
    expect(new Set(q.map((x) => x.wordId)).size).toBe(50);
    for (const x of q) {
      expect(x.options).toHaveLength(4);
      expect(x.options).toContain(x.wordId);
      expect(getWord(x.wordId)?.level).toBe('B2');
    }
  });

  it('havuz küçükse havuz kadar soru', () => {
    const small = wordsByLevel('C1').slice(0, 30);
    expect(buildQuiz(small, 100, WORDS, seededRng(2))).toHaveLength(30);
  });

  it('puanlama; "I don\'t know" yanlış sayılır', () => {
    expect(scoreQuiz([{ wordId: 'a', choice: 'a' }, { wordId: 'b', choice: null }, { wordId: 'c', choice: 'x' }])).toEqual({
      count: 3, correct: 1, score: 33,
    });
    expect(scoreQuiz([])).toEqual({ count: 0, correct: 0, score: 0 });
  });
});

describe('seviye testi', () => {
  it('her seviyeden 5 soru, kolaydan zora', () => {
    const q = placementQuestions(WORDS, seededRng(3));
    expect(q.map((x) => getWord(x.wordId)!.level)).toEqual([...Array(5).fill('B1'), ...Array(5).fill('B2'), ...Array(5).fill('C1')]);
  });

  it('geçilemeyen ilk seviyeyi önerir', () => {
    expect(placementResult({ B1: 3, B2: 5, C1: 5 })).toBe('B1');
    expect(placementResult({ B1: 5, B2: 3, C1: 0 })).toBe('B2');
    expect(placementResult({ B1: 4, B2: 4, C1: 4 })).toBe('C1');
  });

  it('seviye puanlarını sayar', () => {
    const s = placementScores(
      [{ wordId: 'work.deadline', choice: 'work.deadline' }, { wordId: 'work.deadline', choice: null }],
      (id) => getWord(id)?.level,
    );
    expect(s).toEqual({ B1: 1, B2: 0, C1: 0 });
  });
});

describe('haftalık değerlendirme', () => {
  const studied = (n: number, last = NOW) =>
    Object.fromEntries(Array.from({ length: n }, (_, i) => [`w${i}`, { ...newCard(), reps: 1, ok: 1, last }]));
  const base = { now: NOW, sixDaysAgoKey: dayKey(NOW - 6 * DAY_MS) };

  it('en az 5 kelime ve 6 günlük kullanım gerekir', () => {
    expect(isWeeklyDue({ ...base, cards: studied(5), activeDays: [dayKey(NOW - 6 * DAY_MS)], lastWeeklyAt: null })).toBe(true);
    expect(isWeeklyDue({ ...base, cards: studied(4), activeDays: [dayKey(NOW - 6 * DAY_MS)], lastWeeklyAt: null })).toBe(false);
    expect(isWeeklyDue({ ...base, cards: studied(5), activeDays: [dayKey(NOW - 5 * DAY_MS)], lastWeeklyAt: null })).toBe(false);
  });

  it('son değerlendirmeden 6 gün geçmeden tekrar istenmez', () => {
    const a = { ...base, cards: studied(9), activeDays: ['2026-01-01'] };
    expect(isWeeklyDue({ ...a, lastWeeklyAt: NOW - 3 * DAY_MS })).toBe(false);
    expect(isWeeklyDue({ ...a, lastWeeklyAt: NOW - 7 * DAY_MS })).toBe(true);
  });

  it('bu hafta çalışılanlardan en fazla 25 kelime; azsa tümünden', () => {
    expect(weeklyWordIds(studied(40), NOW, seededRng(4))).toHaveLength(25);
    const old = studied(8, NOW - 30 * DAY_MS);
    expect(weeklyWordIds(old, NOW, seededRng(5)).sort()).toEqual(Object.keys(old).sort());
  });
});

describe('istatistik', () => {
  it('son günler, toplamlar ve yüzde', () => {
    const days = lastDays(NOW, 7);
    expect(days).toHaveLength(7);
    expect(days.at(-1)).toBe(dayKey(NOW));
    const log = { [days[6]!]: { secs: 60, answers: 10, correct: 8, newStarted: 2 }, '2020-01-01': { secs: 30, answers: 2, correct: 1, newStarted: 0 } };
    expect(sumLog(log, days)).toEqual({ secs: 60, answers: 10, correct: 8 });
    expect(sumLog(log)).toEqual({ secs: 90, answers: 12, correct: 9 });
    expect(percent(9, 12)).toBe(75);
    expect(percent(1, 0)).toBe(0);
  });

  it('durum sayıları ve gruplara göre ilerleme', () => {
    const cards = { 'work.deadline': { ...newCard(), reps: 4, ok: 4, ivl: 10 } };
    const c = statusCounts(WORDS, cards);
    expect(c.learned).toBe(1);
    expect(c.new + c.learning + c.learned).toBe(WORDS.length);
    expect(progressBy(WORDS, cards, (w) => w.topic).get('work')?.learned).toBe(1);
  });
});
