/**
 * Kullanıcı verisi üzerindeki saf güncellemeler. AppProvider bunları uygular ve IndexedDB'ye yazar.
 */
import { newCard, review, wordStatus } from '../domain/fsrs';
import { gradeFromOutcome, isCorrect, type Outcome } from '../domain/grading';
import { applyAnswerToUnknown } from '../domain/unknownWords';
import { dayKey } from '../domain/time';
import type { AnswerWrite, UserData } from '../db/repository';
import { emptyLog, type DailyLog, type SavedSession } from '../db/schema';
import type { Word } from '../data/types';

export const getLog = (data: UserData, now: number): DailyLog => data.log[dayKey(now)] ?? emptyLog();

export interface StudyAnswer {
  wordId: string;
  outcome: Outcome;
  now: number;
  /** Cevaptan sonraki oturum durumu (null = oturum bitti). */
  session: SavedSession | null;
}

/** Çalışma oturumundaki bir cevabın kart, günlük, bilinmeyen kelime ve oturuma etkisi. */
export function applyStudyAnswer(data: UserData, a: StudyAnswer): { data: UserData; write: AnswerWrite } {
  const day = dayKey(a.now);
  const prev = data.cards[a.wordId];
  const isNew = !prev || !prev.reps;
  const card = review(prev ?? newCard(), gradeFromOutcome(a.outcome), a.now, data.profile.retention);
  const correct = isCorrect(a.outcome);
  const oldLog = getLog(data, a.now);
  const log: DailyLog = {
    ...oldLog,
    answers: oldLog.answers + 1,
    correct: oldLog.correct + (correct ? 1 : 0),
    newStarted: oldLog.newStarted + (isNew ? 1 : 0),
  };
  const unknown = applyAnswerToUnknown(data.unknown[a.wordId], a.wordId, correct, a.now);
  const unknownMap = { ...data.unknown };
  if (unknown.kind === 'put') unknownMap[a.wordId] = unknown.entry;
  if (unknown.kind === 'remove') delete unknownMap[a.wordId];

  return {
    data: {
      ...data,
      cards: { ...data.cards, [a.wordId]: card },
      log: { ...data.log, [day]: log },
      unknown: unknownMap,
      session: a.session,
    },
    write: { wordId: a.wordId, card, day, log, unknown, session: a.session },
  };
}

export function countLearned(words: readonly Word[], data: UserData): number {
  return words.reduce((n, w) => n + (wordStatus(data.cards[w.id]) === 'learned' ? 1 : 0), 0);
}

/** Kayıtlı oturum bugüne ait ve bitmemişse devam edilebilir. */
export function resumableSession(data: UserData, now: number): SavedSession | null {
  const s = data.session;
  return s && s.day === dayKey(now) && s.queue.length > 0 ? s : null;
}
