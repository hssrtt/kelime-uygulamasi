import type { CardState } from './fsrs';
import { shuffle, type Rng } from './random';
import { DAY_MS } from './time';

export const WEEKLY_SIZE = 25;
export const WEEKLY_MIN_WORDS = 5;

interface WeeklyInput {
  cards: Readonly<Record<string, CardState>>;
  /** Cevap verilen günler ("YYYY-AA-GG"). */
  activeDays: readonly string[];
  lastWeeklyAt: number | null;
  now: number;
  /** Bugünden 6 gün önceki günün anahtarı. */
  sixDaysAgoKey: string;
}

/**
 * Haftalık değerlendirme zamanı geldi mi: en az 5 kelime çalışılmış, ilk çalışma
 * en az 6 gün önce ve son değerlendirmeden bu yana 6 günden fazla geçmiş.
 */
export function isWeeklyDue({ cards, activeDays, lastWeeklyAt, now, sixDaysAgoKey }: WeeklyInput): boolean {
  const studied = Object.values(cards).filter((c) => c.reps > 0).length;
  const first = [...activeDays].sort()[0];
  return studied >= WEEKLY_MIN_WORDS && !!first && first <= sixDaysAgoKey && (lastWeeklyAt === null || now - lastWeeklyAt > 6 * DAY_MS);
}

/** Son 7 günde çalışılan kelimelerden (azsa tüm çalışılanlardan) en fazla 25 kelime. */
export function weeklyWordIds(cards: Readonly<Record<string, CardState>>, now: number, rng: Rng = Math.random): string[] {
  const studied = Object.entries(cards).filter(([, c]) => c.reps > 0);
  let ids = studied.filter(([, c]) => c.last >= now - 7 * DAY_MS).map(([id]) => id);
  if (ids.length < WEEKLY_MIN_WORDS) ids = studied.map(([id]) => id);
  return shuffle(ids, rng).slice(0, WEEKLY_SIZE);
}
