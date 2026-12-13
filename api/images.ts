/**
 * Görsel arama sunucu fonksiyonu (Vercel): GET /api/images
 *
 * - `?q=<arama>&page=<n>`: Pexels'te dikey fotoğraf arar, sade bir liste döner.
 * - `?photo=<adres>`: Pexels görselini aynı kaynaktan (same-origin) aktarır. Tarayıcı
 *   görseli doğrudan alamazsa (CORS) istemci bu yolu kullanır; canvas'a çizebilmek için gerekir.
 *
 * Pexels API anahtarı yalnızca sunucu ortam değişkeninde (PEXELS_API_KEY) durur; istemciye hiç gitmez.
 * Dosya kendi başına çalışır (başka dosya içe aktarmaz) ki Vercel ve Vite geliştirme sunucusu
 * aynı kodu kullanabilsin.
 */

export interface PhotoResult {
  id: number;
  /** Duvar kağıdı için büyük, dikey kırpılmış görsel. */
  src: string;
  /** Önizleme için küçük görsel. */
  thumb: string;
  width: number;
  height: number;
  avgColor: string;
  alt: string;
  photographer: string;
  photographerUrl: string;
  /** Fotoğrafın Pexels sayfası (atıf bağlantısı). */
  pageUrl: string;
}

export interface SearchResponse {
  photos: PhotoResult[];
  page: number;
  hasMore: boolean;
}

export type ErrorCode = 'bad_request' | 'not_configured' | 'rate_limited' | 'upstream' | 'method';

export interface Deps {
  apiKey: string | undefined;
  fetchImpl: typeof fetch;
}

export const PER_PAGE = 15;
const MAX_QUERY = 60;
const MAX_PAGE = 20;
/** Telefon ekranlarının çoğunu karşılayan dikey boyut (iPhone Pro Max 1290×2796). */
const WALLPAPER_W = 1290;
const WALLPAPER_H = 2796;
const PHOTO_HOST = 'images.pexels.com';

interface PexelsPhoto {
  id: number;
  width: number;
  height: number;
  url: string;
  photographer: string;
  photographer_url: string;
  avg_color: string | null;
  alt: string | null;
  src: { original: string; medium: string };
}

interface PexelsSearch {
  page: number;
  per_page: number;
  photos: PexelsPhoto[];
  next_page?: string;
}

function json(body: unknown, status = 200, cache = 'no-store'): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache },
  });
}

function fail(code: ErrorCode, status: number): Response {
  return json({ error: code }, status);
}

/** Arama terimi: harf, boşluk, kesme işareti ve tire; en fazla 60 karakter. */
export function cleanQuery(raw: string | null): string | null {
  if (!raw) return null;
  const q = raw.trim().replace(/\s+/g, ' ');
  if (q.length === 0 || q.length > MAX_QUERY) return null;
  if (!/^[\p{L}][\p{L} '\-]*$/u.test(q)) return null;
  return q;
}

export function cleanPage(raw: string | null): number | null {
  if (raw === null) return 1;
  if (!/^\d{1,2}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 1 && n <= MAX_PAGE ? n : null;
}

/** Yalnızca Pexels görsel sunucusundaki https adresleri aktarılır (açık vekil olmasın diye). */
export function isPexelsPhotoUrl(raw: string | null): raw is string {
  if (!raw) return false;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' && u.hostname === PHOTO_HOST && u.pathname.startsWith('/photos/');
  } catch {
    return false;
  }
}

function sized(original: string, w: number, h: number): string {
  const u = new URL(original);
  u.search = '';
  u.searchParams.set('auto', 'compress');
  u.searchParams.set('cs', 'tinysrgb');
  u.searchParams.set('fit', 'crop');
  u.searchParams.set('w', String(w));
  u.searchParams.set('h', String(h));
  return u.toString();
}

export function toResult(p: PexelsPhoto): PhotoResult {
  return {
    id: p.id,
    src: sized(p.src.original, WALLPAPER_W, WALLPAPER_H),
    thumb: p.src.medium,
    width: p.width,
    height: p.height,
    avgColor: p.avg_color ?? '#5A6066',
    alt: p.alt ?? '',
    photographer: p.photographer,
    photographerUrl: p.photographer_url,
    pageUrl: p.url,
  };
}

async function search(q: string, page: number, deps: Deps & { apiKey: string }): Promise<Response> {
  const url = new URL('https://api.pexels.com/v1/search');
  url.searchParams.set('query', q);
  url.searchParams.set('page', String(page));
  url.searchParams.set('per_page', String(PER_PAGE));
  url.searchParams.set('orientation', 'portrait');
  let res: Response;
  try {
    res = await deps.fetchImpl(url, { headers: { Authorization: deps.apiKey } });
  } catch {
    return fail('upstream', 502);
  }
  if (res.status === 429) return fail('rate_limited', 429);
  if (!res.ok) return fail('upstream', 502);
  const data = (await res.json()) as PexelsSearch;
  const body: SearchResponse = {
    photos: (data.photos ?? []).map(toResult),
    page: data.page ?? page,
    hasMore: Boolean(data.next_page),
  };
  // Aynı arama bir gün boyunca CDN önbelleğinden döner: Pexels kotası korunur.
  return json(body, 200, 'public, max-age=3600, s-maxage=86400');
}

async function relayPhoto(photoUrl: string, deps: Deps): Promise<Response> {
  let res: Response;
  try {
    res = await deps.fetchImpl(photoUrl);
  } catch {
    return fail('upstream', 502);
  }
  const type = res.headers.get('content-type') ?? '';
  if (!res.ok || !type.startsWith('image/')) return fail('upstream', 502);
  return new Response(res.body, {
    status: 200,
    headers: { 'content-type': type, 'cache-control': 'public, max-age=86400, s-maxage=604800' },
  });
}

/** İstek işleyicinin ortamdan bağımsız çekirdeği; testler ve geliştirme sunucusu bunu çağırır. */
export async function handleImages(request: Request, deps: Deps): Promise<Response> {
  if (request.method !== 'GET') return fail('method', 405);
  const params = new URL(request.url).searchParams;

  if (params.has('photo')) {
    const photo = params.get('photo');
    return isPexelsPhotoUrl(photo) ? relayPhoto(photo, deps) : fail('bad_request', 400);
  }

  const q = cleanQuery(params.get('q'));
  const page = cleanPage(params.get('page'));
  if (!q || !page) return fail('bad_request', 400);
  if (!deps.apiKey) return fail('not_configured', 503);
  return search(q, page, { ...deps, apiKey: deps.apiKey });
}

function envKey(): string | undefined {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return proc?.env?.PEXELS_API_KEY || undefined;
}

/** Vercel giriş noktası. */
export function GET(request: Request): Promise<Response> {
  return handleImages(request, { apiKey: envKey(), fetchImpl: fetch });
}
