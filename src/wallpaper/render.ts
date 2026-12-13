import { buildLayout, type Layout, type Measure, type Mode, type TextLine, type WallpaperContent } from './layout';

/**
 * Duvar kağıdı her zaman koyu zeminlidir: kilit ekranındaki beyaz saat okunaklı kalsın.
 * Renkler uygulamanın koyu tema paletinden (tokens.css) alınır.
 */
export const WALLPAPER_COLORS = {
  bgTop: '#1C1F22',
  bgBottom: '#1F3B3A',
  ink: '#ECEEF0',
  muted: '#A3AAB1',
  accent: '#3CCFC4',
} as const;

const FONT = 'Figtree, system-ui, -apple-system, "Segoe UI", sans-serif';

const font = (size: number, weight: number, italic: boolean) => `${italic ? 'italic ' : ''}${weight} ${Math.round(size)}px ${FONT}`;

/** Canvas'a çizmeden önce yazı tipinin yüklendiğinden emin olur (yoksa sistem yazısıyla çizilir). */
export async function ensureFonts(): Promise<void> {
  if (!document.fonts?.load) return;
  await Promise.all(
    ['400 40px Figtree', 'italic 400 40px Figtree', '600 40px Figtree', '700 40px Figtree'].map((f) =>
      document.fonts.load(f).catch(() => []),
    ),
  );
}

function measurer(ctx: CanvasRenderingContext2D): Measure {
  return (text, size, weight, italic) => {
    ctx.font = font(size, weight, italic);
    return ctx.measureText(text).width;
  };
}

/** Görseli tuvali tamamen kaplayacak şekilde (object-fit: cover) ortalayarak çizer. */
function drawCover(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number }, w: number, h: number) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

function drawLine(ctx: CanvasRenderingContext2D, line: TextLine, colors: typeof WALLPAPER_COLORS) {
  const base = colors[line.color];
  const widths = line.spans.map((s) => {
    ctx.font = font(line.size, s.strong ? 700 : line.weight, line.italic);
    return ctx.measureText(s.text).width;
  });
  const total = widths.reduce((a, b) => a + b, 0);
  let x = line.align === 'center' ? line.x - total / 2 : line.x;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  line.spans.forEach((s, i) => {
    ctx.font = font(line.size, s.strong ? 700 : line.weight, line.italic);
    ctx.fillStyle = s.strong ? colors.accent : base;
    ctx.fillText(s.text, x, line.y);
    x += widths[i]!;
  });
}

export interface RenderInput {
  content: WallpaperContent;
  mode: Mode;
  width: number;
  height: number;
  /** Fotoğraflı tasarımda arka plan görseli; yoksa sade zemin çizilir. */
  image?: (CanvasImageSource & { width: number; height: number }) | null;
}

/** Duvar kağıdını verilen tuvale çizer ve kullanılan yerleşimi döner. */
export function renderWallpaper(canvas: HTMLCanvasElement, input: RenderInput, colors = WALLPAPER_COLORS): Layout {
  const { width, height } = input;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas desteklenmiyor');

  const mode: Mode = input.mode === 'photo' && input.image ? 'photo' : 'text';
  const layout = buildLayout({ ...input.content, credit: mode === 'photo' ? input.content.credit : null }, mode, width, height, measurer(ctx));

  if (mode === 'photo' && input.image) {
    drawCover(ctx, input.image, width, height);
    // Metnin okunması için alttan koyu geçiş.
    const start = Math.max(0, layout.blockTop - height * 0.12);
    const g = ctx.createLinearGradient(0, start, 0, height);
    g.addColorStop(0, 'rgba(28,31,34,0)');
    g.addColorStop(0.35, 'rgba(28,31,34,0.72)');
    g.addColorStop(1, 'rgba(28,31,34,0.92)');
    ctx.fillStyle = g;
    ctx.fillRect(0, start, width, height - start);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, colors.bgTop);
    g.addColorStop(1, colors.bgBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    // Vurgu renginde ince bir çizgi: sade tasarıma uygulamanın imzası.
    ctx.fillStyle = colors.accent;
    const u = width / 100;
    ctx.fillRect(width / 2 - 6 * u, layout.blockTop - 6 * u, 12 * u, 0.8 * u);
  }

  for (const line of layout.lines) drawLine(ctx, line, colors);
  return layout;
}

/** Tuvali dosyaya çevirir (fotoğraflıda JPEG, sadede PNG). */
export function canvasToBlob(canvas: HTMLCanvasElement, mode: Mode): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Görsel oluşturulamadı'))),
      mode === 'photo' ? 'image/jpeg' : 'image/png',
      0.9,
    );
  });
}
