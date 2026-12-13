import type { Word } from '../data/types';
import type { CardState } from './fsrs';
import { pickOne, shuffle, type Rng } from './random';
import { countWord } from '../data/validateWords';

/**
 * intro: yeni kelimenin puansız tanıtım kartı (ardından çoktan seçmeli soru gelir).
 * mc: kelime → 4 Türkçe seçenek · def: tanım → 4 kelime · fill: boşluk doldurma
 * type: Türkçe → İngilizce yazma · listen: dinleyip yazma
 */
export type ExerciseType = 'intro' | 'mc' | 'def' | 'fill' | 'type' | 'listen';

/** Kelime ne kadar iyi biliniyorsa o kadar zor alıştırma (PRD 6). */
export function pickExercise(card: CardState | undefined, canListen: boolean, rng: Rng = Math.random): ExerciseType {
  if (!card || !card.reps) return 'mc';
  const k = card.ok;
  const listen: ExerciseType = canListen ? 'listen' : 'type';
  const pool: ExerciseType[] =
    k < 1 ? ['mc'] : k < 2 ? ['mc', 'def'] : k < 3 ? ['def', 'fill'] : k < 4 ? ['fill', 'type'] : ['type', 'fill', 'def', listen, listen];
  return pickOne(pool, rng);
}

/** Haftalık değerlendirmede karışık alıştırma (2–6). */
export function pickWeeklyExercise(canListen: boolean, rng: Rng = Math.random): ExerciseType {
  return pickOne<ExerciseType>(['mc', 'def', 'fill', 'type', canListen ? 'listen' : 'type'], rng);
}

/**
 * Yanlış seçenekler: önce aynı sözcük türü, sonra aynı seviye.
 * `key` alanında hem doğru cevapla hem birbirleriyle aynı olanlar elenir.
 */
export function pickDistractors(
  target: Word,
  pool: readonly Word[],
  count: number,
  key: 'tr' | 'word',
  rng: Rng = Math.random,
): Word[] {
  const rank = (w: Word) => (w.pos === target.pos ? 0 : 2) + (w.level === target.level ? 0 : 1);
  const candidates = shuffle(
    pool.filter((w) => w.id !== target.id),
    rng,
  ).sort((a, b) => rank(a) - rank(b));
  const out: Word[] = [];
  const seen = new Set([target[key].toLowerCase()]);
  for (const w of candidates) {
    if (out.length >= count) break;
    const v = w[key].toLowerCase();
    if (seen.has(v)) continue;
    seen.add(v);
    out.push(w);
  }
  return out;
}

/** Doğru cevap ve 3 yanlış seçenek, karışık sırada. */
export function buildOptions(target: Word, pool: readonly Word[], key: 'tr' | 'word', rng: Rng = Math.random): Word[] {
  return shuffle([target, ...pickDistractors(target, pool, 3, key, rng)], rng);
}

export interface ExampleParts {
  before: string;
  match: string;
  after: string;
}

/**
 * Örnek cümleyi kelimenin geçtiği yerden üçe böler (boşluk doldurma ve vurgulama için).
 * HTML üretmez; React tarafı parçaları güvenle gösterir.
 */
export function splitExample(word: Word): ExampleParts {
  const re = new RegExp(`(?<![\\p{L}'])${word.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'iu');
  const m = re.exec(word.example);
  if (!m || countWord(word.example, word.word) === 0) return { before: word.example, match: '', after: '' };
  return {
    before: word.example.slice(0, m.index),
    match: m[0],
    after: word.example.slice(m.index + m[0].length),
  };
}
