import type { CardState } from '../domain/fsrs';
import { emptyStreak, type Streak } from '../domain/streak';
import type { UnknownUpdate, UnknownWord } from '../domain/unknownWords';
import type { AppDatabase } from './db';
import {
  STORES,
  defaultProfile,
  emptyLog,
  type DailyLog,
  type Profile,
  type SavedSession,
  type TestRecord,
  type WeeklyRecord,
} from './schema';

export const MAX_TESTS = 100;
export const MAX_WEEKLY = 52;

/** Uygulama açılışında belleğe alınan tüm kullanıcı verisi (1500 kelimede birkaç yüz KB). */
export interface UserData {
  profile: Profile;
  streak: Streak;
  cards: Record<string, CardState>;
  log: Record<string, DailyLog>;
  unknown: Record<string, UnknownWord>;
  tests: TestRecord[];
  weekly: WeeklyRecord[];
  session: SavedSession | null;
}

async function readMap<T>(db: AppDatabase, store: 'cards' | 'dailyLog'): Promise<Record<string, T>> {
  const tx = db.transaction(store);
  const [keys, values] = await Promise.all([tx.store.getAllKeys(), tx.store.getAll()]);
  return Object.fromEntries(keys.map((k, i) => [k, values[i]])) as Record<string, T>;
}

export async function loadUserData(db: AppDatabase): Promise<UserData> {
  const [profile, streak, cards, log, unknownList, tests, weekly, session] = await Promise.all([
    db.get('meta', 'profile'),
    db.get('meta', 'streak'),
    readMap<CardState>(db, 'cards'),
    readMap<DailyLog>(db, 'dailyLog'),
    db.getAll('unknownWords'),
    db.getAll('tests'),
    db.getAll('weekly'),
    db.get('session', 'current'),
  ]);
  return {
    // Yeni sürümde eklenen ayarlar eski kayıtlarda yoksa varsayılanla tamamlanır.
    profile: { ...defaultProfile(), ...(profile as Profile | undefined) },
    streak: (streak as Streak | undefined) ?? emptyStreak(),
    cards,
    log,
    unknown: Object.fromEntries(unknownList.map((u) => [u.wordId, u])),
    tests,
    weekly,
    session: session ?? null,
  };
}

export async function saveProfile(db: AppDatabase, profile: Profile): Promise<void> {
  await db.put('meta', profile, 'profile');
}

export async function saveStreak(db: AppDatabase, streak: Streak): Promise<void> {
  await db.put('meta', streak, 'streak');
}

export async function saveLog(db: AppDatabase, day: string, log: DailyLog): Promise<void> {
  await db.put('dailyLog', log, day);
}

export async function saveCard(db: AppDatabase, wordId: string, card: CardState): Promise<void> {
  await db.put('cards', card, wordId);
}

export interface AnswerWrite {
  wordId: string;
  card: CardState;
  day: string;
  log: DailyLog;
  unknown: UnknownUpdate;
  session: SavedSession | null;
}

/** Bir cevabın tüm etkilerini tek işlemde yazar: ya hepsi kaydedilir ya hiçbiri. */
export async function saveAnswer(db: AppDatabase, w: AnswerWrite): Promise<void> {
  const tx = db.transaction(['cards', 'dailyLog', 'unknownWords', 'session'], 'readwrite');
  const ops: Promise<unknown>[] = [
    tx.objectStore('cards').put(w.card, w.wordId),
    tx.objectStore('dailyLog').put(w.log, w.day),
  ];
  if (w.unknown.kind === 'put') ops.push(tx.objectStore('unknownWords').put(w.unknown.entry));
  if (w.unknown.kind === 'remove') ops.push(tx.objectStore('unknownWords').delete(w.unknown.wordId));
  ops.push(w.session ? tx.objectStore('session').put(w.session, 'current') : tx.objectStore('session').delete('current'));
  await Promise.all([...ops, tx.done]);
}

export async function applyUnknownUpdate(db: AppDatabase, u: UnknownUpdate): Promise<void> {
  if (u.kind === 'put') await db.put('unknownWords', u.entry);
  if (u.kind === 'remove') await db.delete('unknownWords', u.wordId);
}

export async function saveSession(db: AppDatabase, session: SavedSession | null): Promise<void> {
  if (session) await db.put('session', session, 'current');
  else await db.delete('session', 'current');
}

async function addCapped<S extends 'tests' | 'weekly'>(
  db: AppDatabase,
  store: S,
  value: S extends 'tests' ? TestRecord : WeeklyRecord,
  max: number,
): Promise<void> {
  const tx = db.transaction(store, 'readwrite');
  const os = tx.objectStore(store) as unknown as {
    add(v: unknown): Promise<unknown>;
    getAllKeys(): Promise<number[]>;
    delete(k: number): Promise<void>;
  };
  await os.add(value);
  const keys = await os.getAllKeys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => os.delete(k)));
  await tx.done;
}

/** Kelime testi kaydı; son 100 test saklanır. */
export const addTest = (db: AppDatabase, t: TestRecord) => addCapped(db, 'tests', t, MAX_TESTS);
/** Haftalık değerlendirme kaydı; son 52 hafta saklanır. */
export const addWeekly = (db: AppDatabase, w: WeeklyRecord) => addCapped(db, 'weekly', w, MAX_WEEKLY);

/** Tüm kullanıcı verisini siler (Ayarlar → Sıfırla). Kelime görselleri de silinir. */
export async function resetAll(db: AppDatabase): Promise<void> {
  const tx = db.transaction([...STORES], 'readwrite');
  await Promise.all([...STORES.map((s) => tx.objectStore(s).clear()), tx.done]);
}

export { emptyLog };
