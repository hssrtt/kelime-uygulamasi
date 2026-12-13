import { describe, expect, it } from 'vitest';
import { WORDS } from '../data/words';
import type { SavedPhoto } from '../db/schema';
import { effectiveMode, noticeFor, toContent, wallpaperFileName } from './content';

const word = WORDS.find((w) => w.pos === 'noun')!;
const photo: SavedPhoto = {
  id: 1,
  blob: new Blob(['x']),
  avgColor: '#000',
  photographer: 'Ada Yılmaz',
  photographerUrl: 'https://www.pexels.com/@ada',
  source: 'pexels',
  sourceUrl: 'https://www.pexels.com/photo/1/',
};

describe('duvar kağıdı içeriği', () => {
  it('kelime alanlarını taşır; atıf yalnızca fotoğraf varken eklenir', () => {
    const c = toContent(word, photo);
    expect(c).toMatchObject({ word: word.word, ipa: word.ipa, tr: word.tr, example: word.example, exampleTr: word.example_tr });
    expect(c.credit).toBe('Fotoğraf: Ada Yılmaz · Pexels');
    expect(toContent(word, null).credit).toBeNull();
  });

  it('fotoğraf yoksa sade tasarıma düşer', () => {
    expect(effectiveMode('photo', photo)).toBe('photo');
    expect(effectiveMode('photo', null)).toBe('text');
    expect(effectiveMode('text', photo)).toBe('text');
  });

  it('dosya adı kelimeden ve tasarımdan oluşur', () => {
    expect(wallpaperFileName({ word: 'Kettle' }, 'photo')).toBe('kelime-kettle.jpg');
    expect(wallpaperFileName({ word: "word-of-mouth" }, 'text')).toBe('kelime-word-of-mouth.png');
    expect(wallpaperFileName({ word: '???' }, 'text')).toBe('kelime-kelime.png');
  });

  it('bilinmeyen hata kodları genel mesaja çevrilir', () => {
    expect(noticeFor('offline')).toBe('offline');
    expect(noticeFor('no_results')).toBe('no_results');
    expect(noticeFor('upstream')).toBe('failed');
    expect(noticeFor('bad_request')).toBe('failed');
  });
});
