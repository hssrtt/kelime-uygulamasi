import { describe, expect, it } from 'vitest';
import { advanceSession, createSession, currentWordId, isFinished } from './session';
import { bumpStreak, currentStreak, emptyStreak } from './streak';
import { addDays } from './time';
import { applyAnswerToUnknown, CORRECT_STREAK_TO_LEAVE, rankUnknown, type UnknownWord } from './unknownWords';

const NOW = new Date(2026, 4, 20, 20, 0).getTime();

describe('seri', () => {
  it('art arda günlerde artar, aynı gün artmaz, ara verince 1’e döner', () => {
    let s = bumpStreak(emptyStreak(), NOW);
    expect(s.count).toBe(1);
    s = bumpStreak(s, NOW + 1000);
    expect(s.count).toBe(1);
    s = bumpStreak(s, addDays(NOW, 1));
    expect(s.count).toBe(2);
    s = bumpStreak(s, addDays(NOW, 3));
    expect(s.count).toBe(1);
  });

  it('dün çalışıldıysa seri görünür, daha eskiyse 0', () => {
    const s = bumpStreak(emptyStreak(), NOW);
    expect(currentStreak(s, addDays(NOW, 1))).toBe(1);
    expect(currentStreak(s, addDays(NOW, 2))).toBe(0);
  });
});

describe('bilinmeyen kelimeler', () => {
  it('yanlış cevapla listeye girer', () => {
    const u = applyAnswerToUnknown(undefined, 'w', false, NOW);
    expect(u).toEqual({ kind: 'put', entry: { wordId: 'w', addedAt: NOW, wrongCount: 1, correctStreak: 0, lastWrongAt: NOW } });
  });

  it('listede olmayan kelimenin doğrusu bir şey değiştirmez', () => {
    expect(applyAnswerToUnknown(undefined, 'w', true, NOW)).toEqual({ kind: 'none' });
  });

  it('art arda 5 doğruda çıkar; araya giren yanlış sayacı sıfırlar', () => {
    let e: UnknownWord | undefined = { wordId: 'w', addedAt: 0, wrongCount: 1, correctStreak: 0, lastWrongAt: 0 };
    for (let i = 1; i < CORRECT_STREAK_TO_LEAVE; i++) {
      const u = applyAnswerToUnknown(e, 'w', true, NOW);
      if (u.kind !== 'put') throw new Error('beklenmedik');
      e = u.entry;
    }
    expect(e.correctStreak).toBe(4);
    const wrong = applyAnswerToUnknown(e, 'w', false, NOW);
    expect(wrong.kind === 'put' && wrong.entry).toMatchObject({ correctStreak: 0, wrongCount: 2 });
    expect(applyAnswerToUnknown(e, 'w', true, NOW)).toEqual({ kind: 'remove', wordId: 'w' });
  });

  it('en çok yanlış yapılan önce gelir', () => {
    const mk = (wordId: string, wrongCount: number, lastWrongAt: number): UnknownWord => ({
      wordId, wrongCount, lastWrongAt, addedAt: 0, correctStreak: 0,
    });
    expect(rankUnknown([mk('a', 1, 5), mk('b', 3, 1), mk('c', 1, 9)]).map((x) => x.wordId)).toEqual(['b', 'c', 'a']);
  });
});

describe('oturum kuyruğu', () => {
  it('yanlış kelime 3 kart sonra tekrar gelir, doğru olunca çıkar', () => {
    let s = createSession(['a', 'b', 'c', 'd', 'e']);
    s = advanceSession(s, false);
    expect(s.queue).toEqual(['b', 'c', 'd', 'a', 'e']);
    expect(s).toMatchObject({ done: 0, answered: 1, correct: 0 });
    for (const id of ['b', 'c', 'd', 'a', 'e']) {
      expect(currentWordId(s)).toBe(id);
      s = advanceSession(s, true);
    }
    expect(isFinished(s)).toBe(true);
    expect(s).toMatchObject({ total: 5, done: 5, answered: 6, correct: 5 });
  });

  it('kuyruk sonundaki yanlış kelime tekrar sona eklenir', () => {
    const s = advanceSession(createSession(['a']), false);
    expect(s.queue).toEqual(['a']);
  });
});
