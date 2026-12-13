/**
 * Duvar kağıdı yerleşimi (saf hesap; canvas'a bağımlı değil, test edilebilir).
 *
 * Kilit ekranında üstte saat ve widget'lar, altta fener/kamera düğmeleri ve ana ekran çubuğu durur.
 * Metin bu bölgelerin dışında, ekranın orta-alt kısmına yerleşir.
 */

export type Mode = 'photo' | 'text';

export interface WallpaperContent {
  word: string;
  pos: string;
  ipa: string;
  tr: string;
  example: string;
  exampleTr: string;
  /** Fotoğraf atfı ("Fotoğraf: Ada Yılmaz · Pexels"); sade tasarımda yok. */
  credit: string | null;
}

/** Bir metin parçası; vurgulu parçalar (örnek cümledeki kelime) vurgu rengiyle çizilir. */
export interface Span {
  text: string;
  strong: boolean;
}

export interface TextLine {
  spans: Span[];
  x: number;
  /** Satırın taban çizgisi. */
  y: number;
  size: number;
  weight: 400 | 600 | 700;
  italic: boolean;
  color: 'ink' | 'muted' | 'accent';
  align: 'left' | 'center';
}

export interface Layout {
  width: number;
  height: number;
  lines: TextLine[];
  /** Metin bloğunun üst sınırı; fotoğraflı tasarımda koyu geçiş buradan başlar. */
  blockTop: number;
}

/** Ölçüm işlevi: verilen yazı boyutu ve kalınlıkta metnin piksel genişliği. */
export type Measure = (text: string, size: number, weight: number, italic: boolean) => number;

/** Üstte saat/widget, altta düğmeler için boş bırakılan oranlar. */
export const TOP_RESERVE = 0.4;
export const BOTTOM_RESERVE = 0.1;

const MIN_W = 1080;
const MAX_W = 1290;
const FALLBACK = { width: 1179, height: 2556 };

/** Cihaz ekranına göre duvar kağıdı boyutu (dikey; makul sınırlar içinde). */
export function wallpaperSize(screenW: number, screenH: number, dpr: number): { width: number; height: number } {
  let w = Math.round(Math.min(screenW, screenH) * dpr);
  let h = Math.round(Math.max(screenW, screenH) * dpr);
  if (!(w > 0 && h > 0) || h / w < 1.3) return { ...FALLBACK };
  const ratio = h / w;
  w = Math.min(MAX_W, Math.max(MIN_W, w));
  h = Math.round(w * ratio);
  return { width: w, height: h };
}

/** Örnek cümleyi kelimeye göre parçalar: kelimenin geçtiği yer vurgulanır. */
export function highlight(sentence: string, word: string): Span[] {
  const re = new RegExp(`(?<![\\p{L}'])(${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![\\p{L}])`, 'giu');
  const spans: Span[] = [];
  let last = 0;
  for (const m of sentence.matchAll(re)) {
    const i = m.index ?? 0;
    if (i > last) spans.push({ text: sentence.slice(last, i), strong: false });
    spans.push({ text: m[0], strong: true });
    last = i + m[0].length;
  }
  if (last < sentence.length) spans.push({ text: sentence.slice(last), strong: false });
  return spans;
}

/** Parçalı metni kelime sınırlarından satırlara böler; vurgular korunur. */
export function wrapSpans(spans: Span[], maxWidth: number, width: (text: string, strong: boolean) => number): Span[][] {
  // Önce sözcüklere (boşluk dahil) ayır, her sözcük kendi vurgusunu taşısın.
  const tokens: Span[] = [];
  for (const s of spans) {
    for (const part of s.text.split(/(\s+)/)) if (part) tokens.push({ text: part, strong: s.strong });
  }
  const lines: Span[][] = [];
  let line: Span[] = [];
  let lineW = 0;
  for (const t of tokens) {
    const isSpace = /^\s+$/.test(t.text);
    if (isSpace && line.length === 0) continue;
    const w = width(t.text, t.strong);
    if (!isSpace && line.length > 0 && lineW + w > maxWidth) {
      while (line.length && /^\s+$/.test(line[line.length - 1]!.text)) line.pop();
      lines.push(line);
      line = [];
      lineW = 0;
    }
    line.push(t);
    lineW += w;
  }
  while (line.length && /^\s+$/.test(line[line.length - 1]!.text)) line.pop();
  if (line.length) lines.push(line);
  // Aynı vurgudaki komşu parçaları birleştir (daha az çizim çağrısı).
  return lines.map((l) =>
    l.reduce<Span[]>((acc, s) => {
      const prev = acc[acc.length - 1];
      if (prev && prev.strong === s.strong) prev.text += s.text;
      else acc.push({ ...s });
      return acc;
    }, []),
  );
}

