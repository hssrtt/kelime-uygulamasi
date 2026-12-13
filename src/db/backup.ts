/**
 * Yedekleme: tüm ilerleme tek bir JSON dosyasına aktarılır ve geri yüklenir.
 * Prototipin (artifact) kopyala-yapıştır yedeği de içe alınabilir.
 * Kelime görselleri yedeğe girmez; gerektiğinde yeniden indirilir.
 */
import legacyIds from '../data/legacy-ids.json';
import { LEVELS, type Level } from '../data/types';
import { getWord } from '../data/words';
import type { CardState } from '../domain/fsrs';
import type { Streak } from '../domain/streak';
import type { UnknownWord } from '../domain/unknownWords';
import type { AppDatabase } from './db';
import { MAX_TESTS, MAX_WEEKLY, loadUserData, type UserData } from './repository';
import { defaultProfile, type DailyLog, type Profile, type QuizLevel, type TestRecord, type WeeklyRecord } from './schema';

export const BACKUP_APP = 'kelime-atolyesi';
export const BACKUP_FORMAT = 2;

export interface BackupFile {
  app: typeof BACKUP_APP;
  format: typeof BACKUP_FORMAT;
  exportedAt: number;
  data: Omit<UserData, 'session'>;
}

export class BackupError extends Error {}

/** Bellekteki veriden yedek üretir (senkron: iOS'ta paylaşım menüsü dokunuşun içinde açılabilsin). */
export function buildBackup(userData: UserData, now = Date.now()): BackupFile {
  const { session: _session, ...data } = userData;
  return { app: BACKUP_APP, format: BACKUP_FORMAT, exportedAt: now, data };
}

export async function createBackup(db: AppDatabase, now = Date.now()): Promise<BackupFile> {
  return buildBackup(await loadUserData(db), now);
}

export const backupFileName = (now = Date.now()) =>
  `kelime-atolyesi-yedek-${new Date(now).toISOString().slice(0, 10)}.json`;

// ---------- doğrulama yardımcıları ----------

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const num = (x: unknown, fallback = 0) => (typeof x === 'number' && Number.isFinite(x) ? x : fallback);
const isLevel = (x: unknown): x is Level => (LEVELS as readonly unknown[]).includes(x);
const toLevel = (x: unknown): Level => (isLevel(x) ? x : 'B1');
const toQuizLevel = (x: unknown): QuizLevel | null => (isLevel(x) || x === 'mix' ? x : null);

function toCard(x: unknown): CardState | null {
  if (!isObj(x)) return null;
  const c: CardState = {
    s: num(x.s), d: num(x.d), reps: num(x.reps), ok: num(x.ok), again: num(x.again),
    lapses: num(x.lapses), last: num(x.last), ivl: num(x.ivl), due: num(x.due),
  };
  return c;
}

function toProfile(x: Obj): Profile {
  const d = defaultProfile();
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  return {
    name: typeof x.name === 'string' ? x.name.slice(0, 30) : d.name,
    level: toLevel(x.level),
    newPerDay: clamp(Math.round(num(x.newPerDay, d.newPerDay)), 5, 20),
    retention: [0.85, 0.9, 0.95].includes(num(x.retention)) ? num(x.retention) : d.retention,
    theme: x.theme === 'light' || x.theme === 'dark' ? x.theme : 'auto',
    speechRate: clamp(num(x.speechRate, d.speechRate), 0.6, 1.2),
    voiceURI: typeof x.voiceURI === 'string' ? x.voiceURI : null,
    quizLevel: toQuizLevel(x.quizLevel),
    quizCount: x.quizCount === 75 || x.quizCount === 100 ? x.quizCount : 50,
    installHintDismissed: x.installHintDismissed === true,
  };
}

function toStreak(x: unknown): Streak {
  if (!isObj(x)) return { last: null, count: 0 };
  return { last: typeof x.last === 'string' ? x.last : null, count: num(x.count) };
}

const toTests = (xs: unknown, lvlKey: string, nKey: string, okKey: string): TestRecord[] =>
  (Array.isArray(xs) ? xs : [])
    .filter(isObj)
    .flatMap((t) => {
      const level = toQuizLevel(t[lvlKey]);
      if (!level) return []; // A2 testleri artık geçerli değil
      return [{ t: num(t.t), level, count: num(t[nKey]), correct: num(t[okKey]), score: num(t.score) }];
    })
    .slice(-MAX_TESTS);

const toWeekly = (xs: unknown): WeeklyRecord[] =>
  (Array.isArray(xs) ? xs : [])
    .filter(isObj)
    .map((w) => ({ t: num(w.t), score: num(w.score) }))
    .slice(-MAX_WEEKLY);

// ---------- biçimler ----------

