import { LEVELS, type Level, type Word } from '../data/types';
import type { CardState } from './fsrs';
import { addDays, startOfDay } from './time';

export type Cards = Readonly<Record<string, CardState>>;

export interface PlanInput {
  words: readonly Word[];
  cards: Cards;
  now: number;
  /** Ayarlardaki günlük yeni kelime sayısı (5–20). */
  newPerDay: number;
  /** Bugün zaten başlanan yeni kelime sayısı. */
  newStartedToday: number;
  /** Yeni kelimelerin başlayacağı seviye. Varsayılan B1. */
  level?: Level;
}

export interface DailyPlan {
  /** Bugün sonuna kadar vadesi gelen tekrarlar, en eski önce. */
  due: string[];
  /** Bugün başlanacak yeni kelimeler. */
  fresh: string[];
}

/** Bu kadar tekrardan sonra yeni kelime sayısı azaltılır (oturum ~15 dk'yı aşmasın). */
export const REVIEW_SOFT_LIMIT = 40;

/** Seçilen seviyeden başlayıp yukarı, sonra aşağı doğru seviye sırası. */
export function levelOrder(level: Level = 'B1'): Level[] {
  const i = Math.max(0, LEVELS.indexOf(level));
  return [...LEVELS.slice(i), ...LEVELS.slice(0, i).reverse()];
}

/** Önce vadesi gelen tekrarlar, sonra yeni kelimeler (PRD 5). */
export function planToday(input: PlanInput): DailyPlan {
  const { words, cards, now, newPerDay, newStartedToday, level } = input;
  const endOfToday = addDays(startOfDay(now), 1);

  const due = words
    .filter((w) => {
      const c = cards[w.id];
      return c !== undefined && c.due < endOfToday;
    })
    .sort((a, b) => cards[a.id]!.due - cards[b.id]!.due)
    .map((w) => w.id);

  let n = Math.max(0, newPerDay - newStartedToday);
  if (due.length > REVIEW_SOFT_LIMIT) n = Math.max(0, n - Math.ceil((due.length - REVIEW_SOFT_LIMIT) / 5));

  const order = levelOrder(level);
  const fresh = words
    .map((w, index) => ({ w, index }))
    .filter(({ w }) => cards[w.id] === undefined)
    .sort((a, b) => order.indexOf(a.w.level) - order.indexOf(b.w.level) || a.index - b.index)
    .slice(0, n)
    .map(({ w }) => w.id);

  return { due, fresh };
}

/** Ana sayfadaki tahmini süre (dakika). */
export function estimateMinutes(plan: DailyPlan): number {
  return Math.max(1, Math.round(plan.due.length * 0.35 + plan.fresh.length * 0.9));
}
