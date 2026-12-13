import type { QuizLevel, SavedSession } from './db/schema';
import type { QuizOutcome } from './screens/quiz/QuizResult';
import type { SessionSummary } from './screens/SessionDone';

export type TabId = 'home' | 'quiz' | 'words' | 'stats' | 'settings';

export type Route =
  | { name: TabId }
  | { name: 'study'; session: SavedSession }
  | { name: 'done'; summary: SessionSummary }
  | { name: 'quizRun'; level: QuizLevel; wordIds: string[]; retry: boolean }
  | { name: 'quizResult'; result: QuizOutcome }
  | { name: 'placement' }
  | { name: 'unknown' }
  | { name: 'wallpaper'; from: 'home' | 'unknown' };

/**
 * "Derin" ekranlar tarayıcı geçmişine eklenir; Android geri tuşu bunlardan
 * üst ekrana döner (uygulamayı kapatmaz).
 */
export function parentOf(r: Route): Route | null {
  switch (r.name) {
    case 'study':
    case 'unknown':
      return { name: 'home' };
    case 'quizRun':
      return { name: 'quiz' };
    case 'placement':
      return { name: 'settings' };
    case 'wallpaper':
      return { name: r.from };
    default:
      return null;
  }
}
