import { describe, expect, it } from 'vitest';
import legacyIds from './legacy-ids.json';
import { LEVELS } from './types';
import { countWord, validateWords } from './validateWords';
import { TOPICS, WORDS, getWord } from './words';

describe('kelime verisi', () => {
  it('PRD kurallarına uyar', () => {
    expect(validateWords(WORDS, TOPICS)).toEqual([]);
  });

  it('A2 içermez, yalnızca B1–C1', () => {
    expect(new Set(WORDS.map((w) => w.level))).toEqual(new Set(LEVELS));
  });

  it('prototip kimlik eşlemesi geçerli kelimelere işaret eder', () => {
    expect(legacyIds).toHaveLength(500);
    for (const id of legacyIds) if (id !== null) expect(getWord(id)).toBeDefined();
    expect(legacyIds.filter((x) => x !== null)).toHaveLength(403);
  });
});

describe('countWord', () => {
  it('yalnızca bütün kelimeyi sayar', () => {
    expect(countWord('We need to negotiate a price.', 'negotiate')).toBe(1);
    expect(countWord('They negotiated.', 'negotiate')).toBe(0);
    expect(countWord('Book a book.', 'book')).toBe(2);
    expect(countWord('Take a well-being break.', 'well-being')).toBe(1);
  });
});

describe('validateWords', () => {
  it('hatalı kaydı yakalar', () => {
    const bad = { ...WORDS[0]!, definition: `a ${WORDS[0]!.word}`, example: 'nothing here', ipa: 'x' };
    const errs = validateWords([bad, bad], TOPICS);
    expect(errs.some((e) => e.includes('tanım'))).toBe(true);
    expect(errs.some((e) => e.includes('örnek cümlede 0'))).toBe(true);
    expect(errs.some((e) => e.includes('IPA'))).toBe(true);
    expect(errs.some((e) => e.includes('iki kez'))).toBe(true);
  });

  it('parantez içindeki virgülleri anlam saymaz', () => {
    const ok = { ...WORDS[0]!, tr: 'faturalar (su, elektrik, gaz)' };
    expect(validateWords([ok], TOPICS)).toEqual([]);
    expect(validateWords([{ ...ok, tr: 'a, b, c' }], TOPICS)).toHaveLength(1);
  });
});
