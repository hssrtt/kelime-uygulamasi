import { addDays, dayKey } from './time';

export interface Streak {
  /** Son çalışılan gün ("YYYY-AA-GG"). */
  last: string | null;
  count: number;
}

export const emptyStreak = (): Streak => ({ last: null, count: 0 });

/** Günlük çalışma tamamlandığında seriyi günceller. Aynı gün ikinci kez artmaz. */
export function bumpStreak(streak: Streak, now: number): Streak {
  const today = dayKey(now);
  if (streak.last === today) return streak;
  const yesterday = dayKey(addDays(now, -1));
  return { last: today, count: streak.last === yesterday ? streak.count + 1 : 1 };
}

/** Bugün ya da dün çalışıldıysa seri sürüyor; yoksa 0. */
export function currentStreak(streak: Streak, now: number): number {
  return streak.last === dayKey(now) || streak.last === dayKey(addDays(now, -1)) ? streak.count : 0;
}
