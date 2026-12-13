import { describe, expect, it, vi } from 'vitest';
import { cleanPage, cleanQuery, handleImages, isPexelsPhotoUrl, PER_PAGE } from '../../api/images.ts';
import { downloadPhoto, searchPhotos, type PhotoResult } from './imageSearch';

const pexelsPhoto = {
  id: 42,
  width: 3000,
  height: 4500,
  url: 'https://www.pexels.com/photo/kettle-42/',
  photographer: 'Ada Yılmaz',
  photographer_url: 'https://www.pexels.com/@ada',
  avg_color: '#887766',
  alt: 'A kettle on a stove',
  src: {
    original: 'https://images.pexels.com/photos/42/pexels-photo-42.jpeg',
    medium: 'https://images.pexels.com/photos/42/pexels-photo-42.jpeg?h=350',
  },
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function req(query: string, method = 'GET'): Request {
  return new Request(`https://app.test/api/images${query}`, { method });
}

describe('api/images: girdi denetimi', () => {
  it('arama terimini temizler ve geçersizleri reddeder', () => {
    expect(cleanQuery('  hot   kettle ')).toBe('hot kettle');
    expect(cleanQuery("mother-in-law's")).toBe("mother-in-law's");
    expect(cleanQuery('çay')).toBe('çay');
    expect(cleanQuery('')).toBeNull();
    expect(cleanQuery(null)).toBeNull();
    expect(cleanQuery('a'.repeat(61))).toBeNull();
    expect(cleanQuery('<script>')).toBeNull();
    expect(cleanQuery('https://evil.test')).toBeNull();
  });

  it('sayfa numarası 1–20 arasında olmalı', () => {
    expect(cleanPage(null)).toBe(1);
    expect(cleanPage('3')).toBe(3);
    expect(cleanPage('0')).toBeNull();
    expect(cleanPage('21')).toBeNull();
    expect(cleanPage('2.5')).toBeNull();
  });

  it('yalnızca Pexels görsel adreslerini aktarır', () => {
    expect(isPexelsPhotoUrl('https://images.pexels.com/photos/1/a.jpeg?w=10')).toBe(true);
    expect(isPexelsPhotoUrl('http://images.pexels.com/photos/1/a.jpeg')).toBe(false);
    expect(isPexelsPhotoUrl('https://images.pexels.com.evil.test/photos/1/a.jpeg')).toBe(false);
    expect(isPexelsPhotoUrl('https://example.com/photos/1.jpeg')).toBe(false);
    expect(isPexelsPhotoUrl('not a url')).toBe(false);
  });
});

describe('api/images: arama', () => {
  it('anahtar yoksa Pexels çağrılmaz, "not_configured" döner', async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    const res = await handleImages(req('?q=kettle'), { apiKey: undefined, fetchImpl });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: 'not_configured' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('geçersiz istekleri reddeder', async () => {
    const deps = { apiKey: 'k', fetchImpl: vi.fn<typeof fetch>() };
    expect((await handleImages(req(''), deps)).status).toBe(400);
    expect((await handleImages(req('?q=kettle&page=99'), deps)).status).toBe(400);
    expect((await handleImages(req('?q=kettle', 'POST'), deps)).status).toBe(405);
    expect(deps.fetchImpl).not.toHaveBeenCalled();
  });

  it("Pexels'i anahtarla çağırır ve sonucu sadeleştirir", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      jsonResponse({ page: 2, per_page: PER_PAGE, photos: [pexelsPhoto], next_page: 'x' }),
    );
    const res = await handleImages(req('?q=kettle&page=2'), { apiKey: 'secret-key', fetchImpl });
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('s-maxage');

    const [url, init] = fetchImpl.mock.calls[0]!;
    const called = new URL(String(url));
    expect(called.origin + called.pathname).toBe('https://api.pexels.com/v1/search');
    expect(called.searchParams.get('query')).toBe('kettle');
    expect(called.searchParams.get('page')).toBe('2');
    expect(called.searchParams.get('orientation')).toBe('portrait');
    expect((init?.headers as Record<string, string>).Authorization).toBe('secret-key');

    const body = await res.json();
    expect(body.page).toBe(2);
    expect(body.hasMore).toBe(true);
    expect(body.photos[0]).toMatchObject({
      id: 42,
      thumb: pexelsPhoto.src.medium,
      photographer: 'Ada Yılmaz',
      photographerUrl: 'https://www.pexels.com/@ada',
      pageUrl: 'https://www.pexels.com/photo/kettle-42/',
      avgColor: '#887766',
    });
    const big = new URL(body.photos[0].src);
    expect(big.hostname).toBe('images.pexels.com');
    expect(big.searchParams.get('fit')).toBe('crop');
    expect(Number(big.searchParams.get('h'))).toBeGreaterThan(Number(big.searchParams.get('w')));
    // Anahtar yanıta sızmaz.
    expect(JSON.stringify(body)).not.toContain('secret-key');
  });

  it('kota dolarsa 429, Pexels hatasında 502 döner', async () => {
    const limited = await handleImages(req('?q=kettle'), {
      apiKey: 'k',
      fetchImpl: async () => jsonResponse({}, 429),
    });
    expect(limited.status).toBe(429);
    expect(await limited.json()).toEqual({ error: 'rate_limited' });

    const broken = await handleImages(req('?q=kettle'), { apiKey: 'k', fetchImpl: async () => jsonResponse({}, 500) });
    expect(broken.status).toBe(502);

    const down = await handleImages(req('?q=kettle'), {
      apiKey: 'k',
      fetchImpl: async () => {
        throw new TypeError('network');
      },
    });
    expect(down.status).toBe(502);
  });
});

