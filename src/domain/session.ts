/**
 * Çalışma oturumu kuyruğu. Yanlış cevaplanan kelime 3 kart sonra tekrar gelir
 * ve doğru cevaplanana kadar oturumdan çıkmaz.
 */
export const RETRY_GAP = 3;

export interface SessionQueue {
  queue: string[];
  total: number;
  done: number;
  answered: number;
  correct: number;
}

export function createSession(wordIds: readonly string[]): SessionQueue {
  return { queue: [...wordIds], total: wordIds.length, done: 0, answered: 0, correct: 0 };
}

export const currentWordId = (s: SessionQueue): string | undefined => s.queue[0];
export const isFinished = (s: SessionQueue): boolean => s.queue.length === 0;

export function advanceSession(s: SessionQueue, correct: boolean): SessionQueue {
  const [head, ...rest] = s.queue;
  if (head === undefined) return s;
  const queue = correct ? rest : [...rest.slice(0, RETRY_GAP), head, ...rest.slice(RETRY_GAP)];
  return {
    ...s,
    queue,
    done: s.done + (correct ? 1 : 0),
    answered: s.answered + 1,
    correct: s.correct + (correct ? 1 : 0),
  };
}
