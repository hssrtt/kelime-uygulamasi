import type { DailyLog } from '../db/schema';
import type { Word } from '../data/types';
import { wordStatus, type CardState, type WordStatus } from './fsrs';
import { addDays, dayKey } from './time';

type Log = Readonly<Record<string, DailyLog>>;

/** Bugün dahil son `days` günün anahtarları, eskiden yeniye. */
export function lastDays(now: number, days: number): string[] {
  return Array.from({ length: days }, (_, i) => dayKey(addDays(now, i - days + 1)));
}

export function sumLog(log: Log, keys?: readonly string[]) {
  const entries = keys ? keys.map((k) => log[k]).filter((l): l is DailyLog => !!l) : Object.values(log);
  return entries.reduce(
    (a, l) => ({ secs: a.secs + l.secs, answers: a.answers + l.answers, correct: a.correct + l.correct }),
    { secs: 0, answers: 0, correct: 0 },
  );
}

export const percent = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export function statusCounts(words: readonly Word[], cards: Readonly<Record<string, CardState>>): Record<WordStatus, number> {
  const out: Record<WordStatus, number> = { new: 0, learning: 0, learned: 0 };
  for (const w of words) out[wordStatus(cards[w.id])]++;
  return out;
}

/** Gruplara göre öğrenilen / toplam (seviye ya da konu başına ilerleme). */
export function progressBy<K extends string>(
  words: readonly Word[],
  cards: Readonly<Record<string, CardState>>,
  key: (w: Word) => K,
): Map<K, { learned: number; total: number }> {
  const m = new Map<K, { learned: number; total: number }>();
  for (const w of words) {
    const k = key(w);
    const e = m.get(k) ?? { learned: 0, total: 0 };
    e.total++;
    if (wordStatus(cards[w.id]) === 'learned') e.learned++;
    m.set(k, e);
  }
  return m;
}