/** Bu uygulamanın yedeği (format 2). Bilinmeyen kelime kimlikleri atlanır. */
function fromCurrent(file: Obj): Omit<UserData, 'session'> {
  const d = file.data;
  if (!isObj(d) || !isObj(d.profile) || !isObj(d.cards) || !isObj(d.log)) throw new BackupError('eksik alan');
  const cards: Record<string, CardState> = {};
  for (const [id, c] of Object.entries(d.cards)) {
    const card = toCard(c);
    if (card && getWord(id)) cards[id] = card;
  }
  const log: Record<string, DailyLog> = {};
  for (const [day, l] of Object.entries(d.log)) {
    if (isObj(l)) log[day] = { secs: num(l.secs), answers: num(l.answers), correct: num(l.correct), newStarted: num(l.newStarted) };
  }
  const unknown: Record<string, UnknownWord> = {};
  if (isObj(d.unknown)) {
    for (const [id, u] of Object.entries(d.unknown)) {
      if (!isObj(u) || !getWord(id)) continue;
      unknown[id] = {
        wordId: id, addedAt: num(u.addedAt), wrongCount: num(u.wrongCount),
        correctStreak: num(u.correctStreak), lastWrongAt: num(u.lastWrongAt),
      };
    }
  }
  return {
    profile: toProfile(d.profile),
    streak: toStreak(d.streak),
    cards,
    log,
    unknown,
    tests: toTests(d.tests, 'level', 'count', 'correct'),
    weekly: toWeekly(d.weekly),
  };
}

/**
 * Prototip yedeği (localStorage, v:1). Kartlar sıra numarasıyla tutuluyordu;
 * legacy-ids.json ile yeni kimliklere çevrilir. A2 kelimeleri ve testleri atlanır.
 * Prototipte "bilinmeyen kelimeler" yoktu; hiç doğru cevap verilmemiş ya da unutulmuş kartlar listeye alınır.
 */
function fromPrototype(o: Obj): Omit<UserData, 'session'> {
  if (!isObj(o.cards) || !isObj(o.log)) throw new BackupError('eksik alan');
  const ids = legacyIds as (string | null)[];
  const cards: Record<string, CardState> = {};
  const unknown: Record<string, UnknownWord> = {};
  for (const [idx, c] of Object.entries(o.cards)) {
    const id = ids[Number(idx)];
    const card = toCard(c);
    if (!id || !card) continue;
    cards[id] = card;
    if (card.again > 0 && (card.ok === 0 || card.lapses > 0)) {
      unknown[id] = { wordId: id, addedAt: card.last, wrongCount: card.again, correctStreak: 0, lastWrongAt: card.last };
    }
  }
  const log: Record<string, DailyLog> = {};
  for (const [day, l] of Object.entries(o.log)) {
    if (isObj(l)) log[day] = { secs: num(l.secs), answers: num(l.ans), correct: num(l.ok), newStarted: num(l.nw) };
  }
  return {
    profile: toProfile({ ...o, speechRate: o.rate, quizLevel: o.quizLvl, quizCount: o.quizN }),
    streak: toStreak(o.streak),
    cards,
    log,
    unknown,
    tests: toTests(o.tests, 'lvl', 'n', 'ok'),
    weekly: toWeekly(o.weekly),
  };
}

/** Yedek metnini çözümler. Geçersizse BackupError fırlatır; veritabanına dokunmaz. */
export function parseBackup(text: string): Omit<UserData, 'session'> {
  let o: unknown;
  try {
    o = JSON.parse(text);
  } catch {
    throw new BackupError('JSON değil');
  }
  if (!isObj(o)) throw new BackupError('nesne değil');
  if (o.app === BACKUP_APP && o.format === BACKUP_FORMAT) return fromCurrent(o);
  if (o.v === 1) return fromPrototype(o);
  throw new BackupError('tanınmayan biçim');
}

/** Yedeği geri yükler: mevcut ilerlemenin yerine geçer. Tek işlemde yazılır. Görseller korunur. */
export async function restoreBackup(db: AppDatabase, data: Omit<UserData, 'session'>): Promise<void> {
  const stores = ['meta', 'cards', 'dailyLog', 'unknownWords', 'tests', 'weekly', 'session'] as const;
  const tx = db.transaction([...stores], 'readwrite');
  const ops: Promise<unknown>[] = stores.map((s) => tx.objectStore(s).clear());
  const meta = tx.objectStore('meta');
  ops.push(meta.put(data.profile, 'profile'), meta.put(data.streak, 'streak'));
  for (const [id, c] of Object.entries(data.cards)) ops.push(tx.objectStore('cards').put(c, id));
  for (const [day, l] of Object.entries(data.log)) ops.push(tx.objectStore('dailyLog').put(l, day));
  for (const u of Object.values(data.unknown)) ops.push(tx.objectStore('unknownWords').put(u));
  for (const t of data.tests) ops.push(tx.objectStore('tests').add(t));
  for (const w of data.weekly) ops.push(tx.objectStore('weekly').add(w));
  await Promise.all([...ops, tx.done]);
}
