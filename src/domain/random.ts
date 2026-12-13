/** 0 ≤ x < 1 üreten rastgele sayı kaynağı. Testlerde sabit bir kaynak verilir. */
export type Rng = () => number;

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function pickOne<T>(items: readonly T[], rng: Rng = Math.random): T {
  if (!items.length) throw new Error('Boş listeden seçim yapılamaz');
  return items[Math.floor(rng() * items.length)]!;
}

/** Tekrarlanabilir rastgele sayı kaynağı (mulberry32). */
export function seededRng(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
