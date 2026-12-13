import { describe, expect, it } from 'vitest';
import type { Word } from '../data/types';
import { newCard } from './fsrs';
import { estimateMinutes, levelOrder, planToday, type Cards } from './scheduler';
import { DAY_MS } from './time';

const NOW = new Date(2026, 2, 10, 9, 0).getTime();
const mk = (id: string, level: Word['level']): Word => ({
  id, word: id, pos: 'noun', ipa: '/x/', tr: 'x', definition: 'x', example: id, example_tr: 'x', level, topic: 't',
});
const words = [mk('c1a', 'C1'), mk('b2a', 'B2'), mk('b1a', 'B1'), mk('b1b', 'B1'), mk('b2b', 'B2')];

describe('levelOrder', () => {
  it('seçilen seviyeden yukarı, sonra aşağı', () => {
    expect(levelOrder()).toEqual(['B1', 'B2', 'C1']);
    expect(levelOrder('B2')).toEqual(['B2', 'C1', 'B1']);
    expect(levelOrder('C1')).toEqual(['C1', 'B2', 'B1']);
  });
});

describe('planToday', () => {
  it('yeni kullanıcı B1 kelimelerinden başlar', () => {
    const p = planToday({ words, cards: {}, now: NOW, newPerDay: 3, newStartedToday: 0 });
    expect(p).toEqual({ due: [], fresh: ['b1a', 'b1b', 'b2a'] });
  });

  it('bugün başlanan yeni kelimeleri düşer', () => {
    const p = planToday({ words, cards: {}, now: NOW, newPerDay: 3, newStartedToday: 2 });
    expect(p.fresh).toEqual(['b1a']);
  });

  it('vadesi gelenleri en eskiden başlayarak sıralar, yarınkileri almaz', () => {
    const cards: Cards = {
      c1a: { ...newCard(), reps: 1, due: NOW - DAY_MS },
      b2a: { ...newCard(), reps: 1, due: NOW + 3600_000 },
      b1a: { ...newCard(), reps: 1, due: NOW + 2 * DAY_MS },
    };
    const p = planToday({ words, cards, now: NOW, newPerDay: 10, newStartedToday: 0 });
    expect(p.due).toEqual(['c1a', 'b2a']);
    expect(p.fresh).toEqual(['b1b', 'b2b']);
  });

  it('çok tekrar varsa yeni kelime sayısını azaltır', () => {
    const many = Array.from({ length: 60 }, (_, i) => mk(`w${i}`, 'B1'));
    const cards: Cards = Object.fromEntries(many.slice(0, 50).map((w) => [w.id, { ...newCard(), reps: 1, due: NOW }]));
    const p = planToday({ words: many, cards, now: NOW, newPerDay: 10, newStartedToday: 0 });
    expect(p.due).toHaveLength(50);
    expect(p.fresh).toHaveLength(8);
  });

  it('tahmini süre en az 1 dk', () => {
    expect(estimateMinutes({ due: [], fresh: [] })).toBe(1);
    expect(estimateMinutes({ due: Array(20).fill('x'), fresh: Array(10).fill('y') })).toBe(16);
  });
});
