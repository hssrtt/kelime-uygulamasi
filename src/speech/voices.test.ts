import { describe, expect, it } from 'vitest';
import { voice } from '../test/fakeSpeech';
import { chooseVoice, detectPlatform, rankVoices } from './voices';

describe('ses seçimi', () => {
  it('İngilizce olmayan sesleri eler', () => {
    expect(rankVoices([voice('Yelda', 'tr-TR'), voice('Anna', 'de-DE')])).toEqual([]);
  });

  it('çevrimdışı ve doğal en-GB/en-US sesleri öne alır, eğlence seslerini geriye atar', () => {
    const ranked = rankVoices([
      voice('Zarvox', 'en-US'),
      voice('Google UK English Female', 'en-GB', false),
      voice('Karen', 'en-AU'),
      voice('Daniel (Enhanced)', 'en-GB'),
      voice('Samantha', 'en-US'),
    ]).map((v) => v.name);
    expect(ranked[0]).toBe('Daniel (Enhanced)');
    expect(ranked.indexOf('Samantha')).toBeLessThan(ranked.indexOf('Karen'));
    expect(ranked.at(-1)).toBe('Zarvox');
  });

  it('alt çizgili dil kodlarını da tanır (Android)', () => {
    expect(rankVoices([voice('x', 'en_GB')])).toHaveLength(1);
  });

  it('kullanıcının seçtiği ses varsa onu, yoksa en iyisini seçer', () => {
    const vs = [voice('Daniel', 'en-GB'), voice('Samantha', 'en-US')];
    expect(chooseVoice(vs, 'Samantha-en-US')?.name).toBe('Samantha');
    expect(chooseVoice(vs, 'silinmiş')?.name).toBe('Daniel');
    expect(chooseVoice([voice('Yelda', 'tr-TR')], null)).toBeNull();
  });

  it('platformu tanır', () => {
    expect(detectPlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8)')).toBe('android');
    expect(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBe('ios');
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe('ios');
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe('other');
  });
});
