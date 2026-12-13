import { describe, expect, it } from 'vitest';
import { WORDS } from '../data/words';
import {
  BOTTOM_RESERVE,
  TOP_RESERVE,
  buildLayout,
  highlight,
  wallpaperSize,
  wrapSpans,
  type Measure,
  type WallpaperContent,
} from './layout';

/** Yaklaşık ölçüm: karakter başına yazı boyutunun ~yarısı (kalın yazı biraz daha geniş). */
const measure: Measure = (text, size, weight) => text.length * size * (weight >= 700 ? 0.6 : 0.52);

const content = (over: Partial<WallpaperContent> = {}): WallpaperContent => ({
  word: 'kettle',
  pos: 'noun',
  ipa: '/ˈketl/',
  tr: 'su ısıtıcısı, çaydanlık',
  example: "I'll put the kettle on and make some tea.",
  exampleTr: 'Su ısıtıcısını çalıştırıp biraz çay yapayım.',
  credit: 'Fotoğraf: Ada Yılmaz · Pexels',
  ...over,
});

const lineText = (l: { spans: { text: string }[] }) => l.spans.map((s) => s.text).join('');

describe('boyut', () => {
  it('ekran boyutunu cihaz piksel oranıyla çarpar ve sınırlar', () => {
    expect(wallpaperSize(393, 852, 3)).toEqual({ width: 1179, height: 2556 });
    expect(wallpaperSize(852, 393, 3)).toEqual({ width: 1179, height: 2556 }); // yatay tutulsa da dikey
    expect(wallpaperSize(412, 915, 2.625).width).toBe(1082);
    const big = wallpaperSize(1024, 1366, 2); // tablet: oran korunur, genişlik sınırlanır
    expect(big.width).toBe(1290);
    expect(big.height).toBe(Math.round(1290 * (1366 / 1024)));
    expect(wallpaperSize(0, 0, 1)).toEqual({ width: 1179, height: 2556 });
  });
});

describe('vurgulama ve satır bölme', () => {
  it('örnek cümlede kelimeyi vurgular', () => {
    expect(highlight("I'll put the kettle on.", 'kettle')).toEqual([
      { text: "I'll put the ", strong: false },
      { text: 'kettle', strong: true },
      { text: ' on.', strong: false },
    ]);
    expect(highlight('Kettle first.', 'kettle')[0]).toEqual({ text: 'Kettle', strong: true });
    expect(highlight('a tablespoon', 'spoon')).toEqual([{ text: 'a tablespoon', strong: false }]);
  });

  it('satırları sözcük sınırından böler, vurguyu korur, satır sonu boşluğu atar', () => {
    const lines = wrapSpans(highlight('one two kettle three', 'kettle'), 10, (t) => t.length);
    expect(lines.map((l) => l.map((s) => s.text).join(''))).toEqual(['one two', 'kettle', 'three']);
    expect(lines[1]).toEqual([{ text: 'kettle', strong: true }]);
  });
});

describe('yerleşim', () => {
  const W = 1179;
  const H = 2556;

  for (const mode of ['photo', 'text'] as const) {
    it(`${mode}: metin saat ve düğme bölgelerinin dışında, kenar boşluklarının içinde`, () => {
      const layout = buildLayout(content(), mode, W, H, measure);
      const text = layout.lines.filter((l) => !lineText(l).startsWith('Fotoğraf'));
      for (const l of text) {
        expect(l.y - l.size).toBeGreaterThanOrEqual(H * TOP_RESERVE);
        expect(l.y).toBeLessThanOrEqual(H * (1 - BOTTOM_RESERVE));
        const w = l.spans.reduce((s, sp) => s + measure(sp.text, l.size, sp.strong ? 700 : l.weight, l.italic), 0);
        const left = l.align === 'center' ? l.x - w / 2 : l.x;
        expect(left).toBeGreaterThanOrEqual(W * 0.08 - 1);
        expect(left + w).toBeLessThanOrEqual(W * 0.92 + 1);
      }
      // Satırlar yukarıdan aşağı sıralı ve üst üste binmiyor.
      for (let i = 1; i < text.length; i++) expect(text[i]!.y).toBeGreaterThan(text[i - 1]!.y);
    });
  }

  it('fotoğraflı tasarımda kelime, anlam, cümle ve atıf yer alır; kelime vurgulanır', () => {
    const layout = buildLayout(content(), 'photo', W, H, measure);
    const texts = layout.lines.map(lineText);
    expect(texts[0]).toBe('kettle');
    expect(texts).toContain('noun · /ˈketl/');
    expect(texts).toContain('su ısıtıcısı, çaydanlık');
    expect(texts.at(-1)).toBe('Fotoğraf: Ada Yılmaz · Pexels');
    expect(layout.lines.some((l) => l.spans.some((s) => s.strong && s.text === 'kettle'))).toBe(true);
    // Atıf altta, düğmelerin arasında (ortada) küçük yazıyla.
    const credit = layout.lines.at(-1)!;
    expect(credit.y).toBeGreaterThan(H * (1 - BOTTOM_RESERVE));
    expect(credit.y).toBeLessThan(H);
    expect(credit.align).toBe('center');
  });

  it('sade tasarımda atıf yok, cümle önce gelir', () => {
    const layout = buildLayout(content({ credit: null }), 'text', W, H, measure);
    const texts = layout.lines.map(lineText);
    expect(texts.join(' ')).toContain("I'll put the kettle on");
    expect(texts.some((t) => t.startsWith('Fotoğraf'))).toBe(false);
    expect(layout.lines[0]!.align).toBe('center');
  });

  it('uzun kelimeler tek satıra sığacak kadar küçülür', () => {
    const short = buildLayout(content(), 'photo', W, H, measure).lines[0]!;
    const long = buildLayout(content({ word: 'gentrification' }), 'photo', W, H, measure).lines[0]!;
    expect(lineText(long)).toBe('gentrification');
    expect(long.size).toBeLessThan(short.size);
    expect(measure('gentrification', long.size, 700, false)).toBeLessThanOrEqual(W * 0.84);
  });

  it('listedeki her kelime iki tasarımda da ekrana sığar', () => {
    for (const w of WORDS) {
      const c = content({ word: w.word, pos: w.pos, ipa: w.ipa, tr: w.tr, example: w.example, exampleTr: w.example_tr });
      for (const mode of ['photo', 'text'] as const) {
        const layout = buildLayout(c, mode, W, H, measure);
        const body = layout.lines.filter((l) => !lineText(l).startsWith('Fotoğraf'));
        expect(body.at(-1)!.y, `${w.id} ${mode}`).toBeLessThanOrEqual(H * (1 - BOTTOM_RESERVE));
        expect(body[0]!.y - body[0]!.size, `${w.id} ${mode}`).toBeGreaterThanOrEqual(H * TOP_RESERVE);
      }
    }
  });
});
