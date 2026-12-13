import { LEVELS, type Topic, type Word } from './types';

const FIELDS = ['id', 'word', 'pos', 'ipa', 'tr', 'definition', 'example', 'example_tr', 'level', 'topic'] as const;

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Kelimenin metinde bütün kelime olarak kaç kez geçtiğini sayar (büyük/küçük harf duyarsız). */
export function countWord(text: string, word: string): number {
  const re = new RegExp(`(?<![\\p{L}'])${escapeRe(word)}(?![\\p{L}])`, 'giu');
  return text.match(re)?.length ?? 0;
}

/** Kelime listesini PRD 4. bölümdeki kurallara göre denetler; bulunan sorunları döner. */
export function validateWords(words: Word[], topics: Topic[]): string[] {
  const errors: string[] = [];
  const topicIds = new Set(topics.map((t) => t.id));
  const ids = new Set<string>();
  const wordPos = new Set<string>();

  for (const w of words) {
    const at = `${w.id ?? '?'}`;
    for (const f of FIELDS) {
      const v = (w as unknown as Record<string, unknown>)[f];
      if (typeof v !== 'string' || v.trim() === '') errors.push(`${at}: "${f}" alanı boş`);
    }
    if (ids.has(w.id)) errors.push(`${at}: kimlik tekrar ediyor`);
    ids.add(w.id);
    const key = `${w.word.toLowerCase()}|${w.pos}`;
    if (wordPos.has(key)) errors.push(`${at}: "${w.word}" (${w.pos}) listede iki kez var`);
    wordPos.add(key);
    if (!(LEVELS as readonly string[]).includes(w.level)) errors.push(`${at}: geçersiz seviye ${w.level}`);
    if (!topicIds.has(w.topic)) errors.push(`${at}: bilinmeyen konu ${w.topic}`);
    if (!/^\/.+\/$/.test(w.ipa)) errors.push(`${at}: IPA "/.../" biçiminde değil`);
    if (w.tr.replace(/\([^)]*\)/g, '').split(',').length > 2) errors.push(`${at}: Türkçe anlam 2'den fazla`);
    const inEx = countWord(w.example, w.word);
    if (inEx !== 1) errors.push(`${at}: kelime örnek cümlede ${inEx} kez geçiyor (1 olmalı)`);
    if (countWord(w.definition, w.word) > 0) errors.push(`${at}: tanım kelimenin kendisini içeriyor`);
  }
  return errors;
}
