export const DAY_MS = 86_400_000;

const pad = (n: number) => String(n).padStart(2, '0');

/** Yerel saate göre "YYYY-AA-GG" anahtarı. */
export function dayKey(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Yerel saate göre günün başlangıcı (00:00). */
export function startOfDay(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Yerel takvimde n gün sonrası/öncesi (yaz saati geçişlerinde de doğru). */
export function addDays(t: number, n: number): number {
  const d = new Date(t);
  d.setDate(d.getDate() + n);
  return d.getTime();
}
