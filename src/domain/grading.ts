import type { Grade } from './fsrs';

/** Bir alıştırma cevabının sonucu. */
export type Outcome = 'correct' | 'almost' | 'wrong';

/**
 * Kullanıcıdan değerlendirme istenmez (feedback 3.1):
 * doğru → Good, 1 harf hatalı yazım → Hard, yanlış / "I don't know" → Again.
 */
export function gradeFromOutcome(outcome: Outcome): Grade {
  switch (outcome) {
    case 'correct':
      return 3;
    case 'almost':
      return 2;
    case 'wrong':
      return 1;
  }
}

export const isCorrect = (o: Outcome) => o !== 'wrong';
