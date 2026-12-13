import { describe, expect, it } from 'vitest';
import { WORDS, getWord } from '../data/words';
import { newCard } from './fsrs';
import { buildOptions, pickDistractors, pickExercise, splitExample } from './exercises';
import { seededRng } from './random';

const card = (ok: number) => ({ ...newCard(), reps: ok + 1, ok });

describe('pickExercise', () => {
  it('yeni kelime çoktan seçmeliyle başlar', () => {
    expect(pickExercise(undefined, true)).toBe('mc');
    expect(pickExercise(newCard(0), true)).toBe('mc');
  });

  it('bilgi arttıkça zorlaşır', () => {
    const rng = seededRng(1);
    const seen = (ok: number, listen = true) =>
      new Set(Array.from({ length: 200 }, () => pickExercise(card(ok), listen, rng)));
    expect(seen(0)).toEqual(new Set(['mc']));
    expect(seen(1)).toEqual(new Set(['mc', 'def']));
    expect(seen(2)).toEqual(new Set(['def', 'fill']));
    expect(seen(3)).toEqual(new Set(['fill', 'type']));
    expect(seen(5)).toEqual(new Set(['type', 'fill', 'def', 'listen']));
  });

  it('ses yoksa dinleme alıştırması verilmez', () => {
    const rng = seededRng(2);
    for (let i = 0; i < 200; i++) expect(pickExercise(card(6), false, rng)).not.toBe('listen');
  });
});

describe('yanlış seçenekler', () => {
  const target = getWord('work.deadline')!;

  it('3 farklı seçenek, doğru cevap hariç', () => {
    const ds = pickDistractors(target, WORDS, 3, 'tr', seededRng(3));
    expect(ds).toHaveLength(3);
    expect(new Set(ds.map((d) => d.tr)).size).toBe(3);
    expect(ds.map((d) => d.tr)).not.toContain(target.tr);
  });

  it('mümkünse aynı sözcük türü ve seviyeden seçer', () => {
    const ds = pickDistractors(target, WORDS, 3, 'word', seededRng(4));
    for (const d of ds) expect(d).toMatchObject({ pos: target.pos, level: target.level });
  });

  it('seçenekler doğru cevabı içerir', () => {
    const opts = buildOptions(target, WORDS, 'tr', seededRng(5));
    expect(opts).toHaveLength(4);
    expect(opts).toContain(target);
  });
});

describe('splitExample', () => {
  it('kelimeyi cümleden ayırır, büyük harfi korur', () => {
    const w = { ...getWord('work.deadline')! };
    const parts = splitExample(w);
    expect(parts.before + parts.match + parts.after).toBe(w.example);
    expect(parts.match.toLowerCase()).toBe('deadline');
  });

  it('tüm kelimelerde boşluk bulunur', () => {
    for (const w of WORDS) expect(splitExample(w).match, w.id).not.toBe('');
  });
});
