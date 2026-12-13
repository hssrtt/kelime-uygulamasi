import { describe, expect, it } from 'vitest';
import { defaultProfile } from '../db/schema';
import type { UserData } from '../db/repository';
import { emptyStreak } from '../domain/streak';
import { applyStudyAnswer, getLog, resumableSession } from './logic';

const NOW = new Date(2026, 6, 1, 9).getTime();
const base = (): UserData => ({
  profile: defaultProfile(), streak: emptyStreak(), cards: {}, log: {}, unknown: {}, tests: [], weekly: [], session: null,
});

describe('applyStudyAnswer', () => {
  it('yeni kelimenin doğru cevabı: kart oluşur, günlük sayaçlar artar, bilinmeyenlere girmez', () => {
    const { data, write } = applyStudyAnswer(base(), { wordId: 'w', outcome: 'correct', now: NOW, session: null });
    expect(data.cards.w).toMatchObject({ reps: 1, ok: 1 });
    expect(getLog(data, NOW)).toMatchObject({ answers: 1, correct: 1, newStarted: 1 });
    expect(data.unknown).toEqual({});
    expect(write.unknown).toEqual({ kind: 'none' });
  });

  it('yanlış cevap: bilinmeyen kelimelere girer, kart hemen vadeye düşer', () => {
    const { data } = applyStudyAnswer(base(), { wordId: 'w', outcome: 'wrong', now: NOW, session: null });
    expect(data.unknown.w).toMatchObject({ wrongCount: 1 });
    expect(data.cards.w?.due).toBe(NOW);
  });

  it('aynı kelimenin ikinci cevabı yeni kelime sayılmaz', () => {
    let d = applyStudyAnswer(base(), { wordId: 'w', outcome: 'wrong', now: NOW, session: null }).data;
    d = applyStudyAnswer(d, { wordId: 'w', outcome: 'almost', now: NOW + 60_000, session: null }).data;
    expect(getLog(d, NOW)).toMatchObject({ answers: 2, correct: 1, newStarted: 1 });
  });

  it('girdi verisini değiştirmez', () => {
    const b = base();
    applyStudyAnswer(b, { wordId: 'w', outcome: 'wrong', now: NOW, session: null });
    expect(b).toEqual(base());
  });
});

describe('resumableSession', () => {
  const s = { kind: 'daily' as const, queue: ['a'], total: 1, done: 0, answered: 0, correct: 0, startedAt: NOW, day: '2026-07-01', wrongIds: [] };
  it('yalnızca bugüne ait ve bitmemiş oturum', () => {
    expect(resumableSession({ ...base(), session: s }, NOW)).toEqual(s);
    expect(resumableSession({ ...base(), session: { ...s, day: '2026-06-30' } }, NOW)).toBeNull();
    expect(resumableSession({ ...base(), session: { ...s, queue: [] } }, NOW)).toBeNull();
  });
});
