/**
 * Kelime listesine yeni bir parti ekler.
 *
 * Kullanım: node scripts/add-words.ts <konu-kimliği> <parti.json>
 *
 * parti.json biçimi (words.js ile aynı sıra):
 *   [["kelime","tür","/IPA/","Türkçe anlam","İngilizce tanım","Örnek cümle.","Örnek çevirisi.","B1"], ...]
 *
 * - Listede zaten olan kelimeler (tür fark etmeksizin) reddedilir.
 * - Kalıcı kimlik "<konu>.<kelime>" olarak verilir.
 * - Eklendikten sonra veri doğrulama testi (src/data) çalışır; hata varsa dosyalar geri alınır.
 */
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

type Row = [string, string, string, string, string, string, string, string];
const [topic, batchPath] = process.argv.slice(2);
if (!topic || !batchPath) {
  console.error('Kullanım: node scripts/add-words.ts <konu> <parti.json>');
  process.exit(1);
}

const dataUrl = (f: string) => new URL(`../src/data/${f}`, import.meta.url);
const topics = JSON.parse(readFileSync(dataUrl('topics.json'), 'utf8')) as { id: string }[];
if (!topics.some((t) => t.id === topic)) throw new Error(`Bilinmeyen konu: ${topic}`);

const files = { B1: 'words.b1.json', B2: 'words.b2.json', C1: 'words.c1.json' } as const;
type Lvl = keyof typeof files;
const original = Object.fromEntries(Object.values(files).map((f) => [f, readFileSync(dataUrl(f), 'utf8')]));
const lists = Object.fromEntries(Object.entries(files).map(([l, f]) => [l, JSON.parse(original[f]!)])) as Record<
  Lvl,
  { id: string; word: string }[]
>;

const existing = new Set(Object.values(lists).flat().map((w) => w.word.toLowerCase()));
const ids = new Set(Object.values(lists).flat().map((w) => w.id));
const rows = JSON.parse(readFileSync(batchPath, 'utf8')) as Row[];
const problems: string[] = [];
const added: Record<Lvl, number> = { B1: 0, B2: 0, C1: 0 };

for (const r of rows) {
  if (r.length !== 8) {
    problems.push(`${r[0]}: 8 alan olmalı (${r.length})`);
    continue;
  }
  const [word, pos, ipa, tr, definition, example, example_tr, level] = r;
  if (existing.has(word.toLowerCase())) {
    problems.push(`${word}: listede zaten var`);
    continue;
  }
  if (!(level in files)) {
    problems.push(`${word}: geçersiz seviye ${level}`);
    continue;
  }
  const slug = word.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const id = `${topic}.${slug}`;
  if (ids.has(id)) {
    problems.push(`${word}: kimlik çakışması ${id}`);
    continue;
  }
  existing.add(word.toLowerCase());
  ids.add(id);
  lists[level as Lvl].push({ id, word, pos, ipa, tr, definition, example, example_tr, level, topic } as never);
  added[level as Lvl]++;
}

if (problems.length) {
  console.error('Parti reddedildi:\n  ' + problems.join('\n  '));
  process.exit(1);
}

for (const [l, f] of Object.entries(files)) writeFileSync(dataUrl(f), JSON.stringify(lists[l as Lvl], null, 1) + '\n');
try {
  execSync('npx vitest run src/data --reporter=dot', { stdio: 'pipe' });
} catch (e) {
  for (const f of Object.values(files)) writeFileSync(dataUrl(f), original[f]!);
  const err = e as { stdout?: Buffer; stderr?: Buffer };
  const out = String(err.stdout ?? '') + String(err.stderr ?? '');
  const lines = out.split('\n');
  const flagged = lines.filter((l) => /^\s*\+\s+"/.test(l));
  console.error('Doğrulama başarısız, değişiklik geri alındı:\n' + (flagged.length ? flagged : lines.slice(-60)).join('\n'));
  process.exit(1);
}
console.log(`Eklendi (${topic}): B1 +${added.B1} · B2 +${added.B2} · C1 +${added.C1}`);