describe('api/images: görsel aktarma', () => {
  const photoUrl = 'https://images.pexels.com/photos/42/a.jpeg?w=10';

  it('Pexels görselini aktarır; anahtar gerekmez', async () => {
    const fetchImpl = vi.fn<typeof fetch>(
      async () => new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/jpeg' } }),
    );
    const res = await handleImages(req(`?photo=${encodeURIComponent(photoUrl)}`), { apiKey: undefined, fetchImpl });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/jpeg');
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
    expect(String(fetchImpl.mock.calls[0]![0])).toBe(photoUrl);
  });

  it('başka adresleri ve görsel olmayan yanıtları reddeder', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response('<html>', { headers: { 'content-type': 'text/html' } }));
    const other = await handleImages(req('?photo=https%3A%2F%2Fexample.com%2Fx.jpg'), { apiKey: 'k', fetchImpl });
    expect(other.status).toBe(400);
    expect(fetchImpl).not.toHaveBeenCalled();

    const html = await handleImages(req(`?photo=${encodeURIComponent(photoUrl)}`), { apiKey: 'k', fetchImpl });
    expect(html.status).toBe(502);
  });
});

describe('istemci: searchPhotos / downloadPhoto', () => {
  const photo: PhotoResult = {
    id: 1,
    src: 'https://images.pexels.com/photos/1/a.jpeg?w=1290&h=2796',
    thumb: 'https://images.pexels.com/photos/1/a.jpeg?h=350',
    width: 1,
    height: 2,
    avgColor: '#000000',
    alt: '',
    photographer: 'P',
    photographerUrl: 'https://www.pexels.com/@p',
    pageUrl: 'https://www.pexels.com/photo/1/',
  };

  it('başarılı aramayı ve hata kodlarını döner', async () => {
    const ok = await searchPhotos('hot kettle', 2, async (url) => {
      expect(String(url)).toBe('/api/images?q=hot%20kettle&page=2');
      return jsonResponse({ photos: [photo], page: 2, hasMore: false });
    });
    expect(ok).toEqual({ ok: true, data: { photos: [photo], page: 2, hasMore: false } });

    expect(await searchPhotos('x', 1, async () => jsonResponse({ error: 'not_configured' }, 503))).toEqual({
      ok: false,
      error: 'not_configured',
    });
    expect(await searchPhotos('x', 1, async () => new Response('oops', { status: 500 }))).toEqual({
      ok: false,
      error: 'upstream',
    });
    expect(
      await searchPhotos('x', 1, async () => {
        throw new TypeError('Failed to fetch');
      }),
    ).toEqual({ ok: false, error: 'offline' });
  });

  it('doğrudan indirme olmazsa aktarma yolunu dener', async () => {
    const calls: string[] = [];
    const blob = await downloadPhoto(photo, async (url) => {
      calls.push(String(url));
      if (calls.length === 1) throw new TypeError('CORS');
      return new Response(new Uint8Array([9]), { headers: { 'content-type': 'image/jpeg' } });
    });
    expect(calls).toEqual([photo.src, `/api/images?photo=${encodeURIComponent(photo.src)}`]);
    expect(blob?.type).toBe('image/jpeg');
  });

  it('iki yol da olmazsa null döner', async () => {
    expect(await downloadPhoto(photo, async () => new Response('no', { status: 404 }))).toBeNull();
  });
});
