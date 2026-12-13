import type { DBSchema } from 'idb';
import type { Level } from '../data/types';
import type { CardState } from '../domain/fsrs';
import type { Streak } from '../domain/streak';
import type { UnknownWord } from '../domain/unknownWords';
import type { ThemePreference } from '../hooks/useTheme';

export const DB_NAME = 'kelime-atolyesi';
/** IndexedDB sürümü. Yapı değişirse artırın ve migrations.ts'e adım ekleyin. */
export const DB_VERSION = 1;

export type QuizLevel = Level | 'mix';

export interface Profile {
  /** Boşsa karşılama ekranı gösterilir. */
  name: string;
  /** Yeni kelimelerin başlayacağı seviye. */
  level: Level;
  newPerDay: number;
  retention: number;
  theme: ThemePreference;
  speechRate: number;
  /** Kullanıcının seçtiği ses; null = otomatik. */
  voiceURI: string | null;
  quizLevel: QuizLevel | null;
  quizCount: 50 | 75 | 100;
  /** "Ana ekrana ekle" ipucu kapatıldı mı. */
  installHintDismissed: boolean;
}

export const defaultProfile = (): Profile => ({
  name: '',
  level: 'B1',
  newPerDay: 10,
  retention: 0.9,
  theme: 'auto',
  speechRate: 0.9,
  voiceURI: null,
  quizLevel: null,
  quizCount: 50,
  installHintDismissed: false,
});

export interface DailyLog {
  /** Ön planda geçen aktif süre (sn). */
  secs: number;
  answers: number;
  correct: number;
  newStarted: number;
}

export const emptyLog = (): DailyLog => ({ secs: 0, answers: 0, correct: 0, newStarted: 0 });

export interface TestRecord {
  t: number;
  level: QuizLevel;
  count: number;
  correct: number;
  score: number;
}

export interface WeeklyRecord {
  t: number;
  score: number;
}

/** Yarıda kalan çalışma oturumu; uygulama kapanırsa kaldığı yerden devam edilir. */
export interface SavedSession {
  kind: 'daily' | 'weekly';
  queue: string[];
  total: number;
  done: number;
  answered: number;
  correct: number;
  startedAt: number;
  /** Oturumun başladığı gün; gün değişince oturum geçersiz sayılır. */
  day: string;
  wrongIds: string[];
}

export interface WordImage {
  wordId: string;
  blob: Blob;
  photographer: string;
  photographerUrl: string;
  source: 'pexels';
  sourceUrl: string;
  savedAt: number;
}

export interface AppDB extends DBSchema {
  meta: { key: 'profile'; value: Profile } | { key: 'streak'; value: Streak };
  cards: { key: string; value: CardState };
  dailyLog: { key: string; value: DailyLog };
  unknownWords: { key: string; value: UnknownWord };
  tests: { key: number; value: TestRecord };
  weekly: { key: number; value: WeeklyRecord };
  session: { key: 'current'; value: SavedSession };
  images: { key: string; value: WordImage };
}

export const STORES = ['meta', 'cards', 'dailyLog', 'unknownWords', 'tests', 'weekly', 'session', 'images'] as const;
export type StoreName = (typeof STORES)[number];
