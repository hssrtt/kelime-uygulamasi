import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import { openAppDB } from '../db/db';
import { resetAll } from '../db/repository';
import type { WordVisual } from '../db/schema';
import type { PhotoResult, SearchOutcome } from './imageSearch';
import {
  defaultMode,
  emptyVisual,
  findPhoto,
  loadVisual,
  normalizeVisual,
  rankPhotos,
  saveVisual,
} from './wordVisuals';

let n = 0;
const freshDB = () => openAppDB(`visual-test-${++n}`);

const photo = (id: number, alt = ''): PhotoResult => ({
  id,
  src: `https://images.pexels.com/photos/${id}/a.jpeg`,
  thumb: `https://images.pexels.com/photos/${id}/a.jpeg?h=350`,
  width: 1,
  height: 2,
  avgColor: '#112233',
  alt,
  photographer: `Foto ${id}`,
  photographerUrl: `https://www.pexels.com/@p${id}`,
  pageUrl: `https://www.pexels.com/photo/${id}/`,
});

/** Sayfa sayfa sahte arama sonucu üretir. */
function fakeSearch(pages: PhotoResult[][]) {
  return vi.fn(async (_q: string, page = 1): Promise<SearchOutcome> => ({
    ok: true,
    data: { photos: pages[page - 1] ?? [], page, hasMore: page < pages.length },
  }));
}

const okDownload = vi.fn(async () => new Blob(['x'], { type: 'image/jpeg' }));
const kettle = { word: 'kettle' };

describe('görsel türü', () => {
  it('isimlerde fotoğraf, diğerlerinde sade tasarım', () => {
    expect(defaultMode({ pos: 'noun' })).toBe('photo');
    expect(defaultMode({ pos: 'verb' })).toBe('text');
    expect(defaultMode({ pos: 'adjective' })).toBe('text');
    expect(defaultMode({ pos: 'adverb' })).toBe('text');
  });
});

describe('fotoğraf sıralama', () => {
  it('açıklamasında kelime geçenleri öne alır, sırayı korur', () => {
    const ranked = rankPhotos([photo(1, 'A cup of tea'), photo(2, 'Kettle on a stove'), photo(3), photo(4, 'old kettles')], 'kettle');
    expect(ranked.map((p) => p.id)).toEqual([2, 4, 1, 3]);
  });

  it('kelimenin başka bir kelimenin içinde geçmesini saymaz', () => {
    const ranked = rankPhotos([photo(1, 'a spoon'), photo(2, 'tablespoon of oil')], 'spoon');
    expect(ranked.map((p) => p.id)).toEqual([1, 2]);
  });
});

describe('findPhoto', () => {
  it('en uygun fotoğrafı bulur ve sonraki konumu döner', async () => {
    const search = fakeSearch([[photo(1), photo(2, 'a kettle')]]);
    const r = await findPhoto(kettle, { page: 1, index: 0 }, null, { search, download: okDownload });
    expect(r.ok && r.found.photo.id).toBe(2);
    expect(r.ok && r.found.next).toEqual({ page: 1, index: 1 });
    expect(r.ok && r.found.photo).toMatchObject({ photographer: 'Foto 2', sourceUrl: 'https://www.pexels.com/photo/2/', source: 'pexels' });
  });

  it('"Başka görsel": ekrandakini atlar, sayfa bitince sonraki sayfaya geçer', async () => {
    const search = fakeSearch([[photo(1), photo(2)], [photo(3)]]);
    const deps = { search, download: okDownload };
    const second = await findPhoto(kettle, { page: 1, index: 1 }, 1, deps);
    expect(second.ok && second.found.photo.id).toBe(2);
    const third = await findPhoto(kettle, second.ok ? second.found.next : { page: 1, index: 0 }, 2, deps);
    expect(third.ok && third.found.photo.id).toBe(3);
    expect(third.ok && third.found.next).toEqual({ page: 2, index: 1 });
  });

  it('sonuçlar bitince başa döner, ekrandakini yeniden seçmez', async () => {
    const search = fakeSearch([[photo(1), photo(2)]]);
    const r = await findPhoto(kettle, { page: 1, index: 2 }, 2, { search, download: okDownload });
    expect(r.ok && r.found.photo.id).toBe(1);
  });

  it('tek fotoğraf varsa ve o zaten ekrandaysa "no_results" döner', async () => {
    const search = fakeSearch([[photo(1)]]);
    const r = await findPhoto(kettle, { page: 1, index: 1 }, 1, { search, download: okDownload });
    expect(r).toEqual({ ok: false, error: 'no_results' });
  });

  it('indirilemeyen fotoğrafı atlar', async () => {
    const search = fakeSearch([[photo(1), photo(2)]]);
    const download = vi.fn(async (p: PhotoResult) => (p.id === 1 ? null : new Blob(['x'], { type: 'image/jpeg' })));
    const r = await findPhoto(kettle, { page: 1, index: 0 }, null, { search, download });
    expect(r.ok && r.found.photo.id).toBe(2);
  });

  it('arama hatasını olduğu gibi iletir', async () => {
    const search = vi.fn(async (): Promise<SearchOutcome> => ({ ok: false, error: 'offline' }));
    expect(await findPhoto(kettle, { page: 1, index: 0 }, null, { search, download: okDownload })).toEqual({
      ok: false,
      error: 'offline',
    });
  });

  it('hiç sonuç yoksa "no_results" döner', async () => {
    const search = fakeSearch([[]]);
    expect(await findPhoto(kettle, { page: 1, index: 0 }, null, { search, download: okDownload })).toEqual({
      ok: false,
      error: 'no_results',
    });
  });
});

describe('kayıt', () => {
  it('eski biçimdeki görsel kaydını veri kaybetmeden yeni biçime çevirir', () => {
    const blob = new Blob(['x'], { type: 'image/jpeg' });
    const legacy = {
      wordId: 'home.kettle',
      blob,
      photographer: 'Ada',
      photographerUrl: 'https://www.pexels.com/@ada',
      source: 'pexels',
      sourceUrl: 'https://www.pexels.com/photo/9/',
      savedAt: 5,
    };
    expect(normalizeVisual(legacy)).toEqual({
      wordId: 'home.kettle',
      mode: 'photo',
      photo: {
        id: 0,
        blob,
        avgColor: '#5A6066',
        photographer: 'Ada',
        photographerUrl: 'https://www.pexels.com/@ada',
        source: 'pexels',
        sourceUrl: 'https://www.pexels.com/photo/9/',
      },
      cursor: { page: 1, index: 0 },
      savedAt: 5,
    });
    expect(normalizeVisual(undefined)).toBeNull();
    expect(normalizeVisual({ foo: 1 })).toBeNull();
  });

  it('kelime görselini kaydeder, okur ve sıfırlamada siler', async () => {
    const db = await freshDB();
    expect(await loadVisual(db, 'food.kettle')).toBeNull();
    const visual: WordVisual = { ...emptyVisual({ id: 'food.kettle', pos: 'noun' }, 7), mode: 'text', cursor: { page: 2, index: 3 } };
    await saveVisual(db, visual);
    expect(await loadVisual(db, 'food.kettle')).toEqual(visual);
    await resetAll(db);
    expect(await loadVisual(db, 'food.kettle')).toBeNull();
  });
});
