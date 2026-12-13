import type { ErrorCode, PhotoResult, SearchResponse } from '../../api/images.ts';

export type { PhotoResult, SearchResponse };

export type SearchError = ErrorCode | 'offline';

export type SearchOutcome = { ok: true; data: SearchResponse } | { ok: false; error: SearchError };

const ENDPOINT = '/api/images';

/** Sunucu fonksiyonu üzerinden Pexels'te arama yapar. Hata fırlatmaz; sonucu tür olarak döner. */
export async function searchPhotos(query: string, page = 1, fetchImpl: typeof fetch = fetch): Promise<SearchOutcome> {
  const url = `${ENDPOINT}?q=${encodeURIComponent(query)}&page=${page}`;
  let res: Response;
  try {
    res = await fetchImpl(url);
  } catch {
    return { ok: false, error: 'offline' };
  }
  if (res.ok) {
    try {
      return { ok: true, data: (await res.json()) as SearchResponse };
    } catch {
      return { ok: false, error: 'upstream' };
    }
  }
  try {
    const body = (await res.json()) as { error?: ErrorCode };
    return { ok: false, error: body.error ?? 'upstream' };
  } catch {
    return { ok: false, error: 'upstream' };
  }
}

/**
 * Görseli Blob olarak indirir: önce doğrudan Pexels'ten, olmazsa (CORS vb.) aynı kaynaktaki
 * aktarma yolundan. Blob, IndexedDB'ye kaydedilip çevrimdışı ve canvas'ta kullanılır.
 */
export async function downloadPhoto(photo: PhotoResult, fetchImpl: typeof fetch = fetch): Promise<Blob | null> {
  const attempts = [photo.src, `${ENDPOINT}?photo=${encodeURIComponent(photo.src)}`];
  for (const url of attempts) {
    try {
      const res = await fetchImpl(url, url === photo.src ? { mode: 'cors' } : undefined);
      if (!res.ok) continue;
      const blob = await res.blob();
      // Bazı ortamlarda Blob türü boş gelir; o zaman yanıt başlığına bakılır.
      const type = blob.type || res.headers.get('content-type') || '';
      if (type.startsWith('image/')) return blob.type ? blob : new Blob([blob], { type });
    } catch {
      // sıradaki yolu dene
    }
  }
  return null;
}
