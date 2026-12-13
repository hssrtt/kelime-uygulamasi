import type { Word } from '../data/types';
import type { AppDatabase } from '../db/db';
import type { LegacyWordImage, SavedPhoto, SearchCursor, VisualMode, WordVisual } from '../db/schema';
import { downloadPhoto, searchPhotos, type PhotoResult, type SearchError } from './imageSearch';

/**
 * Somut olmayan kelimeler için fotoğraf yerine sade tasarım (feedback 4.2):
 * isimlerde fotoğraf aranır; fiil, sıfat ve zarflarda kelime örnek cümle içinde gösterilir.
 * Kullanıcı her kelimede bunu değiştirebilir.
 */
export function defaultMode(word: Pick<Word, 'pos'>): VisualMode {
  return word.pos === 'noun' ? 'photo' : 'text';
}

export const START_CURSOR: SearchCursor = { page: 1, index: 0 };

export function emptyVisual(word: Pick<Word, 'id' | 'pos'>, now = Date.now()): WordVisual {
  return { wordId: word.id, mode: defaultMode(word), photo: null, cursor: { ...START_CURSOR }, savedAt: now };
}

/** Kayıttan okunan değeri bugünkü biçime getirir; eski biçimi (LegacyWordImage) kaybetmeden çevirir. */
export function normalizeVisual(raw: unknown): WordVisual | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<WordVisual> & Partial<LegacyWordImage>;
  if (typeof r.wordId !== 'string') return null;
  if (r.mode === 'photo' || r.mode === 'text') {
    return {
      wordId: r.wordId,
      mode: r.mode,
      photo: r.photo ?? null,
      cursor: r.cursor ?? { ...START_CURSOR },
      savedAt: r.savedAt ?? 0,
    };
  }
  if (r.blob instanceof Blob) {
    return {
      wordId: r.wordId,
      mode: 'photo',
      photo: {
        id: 0,
        blob: r.blob,
        avgColor: '#5A6066',
        photographer: r.photographer ?? '',
        photographerUrl: r.photographerUrl ?? '',
        source: 'pexels',
        sourceUrl: r.sourceUrl ?? '',
      },
      cursor: { ...START_CURSOR },
      savedAt: r.savedAt ?? 0,
    };
  }
  return null;
}

/** Fotoğraf açıklamasında kelimenin kendisi geçiyor mu (ör. "kettle" için "A kettle on a stove"). */
function mentions(photo: PhotoResult, word: string): boolean {
  const re = new RegExp(`(?<![\\p{L}])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'iu');
  return re.test(photo.alt);
}

/**
 * Arama sonuçlarını en uygundan başlayarak sıralar: açıklamasında kelime geçen fotoğraflar öne alınır,
 * kendi aralarında Pexels'in sırası korunur.
 */
export function rankPhotos(photos: PhotoResult[], word: string): PhotoResult[] {
  return photos
    .map((p, i) => ({ p, i, hit: mentions(p, word) }))
    .sort((a, b) => Number(b.hit) - Number(a.hit) || a.i - b.i)
    .map((x) => x.p);
}

/** Bir kelime için kullanılacak arama terimi. */
export function searchQuery(word: Pick<Word, 'word'>): string {
  return word.word;
}

export interface FoundPhoto {
  photo: SavedPhoto;
  /** Bir sonraki "Başka görsel" isteğinin başlayacağı konum. */
  next: SearchCursor;
}

export type FindResult = { ok: true; found: FoundPhoto } | { ok: false; error: SearchError | 'no_results' };

interface FindDeps {
  search?: typeof searchPhotos;
  download?: typeof downloadPhoto;
}

const MAX_ATTEMPTS = 4;

/**
 * `cursor` konumundan başlayarak indirilebilen ilk fotoğrafı bulur. Sayfa biterse sonraki sayfaya,
 * sonuçlar biterse başa döner. `skipId`, ekrandaki fotoğrafın yeniden seçilmesini önler.
 */
export async function findPhoto(
  word: Pick<Word, 'word'>,
  cursor: SearchCursor,
  skipId: number | null = null,
  deps: FindDeps = {},
): Promise<FindResult> {
  const search = deps.search ?? searchPhotos;
  const download = deps.download ?? downloadPhoto;
  const query = searchQuery(word);
  let page = cursor.page;
  let index = cursor.index;
  let wrapped = page === 1 && index === 0;
  let attempts = 0;

  for (let guard = 0; guard < 10; guard++) {
    const res = await search(query, page);
    if (!res.ok) return res;
    const ranked = rankPhotos(res.data.photos, word.word);
    if (index >= ranked.length) {
      if (res.data.hasMore && ranked.length > 0) {
        page += 1;
      } else if (!wrapped) {
        page = 1;
        wrapped = true;
      } else {
        return { ok: false, error: 'no_results' };
      }
      index = 0;
      continue;
    }
    for (; index < ranked.length; index++) {
      const candidate = ranked[index]!;
      if (candidate.id === skipId) continue;
      if (++attempts > MAX_ATTEMPTS) return { ok: false, error: 'upstream' };
      const blob = await download(candidate);
      if (!blob) continue;
      return {
        ok: true,
        found: {
          photo: {
            id: candidate.id,
            blob,
            avgColor: candidate.avgColor,
            photographer: candidate.photographer,
            photographerUrl: candidate.photographerUrl,
            source: 'pexels',
            sourceUrl: candidate.pageUrl,
          },
          next: { page, index: index + 1 },
        },
      };
    }
  }
  return { ok: false, error: 'no_results' };
}

export async function loadVisual(db: AppDatabase, wordId: string): Promise<WordVisual | null> {
  return normalizeVisual(await db.get('images', wordId));
}

export async function saveVisual(db: AppDatabase, visual: WordVisual): Promise<void> {
  await db.put('images', visual);
}
