import type { Word } from '../data/types';
import type { SavedPhoto, VisualMode } from '../db/schema';
import { strings } from '../i18n/strings';
import type { WallpaperContent } from './layout';

/** Kelime kaydını duvar kağıdına yazılacak içeriğe çevirir. Atıf yalnızca fotoğraf kullanılıyorsa eklenir. */
export function toContent(word: Word, photo: SavedPhoto | null): WallpaperContent {
  return {
    word: word.word,
    pos: word.pos,
    ipa: word.ipa,
    tr: word.tr,
    example: word.example,
    exampleTr: word.example_tr,
    credit: photo?.photographer ? strings.wallpaper.credit(photo.photographer) : null,
  };
}

/** Gerçekte çizilecek tasarım: fotoğraf yoksa sade tasarıma düşülür. */
export function effectiveMode(mode: VisualMode, photo: SavedPhoto | null): VisualMode {
  return mode === 'photo' && photo ? 'photo' : 'text';
}

/** Paylaşılacak dosyanın adı: kelime + uzantı (fotoğraflıda JPEG, sadede PNG). */
export function wallpaperFileName(word: Pick<Word, 'word'>, mode: VisualMode): string {
  const slug = word.word.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'kelime';
  return `kelime-${slug}.${mode === 'photo' ? 'jpg' : 'png'}`;
}

/** Arama hatasını kullanıcıya gösterilecek metnin anahtarına indirger. */
export type NoticeKey = keyof typeof strings.wallpaper.errors;
export function noticeFor(error: string): NoticeKey {
  switch (error) {
    case 'offline':
    case 'not_configured':
    case 'rate_limited':
    case 'no_results':
      return error;
    default:
      return 'failed';
  }
}
