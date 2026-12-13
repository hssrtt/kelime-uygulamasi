import { describe, expect, it } from 'vitest';
import vercel from '../../vercel.json' with { type: 'json' };

const headersFor = (source: string) =>
  Object.fromEntries((vercel.headers.find((h) => h.source === source)?.headers ?? []).map((h) => [h.key, h.value]));

describe('Vercel yayın ayarları', () => {
  it('derleme çıktısı dist; ortam değişkeni (anahtar) dosyaya yazılmamış', () => {
    expect(vercel.outputDirectory).toBe('dist');
    expect(vercel.buildCommand).toBe('npm run build');
    expect(JSON.stringify(vercel)).not.toMatch(/PEXELS_API_KEY|"env"/);
  });

  it('service worker ve giriş sayfası önbelleğe alınmaz: yeni sürüm hemen bulunur', () => {
    expect(headersFor('/sw.js')['Cache-Control']).toBe('no-cache');
    expect(headersFor('/')['Cache-Control']).toBe('no-cache');
    expect(headersFor('/index.html')['Cache-Control']).toBe('no-cache');
    expect(headersFor('/manifest.webmanifest')['Content-Type']).toBe('application/manifest+json');
    // Dosya adı içerik özetli olduğu için uzun süre önbellekte kalabilir.
    expect(headersFor('/assets/(.*)')['Cache-Control']).toContain('immutable');
  });

  it('güvenlik politikası: satır içi betik yok, yalnızca Pexels görsellerine bağlanılır', () => {
    const csp = headersFor('/(.*)')['Content-Security-Policy']!;
    const directive = (name: string) => csp.split(';').map((d) => d.trim()).find((d) => d.startsWith(`${name} `));
    expect(directive('script-src')).toBe("script-src 'self'");
    expect(directive('connect-src')).toBe("connect-src 'self' https://images.pexels.com");
    expect(directive('img-src')).toContain('blob:');
    expect(directive('frame-ancestors')).toBe("frame-ancestors 'none'");
  });
});
