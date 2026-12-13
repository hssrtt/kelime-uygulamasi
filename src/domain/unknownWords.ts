/**
 * "Bilinmeyen kelimeler" listesi (feedback 3.1, 4.2).
 * Yanlış cevaplanan kelime listeye girer; art arda 5 doğru cevapla çıkar.
 * Aradaki bir yanlış, art arda doğru sayacını sıfırlar.
 */
export const CORRECT_STREAK_TO_LEAVE = 5;

export interface UnknownWord {
  wordId: string;
  addedAt: number;
  /** Listedeyken yapılan toplam yanlış sayısı. */
  wrongCount: number;
  /** Son yanlıştan bu yana art arda doğru sayısı. */
  correctStreak: number;
  lastWrongAt: number;
}

export type UnknownUpdate =
  | { kind: 'none' }
  | { kind: 'put'; entry: UnknownWord }
  | { kind: 'remove'; wordId: string };

/** Bir cevabın listeye etkisini hesaplar. */
export function applyAnswerToUnknown(
  entry: UnknownWord | undefined,
  wordId: string,
  correct: boolean,
  now: number,
): UnknownUpdate {
  if (!correct) {
    return {
      kind: 'put',
      entry: entry
        ? { ...entry, wrongCount: entry.wrongCount + 1, correctStreak: 0, lastWrongAt: now }
        : { wordId, addedAt: now, wrongCount: 1, correctStreak: 0, lastWrongAt: now },
    };
  }
  if (!entry) return { kind: 'none' };
  const correctStreak = entry.correctStreak + 1;
  if (correctStreak >= CORRECT_STREAK_TO_LEAVE) return { kind: 'remove', wordId };
  return { kind: 'put', entry: { ...entry, correctStreak } };
}

/** Duvar kağıdı için öncelik: en çok yanlış yapılan, sonra en son yanlış yapılan. */
export function rankUnknown(list: readonly UnknownWord[]): UnknownWord[] {
  return [...list].sort((a, b) => b.wrongCount - a.wrongCount || b.lastWrongAt - a.lastWrongAt);
}
