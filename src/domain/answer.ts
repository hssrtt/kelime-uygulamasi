import type { Outcome } from './grading';

/** Büyük/küçük harf, baştaki/sondaki ve fazladan boşluklar ile kıvrık kesme işareti yok sayılır. */
export function normalizeAnswer(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[’‘`]/g, "'");
}

/** Levenshtein uzaklığı; 1'den büyük farklar için hızlıca 2 döner (yalnızca 0/1/2+ gerekir). */
export function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const m = a.length;
  const n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n]!;
}

/** Yazılan cevabı değerlendirir. 1 harflik hata (4+ harfli kelimelerde) "neredeyse doğru" sayılır. */
export function checkTyped(input: string, answer: string): Outcome {
  const a = normalizeAnswer(input);
  const b = normalizeAnswer(answer);
  if (!a) return 'wrong';
  if (a === b) return 'correct';
  return b.length > 3 && editDistance(a, b) === 1 ? 'almost' : 'wrong';
}
