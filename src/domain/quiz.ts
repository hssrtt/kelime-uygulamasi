import { LEVELS, type Level, type Word } from '../data/types';
import { buildOptions } from './exercises';
import { shuffle, type Rng } from './random';

export interface QuizQuestion {
  wordId: string;
  /** 4 seçenek (kelime kimlikleri), karışık. */
  options: string[];
}

export interface QuizAnswer {
  wordId: string;
  /** Seçilen seçeneğin kimliği; null = "I don't know". */
  choice: string | null;
}

/** Havuzdan n soruluk çoktan seçmeli test (İngilizce kelime → 4 Türkçe seçenek). */
export function buildQuiz(pool: readonly Word[], n: number, allWords: readonly Word[], rng: Rng = Math.random): QuizQuestion[] {
  return shuffle(pool, rng)
    .slice(0, n)
    .map((w) => ({ wordId: w.id, options: buildOptions(w, allWords, 'tr', rng).map((o) => o.id) }));
}

export const isRight = (a: QuizAnswer) => a.choice === a.wordId;

export function scoreQuiz(answers: readonly QuizAnswer[]) {
  const correct = answers.filter(isRight).length;
  return { count: answers.length, correct, score: answers.length ? Math.round((correct / answers.length) * 100) : 0 };
}

// ---------- isteğe bağlı seviye testi (Ayarlar) ----------

export const PLACEMENT_PER_LEVEL = 5;
/** Bir seviyeyi "geçmek" için gereken doğru sayısı. */
export const PLACEMENT_PASS = 4;

/** Her seviyeden 5 kelime, kolaydan zora. */
export function placementQuestions(allWords: readonly Word[], rng: Rng = Math.random): QuizQuestion[] {
  return LEVELS.flatMap((l) => buildQuiz(allWords.filter((w) => w.level === l), PLACEMENT_PER_LEVEL, allWords, rng));
}

export function placementScores(answers: readonly QuizAnswer[], levelOf: (id: string) => Level | undefined): Record<Level, number> {
  const scores = Object.fromEntries(LEVELS.map((l) => [l, 0])) as Record<Level, number>;
  for (const a of answers) {
    const l = levelOf(a.wordId);
    if (l && isRight(a)) scores[l]++;
  }
  return scores;
}

/** Önerilen başlangıç seviyesi: geçilemeyen ilk seviye; hepsi geçildiyse C1. */
export function placementResult(scores: Record<Level, number>): Level {
  return LEVELS.find((l) => scores[l] < PLACEMENT_PASS) ?? 'C1';
}