const plain = (text: string): Span[] => [{ text, strong: false }];

export function buildLayout(content: WallpaperContent, mode: Mode, width: number, height: number, measure: Measure): Layout {
  const u = width / 100;
  const padX = 8 * u;
  const maxW = width - 2 * padX;
  const top = height * TOP_RESERVE;
  const bottom = height * (1 - BOTTOM_RESERVE);
  const align: TextLine['align'] = mode === 'text' ? 'center' : 'left';
  const x = align === 'center' ? width / 2 : padX;

  // Kelime: tek satıra sığana kadar küçülür.
  let wordSize = 14 * u;
  while (wordSize > 7 * u && measure(content.word, wordSize, 700, false) > maxW) wordSize -= 0.5 * u;

  type Item = { spans: Span[]; size: number; weight: TextLine['weight']; italic: boolean; color: TextLine['color']; gapBefore: number };
  const items: Item[] = [];
  const add = (spans: Span[], size: number, weight: TextLine['weight'], italic: boolean, color: TextLine['color'], gapBefore: number) => {
    const lines = wrapSpans(spans, maxW, (t, strong) => measure(t, size, strong ? 700 : weight, italic));
    lines.forEach((l, i) => items.push({ spans: l, size, weight, italic, color, gapBefore: i === 0 ? gapBefore : size * 0.32 }));
  };

  const meta = `${content.pos} · ${content.ipa}`;
  if (mode === 'photo') {
    add(plain(content.word), wordSize, 700, false, 'ink', 0);
    add(plain(meta), 4 * u, 400, false, 'muted', 1.6 * u);
    add(plain(content.tr), 6 * u, 600, false, 'accent', 3 * u);
    add(highlight(content.example, content.word), 4.6 * u, 400, false, 'ink', 4 * u);
    add(plain(content.exampleTr), 3.8 * u, 400, true, 'muted', 1.6 * u);
  } else {
    // Sade tasarım: kelime örnek cümle içinde, vurgulu ve büyük.
    add(highlight(content.example, content.word), 6.4 * u, 600, false, 'ink', 0);
    add(plain(content.exampleTr), 4 * u, 400, true, 'muted', 2.4 * u);
    add(plain(content.word), Math.min(wordSize, 9 * u), 700, false, 'accent', 7 * u);
    add(plain(meta), 4 * u, 400, false, 'muted', 1.4 * u);
    add(plain(content.tr), 5.6 * u, 600, false, 'ink', 2.4 * u);
  }

  // Satır yüksekliği yazı boyutunun 1.18 katı; ilk satırın üstünde ayrıca boşluk yok.
  const blockHeight = items.reduce((sum, it) => sum + it.gapBefore + it.size * 1.18, 0);
  const available = bottom - top;
  // Fotoğraflıda blok alta yaslanır (fotoğraf görünsün), sadede ortalanır.
  let y = mode === 'photo' ? bottom - blockHeight : top + Math.max(0, (available - blockHeight) / 2);
  y = Math.max(top, y);
  const blockTop = y;

  const lines: TextLine[] = items.map((it) => {
    y += it.gapBefore + it.size * 1.18;
    return { spans: it.spans, x, y: y - it.size * 0.24, size: it.size, weight: it.weight, italic: it.italic, color: it.color, align };
  });

  if (content.credit) {
    const size = 2.6 * u;
    lines.push({
      spans: plain(content.credit),
      x: width / 2,
      y: height * (1 - BOTTOM_RESERVE / 2.6),
      size,
      weight: 400,
      italic: false,
      color: 'muted',
      align: 'center',
    });
  }
  return { width, height, lines, blockTop };
}
