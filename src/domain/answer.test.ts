import { describe, expect, it } from 'vitest';
import { checkTyped, editDistance, normalizeAnswer } from './answer';
import { gradeFromOutcome } from './grading';

describe('yazım toleransı', () => {
  it('büyük/küçük harf ve boşlukları yok sayar', () => {
    expect(normalizeAnswer('  Well   Known ')).toBe('well known');
    expect(checkTyped(' DEADLINE ', 'deadline')).toBe('correct');
    expect(checkTyped('don’t', "don't")).toBe('correct');
  });

  it('1 harflik hata "neredeyse doğru"', () => {
    expect(checkTyped('dedline', 'deadline')).toBe('almost');
    expect(checkTyped('deadlines', 'deadline')).toBe('almost');
    expect(checkTyped('deadlnie', 'deadline')).toBe('wrong');
  });

  it('kısa kelimelerde (≤3 harf) tolerans yok', () => {
    expect(checkTyped('fan', 'fun')).toBe('wrong');
  });

  it('boş cevap yanlış', () => {
    expect(checkTyped('   ', 'deadline')).toBe('wrong');
  });

  it('editDistance', () => {
    expect(editDistance('kitten', 'sitten')).toBe(1);
    expect(editDistance('abc', 'abc')).toBe(0);
    expect(editDistance('abc', 'abcde')).toBe(2);
  });
});

describe('otomatik puanlama', () => {
  it('sonuç → FSRS derecesi', () => {
    expect(gradeFromOutcome('correct')).toBe(3);
    expect(gradeFromOutcome('almost')).toBe(2);
    expect(gradeFromOutcome('wrong')).toBe(1);
  });
});
