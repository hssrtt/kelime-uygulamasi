/**
 * FSRS v5 (varsayılan parametreler). Prototipteki uygulamanın birebir, saf fonksiyon hâli.
 * Kolay/Zor butonu yoktur; derece cevabın sonucundan çıkar (bkz. grading.ts).
 */
import { DAY_MS, addDays, startOfDay } from './time';

export const FSRS_WEIGHTS = [
  0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11,
  0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621,
] as const;

const W = FSRS_WEIGHTS;
const DECAY = -0.5;
const FACTOR = 19 / 81;
const MAX_INTERVAL_DAYS = 3650;

/** 1 = Again, 2 = Hard, 3 = Good. FSRS'nin "Easy" derecesi kullanılmaz. */
export type Grade = 1 | 2 | 3;

export interface CardState {
  /** Kararlılık (gün). */
  s: number;
  /** Zorluk (1–10). */
  d: number;
  reps: number;
  /** Doğru (Again dışı) cevap sayısı. */
  ok: number;
  again: number;
  lapses: number;
  /** Son tekrar zamanı (ms). 0 = hiç tekrar edilmedi. */
  last: number;
  /** Son planlanan aralık (gün). */
  ivl: number;
  /** Bir sonraki tekrar zamanı (ms). */
  due: number;
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const w = (i: number) => W[i]!;

const initialDifficulty = (g: number) => clamp(w(4) - Math.exp(w(5) * (g - 1)) + 1, 1, 10);
const retrievability = (elapsedDays: number, s: number) => Math.pow(1 + (FACTOR * elapsedDays) / s, DECAY);

/** Hedef hatırlama oranına göre aralık (gün). %90'da aralık ≈ kararlılık. */
export function nextInterval(s: number, retention: number): number {
  return clamp(Math.round((s / FACTOR) * (Math.pow(retention, 1 / DECAY) - 1)), 1, MAX_INTERVAL_DAYS);
}

export function newCard(due = 0): CardState {
  return { s: 0, d: 0, reps: 0, ok: 0, again: 0, lapses: 0, last: 0, ivl: 0, due };
}

export function review(card: CardState, grade: Grade, now: number, retention: number): CardState {
  const c = { ...card };
  if (!c.reps) {
    c.s = w(grade - 1);
    c.d = initialDifficulty(grade);
  } else {
    const elapsed = Math.max(0, (now - c.last) / DAY_MS);
    if (elapsed < 0.5) {
      // Aynı gün içindeki tekrar (kısa vadeli kararlılık).
      c.s = c.s * Math.exp(w(17) * (grade - 3 + w(18)));
    } else {
      const r = retrievability(elapsed, c.s);
      if (grade === 1) {
        c.s = Math.min(
          c.s,
          w(11) * Math.pow(c.d, -w(12)) * (Math.pow(c.s + 1, w(13)) - 1) * Math.exp(w(14) * (1 - r)),
        );
        c.lapses++;
      } else {
        c.s =
          c.s *
          (1 +
            Math.exp(w(8)) *
              (11 - c.d) *
              Math.pow(c.s, -w(9)) *
              (Math.exp(w(10) * (1 - r)) - 1) *
              (grade === 2 ? w(15) : 1));
      }
    }
    c.d = clamp(w(7) * initialDifficulty(4) + (1 - w(7)) * (c.d - w(6) * (grade - 3)), 1, 10);
  }
  c.s = Math.max(0.1, c.s);
  c.reps++;
  if (grade > 1) c.ok++;
  else c.again++;
  c.last = now;
  c.ivl = grade === 1 ? 0 : nextInterval(c.s, retention);
  c.due = grade === 1 ? now : addDays(startOfDay(now), c.ivl);
  return c;
}

export type WordStatus = 'new' | 'learning' | 'learned';

/** "Öğrenildi": en az 3 doğru cevap ve bir sonraki tekrar en az 7 gün sonra (PRD 11). */
export function wordStatus(card: CardState | undefined): WordStatus {
  if (!card || !card.reps) return 'new';
  return card.ok >= 3 && card.ivl >= 7 ? 'learned' : 'learning';
}
