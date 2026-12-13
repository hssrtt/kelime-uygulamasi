/**
 * Prototipteki docs/words.js dosyasını uygulamanın JSON veri dosyalarına çevirir.
 * - A2 kelimeleri çıkarılır (feedback 3.2).
 * - Her kelimeye kalıcı bir kimlik verilir: "<konu>.<kelime>".
 * - legacy-ids.json: prototipteki sıra numarası → yeni kimlik (A2 için null).
 *   Prototip yedeklerini içe aktarırken kullanılır.
 *
 * Kullanım: node scripts/convert-words.ts
 *
 * DİKKAT: Tek seferlik bir dönüşümdür. Kelime listesi büyütüldükten sonra
 * (10. adım) çalıştırılırsa src/data altındaki eklenen kelimeleri siler.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

type Row = [string, string, string, string, string, string, string, string];

const src = readFileSync(new URL('../docs/words.js', import.meta.url), 'utf8');
const sandbox: { window: { TOPICS?: Record<string, [string, string]>; WORDS?: Record<string, Row[]> } } = {
  window: {},
};
runInNewContext(src, sandbox);
const { TOPICS, WORDS } = sandbox.window;
if (!TOPICS || !WORDS) throw new Error('words.js okunamadı');

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const byLevel: Record<string, unknown[]> = { B1: [], B2: [], C1: [] };
const legacy: (string | null)[] = [];
const used = new Set<string>();

for (const [topic, rows] of Object.entries(WORDS)) {
  for (const [word, pos, ipa, tr, definition, example, example_tr, level] of rows) {
    if (level === 'A2') {
      legacy.push(null);
      continue;
    }
    let id = `${topic}.${slug(word)}`;
    if (used.has(id)) id = `${id}-${slug(pos)}`;
    if (used.has(id)) throw new Error(`Çakışan kimlik: ${id}`);
    used.add(id);
    legacy.push(id);
    const list = byLevel[level];
    if (!list) throw new Error(`Bilinmeyen seviye: ${level} (${word})`);
    list.push({ id, word, pos, ipa, tr, definition, example, example_tr, level, topic });
  }
}

const out = (name: string, data: unknown) =>
  writeFileSync(new URL(`../src/data/${name}`, import.meta.url), JSON.stringify(data, null, 1) + '\n');

for (const [level, list] of Object.entries(byLevel)) out(`words.${level.toLowerCase()}.json`, list);
out(
  'topics.json',
  Object.entries(TOPICS).map(([id, [tr, en]]) => ({ id, tr, en })),
);
out('legacy-ids.json', legacy);

console.log(
  Object.entries(byLevel)
    .map(([l, xs]) => `${l}: ${xs.length}`)
    .join(' · '),
  `| eski kimlik: ${legacy.length}`,
);
